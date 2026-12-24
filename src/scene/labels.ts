/** Name labels as plain page elements over the canvas: always sharp, always at least 16 px. */
import * as THREE from 'three';
import { declutter, labelX } from './core/declutter';
import type { LabelBox } from './core/declutter';
import type { Ray, Shape } from './core/shapes';
import { blocked } from './core/shapes';

const CSS = `
.pv-labels{position:absolute;inset:0;overflow:hidden;pointer-events:none;font:600 16px/1.25 'Segoe UI',system-ui,sans-serif}
.pv-label{position:absolute;left:0;top:0;white-space:nowrap;padding:2px 9px 3px;border-radius:6px;color:#27302c;background:rgba(240,240,233,.9);border:1px solid rgba(70,88,79,.35);opacity:0;visibility:hidden;transition:opacity .18s,visibility .18s;will-change:transform}
.pv-label.on{opacity:1;visibility:visible}
.pv-label.on.behind{opacity:.45}
.pv-label.pipe{font-weight:500;border-left:5px solid var(--c,#666);border-radius:4px}
.pv-label.alarm{background:rgba(240,222,196,.95);border-color:#a8653a}
.pv-label.hot{background:#2f5f86;color:#f4f4ee;border-color:#2f5f86}
.pv-label.hot.alarm{border:2px solid #d9a878;margin:-1px}
.pv-label.pv-part{font-weight:500;background:rgba(228,234,236,.94);border-color:rgba(60,86,100,.5)}
.pv-label.pv-part::before,.pv-label.pv-part::after{content:'';position:absolute;left:calc(50% - var(--dx,0px));top:calc(100% + var(--l,16px));background:#33474f}
.pv-label.pv-part::before{width:2px;height:var(--len,16px);margin:calc(-1*var(--len,16px)) 0 0 -1px;transform-origin:bottom;transform:rotate(var(--turn,0rad))}
.pv-label.pv-part::after{width:7px;height:7px;border-radius:50%;margin:-3.5px 0 0 -3.5px}
.pv-calm .pv-label{transition:none}`;
/** Part names stand clear of the part on a thin line; taller lines are used where names would cover each other */
const PART_LIFTS = [22, 52, 84, 116, 148] as const;

export interface LabelSpec {
  readonly id: string; readonly text: string; readonly kind: 'item' | 'connection' | 'part';
  /** Site position; for pipes the view moves it along the line, for parts it follows `points` */
  readonly anchor: THREE.Vector3;
  readonly priority: number;
  /** Shown only within this distance, metres */
  readonly range: number;
  readonly colour?: string;
  /** Parts only: the first of these that is in sight */
  readonly points?: readonly THREE.Object3D[];
}
const inSight = (o: THREE.Object3D): boolean => { for (let n: THREE.Object3D | null = o; n; n = n.parent) if (!n.visible) return false; return true; };
interface Label extends LabelBox { spec: LabelSpec; el: HTMLElement; dist: number; hidden: boolean; wasShown: boolean; tx: number; ty: number }

export class Labels {
  readonly el: HTMLElement;
  private labels: Label[];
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
  /** The item whose parts are named: its own name makes room, unless it has an alarm */
  named: string | null = null;

  constructor(container: HTMLElement, specs: readonly LabelSpec[]) {
    this.style.textContent = CSS;
    this.el = document.createElement('div');
    this.el.className = 'pv-labels';
    this.el.setAttribute('aria-hidden', 'true'); // the page offers the same names in the equipment list
    container.append(this.style, this.el);
    this.labels = this.make(specs);
  }
  private make(specs: readonly LabelSpec[]): Label[] {
    const made = specs.map((spec): Label => {
      const el = document.createElement('div');
      el.className = `pv-label${{ connection: ' pipe', part: ' pv-part', item: '' }[spec.kind]}`;
      el.textContent = spec.text;
      if (spec.colour) el.style.setProperty('--c', spec.colour);
      this.el.append(el);
      return { spec, el, x: 0, y: 0, w: 0, h: 0, priority: spec.priority, wanted: false, shown: false, dist: 0, hidden: false, wasShown: false, tx: NaN, ty: NaN, ...(spec.kind === 'part' ? { lifts: PART_LIFTS } : {}) };
    });
    // Measure once: the text never changes
    for (const l of made) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
    return made;
  }
  /** Names for the parts of the machine that is open now; replaces the ones before. */
  setParts(specs: readonly LabelSpec[]): void {
    this.labels = this.labels.filter((l) => l.spec.kind !== 'part' || (l.el.remove(), false));
    this.labels.push(...this.make(specs));
  }
  setCalm(on: boolean): void { this.el.classList.toggle('pv-calm', on); }
  visibleIds(): string[] { return this.labels.filter((l) => l.shown).map((l) => l.spec.id); }

