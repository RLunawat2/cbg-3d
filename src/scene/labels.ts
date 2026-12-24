/** Name labels as plain page elements over the canvas: always sharp, always at least 16 px. */
import * as THREE from 'three';
import { declutter } from './core/declutter';
import type { LabelBox } from './core/declutter';
import type { Ray, Shape } from './core/shapes';
import { blocked } from './core/shapes';

const CSS = `
.pv-labels{position:absolute;inset:0;overflow:hidden;pointer-events:none;font:600 16px/1.25 'Segoe UI',system-ui,sans-serif}
.pv-label{position:absolute;left:0;top:0;white-space:nowrap;padding:2px 9px 3px;border-radius:6px;color:#27302c;background:rgba(240,240,233,.9);border:1px solid rgba(70,88,79,.35);opacity:0;visibility:hidden;transition:opacity .18s,visibility .18s;will-change:transform}
.pv-label.on{opacity:1;visibility:visible}
.pv-label.on.behind{opacity:.45}
.pv-label.hot{background:#2f5f86;color:#f4f4ee;border-color:#2f5f86}
.pv-label.pipe{font-weight:500;border-left:5px solid var(--c,#666);border-radius:4px}
.pv-calm .pv-label{transition:none}`;

export interface LabelSpec {
  readonly id: string; readonly text: string; readonly kind: 'item' | 'connection';
  /** Site position; for pipes the view moves it along the line */
  readonly anchor: THREE.Vector3;
  readonly priority: number;
  /** Shown only within this distance, metres */
  readonly range: number;
  readonly colour?: string;
}
interface Label extends LabelBox { spec: LabelSpec; el: HTMLElement; dist: number; hidden: boolean; wasShown: boolean; tx: number; ty: number }

export class Labels {
  readonly el: HTMLElement;
  private readonly labels: Label[];
  private readonly style = document.createElement('style');
  private readonly v = new THREE.Vector3();
  private readonly ray: Ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };
  private tick = 0;
  shown = 0;
  equipment = true;
  pipes = true;
  /** Always wanted, whatever the distance */
  hot: string | null = null;
  hover: string | null = null;

  constructor(container: HTMLElement, specs: readonly LabelSpec[]) {
    this.style.textContent = CSS;
    this.el = document.createElement('div');
    this.el.className = 'pv-labels';
    this.el.setAttribute('aria-hidden', 'true'); // the page offers the same names in the equipment list
    container.append(this.style, this.el);
    this.labels = specs.map((spec) => {
      const el = document.createElement('div');
      el.className = `pv-label${spec.kind === 'connection' ? ' pipe' : ''}`;
      el.textContent = spec.text;
      if (spec.colour) el.style.setProperty('--c', spec.colour);
      this.el.append(el);
      return { spec, el, x: 0, y: 0, w: 0, h: 0, priority: spec.priority, wanted: false, shown: false, dist: 0, hidden: false, wasShown: false, tx: NaN, ty: NaN };
    });
    // Measure once: the text never changes
    for (const l of this.labels) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
  }
  setCalm(on: boolean): void { this.el.classList.toggle('pv-calm', on); }
  visibleIds(): string[] { return this.labels.filter((l) => l.shown).map((l) => l.spec.id); }

  update(camera: THREE.PerspectiveCamera, width: number, height: number, solids: readonly Shape[], exposed: (id: string) => boolean, opened: (id: string) => boolean, force = false): void {
    const decide = force || this.tick++ % 6 === 0;
    const c = camera.position;
    for (const l of this.labels) {
      const a = l.spec.anchor;
      this.v.copy(a).project(camera);
      l.x = (this.v.x * 0.5 + 0.5) * width;
      l.y = (-this.v.y * 0.5 + 0.5) * height;
      if (!decide) continue;
      l.dist = c.distanceTo(a);
      const hot = l.spec.id === this.hot || l.spec.id === this.hover;
      const on = l.spec.kind === 'item' ? this.equipment : this.pipes;
      l.wanted = this.v.z < 1 && (hot || (on && l.dist < l.spec.range)) && (hot || exposed(l.spec.id));
      l.priority = hot ? 1000 : l.spec.priority - l.dist * 0.15;
      // Behind a machine: selected ones fade, the others make room
      l.hidden = l.wanted && !opened(l.spec.id) && blocked(solids, c.x, c.y, c.z, a.x, a.y + 0.15, a.z, this.ray);
      if (l.hidden && !hot) l.wanted = false;
    }
    if (decide) declutter(this.labels, { width, height }, 26);
    this.shown = 0;
    for (const l of this.labels) {
      if (l.shown) {
        this.shown++;
        const [tx, ty] = [Math.round(l.x - l.w / 2), Math.round(l.y - l.h)];
        if (tx !== l.tx || ty !== l.ty) { l.el.style.transform = `translate(${tx}px,${ty}px)`; l.tx = tx; l.ty = ty; }
      }
      if (!decide) continue;
      if (l.shown !== l.wasShown) { l.el.classList.toggle('on', l.shown); l.wasShown = l.shown; }
      if (l.shown) { l.el.classList.toggle('behind', l.hidden); l.el.classList.toggle('hot', l.spec.id === this.hot); }
    }
  }
  dispose(): void { this.el.remove(); this.style.remove(); }
}