  update(camera: THREE.PerspectiveCamera, width: number, height: number, solids: readonly Shape[], exposed: (id: string) => boolean, opened: (id: string) => boolean, alarmed: (id: string) => boolean, force = false): void {
    const decide = force || this.tick++ % 6 === 0;
    const c = camera.position;
    for (const l of this.labels) {
      const a = l.spec.anchor;
      const part = l.spec.kind === 'part';
      const point = part ? l.spec.points!.find(inSight) : undefined;
      point?.getWorldPosition(a);
      this.v.copy(a).project(camera);
      l.x = (this.v.x * 0.5 + 0.5) * width;
      l.y = (-this.v.y * 0.5 + 0.5) * height;
      if (!decide) continue;
      l.dist = c.distanceTo(a);
      const alarm = alarmed(l.spec.id);
      const hot = l.spec.id === this.hot || l.spec.id === this.hover;
      const aside = l.spec.id === this.named && !alarm;
      const on = l.spec.kind === 'connection' ? this.pipes : this.equipment;
      // What sits in an open machine is named from further away
      const range = l.spec.range * (l.spec.kind === 'item' && opened(l.spec.id) ? 2.4 : 1);
      l.wanted = this.v.z < 1 && !aside && (part ? on && !!point && l.dist < range : hot || (on && l.dist < range && exposed(l.spec.id)));
      l.el.classList.toggle('alarm', alarm);
      l.priority = hot ? 1000 : l.spec.priority - l.dist * 0.15;
      // Behind a machine: selected ones fade, the others make room
      l.hidden = l.wanted && !part && !opened(l.spec.id) && blocked(solids, c.x, c.y, c.z, a.x, a.y + 0.15, a.z, this.ray);
      if (l.hidden && !hot) l.wanted = false;
    }
    if (decide) {
      // Part names lean outward from the middle of the machine
      const parts = this.labels.filter((l) => l.lifts && l.wanted);
      const middle = parts.reduce((n, l) => n + l.x, 0) / (parts.length || 1);
      for (const l of parts) l.lean = Math.round(Math.max(-1, Math.min(1, (l.x - middle) / 90)) * 12) / 10;
    }
    if (decide) declutter(this.labels, { width, height }, 26);
    this.shown = 0;
    for (const l of this.labels) {
      if (l.shown) {
        this.shown++;
        const [tx, ty] = [Math.round(labelX(l) - l.w / 2), Math.round(l.y - l.h - (l.lift ?? 0))];
        if (tx !== l.tx || ty !== l.ty) {
          if (l.lifts) {
            const [lift, dx] = [l.lift ?? 0, (l.lean ?? 0) * (l.lift ?? 0)];
            for (const [name, value] of [['--l', `${lift}px`], ['--dx', `${dx}px`], ['--len', `${Math.hypot(lift, dx)}px`], ['--turn', `${Math.atan2(dx, lift)}rad`]] as const) l.el.style.setProperty(name, value);
          }
          l.el.style.transform = `translate(${tx}px,${ty}px)`; l.tx = tx; l.ty = ty;
        }
      }
      if (!decide) continue;
      if (l.shown !== l.wasShown) { l.el.classList.toggle('on', l.shown); l.wasShown = l.shown; }
      if (l.shown) { l.el.classList.toggle('behind', l.hidden); l.el.classList.toggle('hot', l.spec.id === this.hot); }
    }
  }
  dispose(): void { this.el.remove(); this.style.remove(); }
}
