/** Name labels as plain page elements over the canvas: always sharp, always at least 16 px. */
import * as THREE from 'three';
import { tr } from '../data/i18n';
import { callouts } from './core/callouts';
import type { Callout } from './core/callouts';
import { covers, declutter } from './core/declutter';
import type { Area, LabelBox } from './core/declutter';
import type { Ray, Shape } from './core/shapes';
import { blocked } from './core/shapes';

// Every class starts with pv-, so that rules of the page can never reach a label
const CSS = `
.pv-labels{position:absolute;inset:0;isolation:isolate;overflow:hidden;pointer-events:none;font:600 16px/1.25 'Segoe UI',system-ui,sans-serif}
.pv-label{position:absolute;left:0;top:0;white-space:nowrap;padding:2px 9px 3px;border-radius:6px;color:#27302c;background:rgba(240,240,233,.9);border:1px solid rgba(70,88,79,.35);opacity:0;visibility:hidden;transition:opacity .18s,visibility .18s;will-change:transform}
.pv-label.pv-on{opacity:1;visibility:visible}
.pv-label.pv-on.pv-behind{opacity:.45}
.pv-label.pv-alarm{background:rgba(244,221,188,.97);border-color:#a8653a;box-shadow:inset 5px 0 #b5703c;padding-left:14px;padding-right:4px}
.pv-label.pv-hot{background:#2f5f86;color:#f4f4ee;border-color:#2f5f86}
.pv-label.pv-pipe{font-weight:500;border-left:5px solid var(--c,#666);border-radius:4px}
.pv-label.pv-part{z-index:-1;font-weight:500;background:rgba(228,234,236,.94);border-color:rgba(60,86,100,.5)}
.pv-lines{position:absolute;inset:0;z-index:-2}
.pv-line{position:absolute;left:0;top:-1px;width:0;height:2px;background:#33474f;transform-origin:0 50%;visibility:hidden}
.pv-line.pv-on{visibility:visible}
.pv-line::after{content:'';position:absolute;right:-3.5px;top:-2.5px;width:7px;height:7px;border-radius:50%;background:#33474f}
.pv-calm .pv-label{transition:none}`;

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
/** Smallest upright rectangle round some points */
export const frame = (p: ReadonlyArray<readonly [number, number]>): Area => ({ left: Math.min(...p.map((q) => q[0])), right: Math.max(...p.map((q) => q[0])), top: Math.min(...p.map((q) => q[1])), bottom: Math.max(...p.map((q) => q[1])) });
/** What the view knows and the labels need */
export interface Sight {
  readonly solids: readonly Shape[];
  /** May be named at all: not hidden, not cut away */
  exposed(id: string): boolean;
  /** Is it, or its parent, open? */
  opened(id: string): boolean;
  alarmed(id: string): boolean;
  /** Is nothing of the open machine between the camera and this point of the item? Costly, so it is asked for a few labels per frame */
  clear(id: string, at: THREE.Vector3): boolean;
  /** Left and right end on screen of the machine whose parts are named */
  readonly outline: Area;
  /** Places that only their own names may cover: the open machine and the selected item. Alarms may show anywhere */
  readonly kept: Array<{ readonly area: Area; own(id: string): boolean }>;
  /** Displays with words or numbers on the open machine: corner points on screen. Lines pass behind them, and no name covers them */
  readonly displays: Array<ReadonlyArray<readonly [number, number]>>;
}
interface Label extends LabelBox, Callout { spec: LabelSpec; el: HTMLElement; dist: number; hidden: boolean; wasShown: boolean; tx: number; ty: number; clear: boolean; point: THREE.Object3D | undefined; line: HTMLElement | null }

export class Labels {
  readonly el: HTMLElement;
  private labels: Label[];
  private readonly lines = document.createElement('div');
  private readonly style = document.createElement('style');
  private readonly v = new THREE.Vector3();
  private readonly ray: Ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };
  private tick = 0;
  /** Next label to check for a clear view, and how many are still to do since the picture last changed */
  private next = 0;
  private left = 0;
  private readonly was = new THREE.Vector3();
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
    this.lines.className = 'pv-lines';
    this.el.append(this.lines);
    container.append(this.style, this.el);
    this.labels = this.make(specs);
  }
  private make(specs: readonly LabelSpec[]): Label[] {
    const made = specs.map((spec): Label => {
      const el = document.createElement('div');
      el.className = `pv-label${{ connection: ' pv-pipe', part: ' pv-part', item: '' }[spec.kind]}`;
      el.textContent = tr(spec.text);
      if (spec.colour) el.style.setProperty('--c', spec.colour);
      this.el.append(el);
      // From the name of a part to the part; under all names
      const line = spec.kind === 'part' ? document.createElement('div') : null;
      if (line) { line.className = 'pv-line'; this.lines.append(line); }
      return { spec, line, el, x: 0, y: 0, w: 0, h: 0, priority: spec.priority, wanted: false, shown: false, dist: 0, hidden: false, wasShown: false, tx: NaN, ty: NaN, clear: false, point: undefined, ax: 0, ay: 0, ex: 0, ey: 0 };
    });
    // Measure once: the text never changes
    for (const l of made) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
    return made;
  }
  /** Names for the parts of the machine that is open now; replaces the ones before. */
  setParts(specs: readonly LabelSpec[]): void {
    this.labels = this.labels.filter((l) => l.spec.kind !== 'part' || (l.el.remove(), l.line?.remove(), false));
    this.labels.push(...this.make(specs));
    this.recheck();
  }
  /** Something moved: look again at what the camera can see */
  recheck(): void { this.left = this.labels.length; }
  setCalm(on: boolean): void { this.el.classList.toggle('pv-calm', on); }
  visibleIds(): string[] { return this.labels.filter((l) => l.shown).map((l) => l.spec.id); }

  /** Which labels have a clear view? A few per frame, all of them when `all`. */
  private look(camera: THREE.Camera, see: Sight, all: boolean): void {
    if (this.was.distanceToSquared(camera.position) > 1e-6) { this.was.copy(camera.position); this.recheck(); }
    for (let done = 0; this.left > 0 && (all || done < 2); this.left--) {
      const l = this.labels[this.next++ % this.labels.length]!;
      const { id, points, anchor, kind } = l.spec;
      if (kind === 'connection' || (kind === 'item' && !see.opened(id))) continue;
      done++;
      if (points) l.point = points.find((o) => inSight(o) && see.clear(id, o.getWorldPosition(this.v)));
      l.clear = points ? !!l.point : see.clear(id, anchor);
    }
  }
  update(camera: THREE.PerspectiveCamera, width: number, height: number, see: Sight, force = false): void {
    const decide = force || this.tick++ % 6 === 0;
    const c = camera.position;
    this.look(camera, see, force);
    const parts: Label[] = [];
    for (const l of this.labels) {
      const a = l.spec.anchor;
      const part = l.spec.kind === 'part';
      l.point?.getWorldPosition(a);
      this.v.copy(a).project(camera);
      l.x = l.ax = (this.v.x * 0.5 + 0.5) * width;
      l.y = l.ay = (-this.v.y * 0.5 + 0.5) * height;
      if (decide) {
        l.dist = c.distanceTo(a);
        const { id } = l.spec;
        const alarm = see.alarmed(id);
        const hot = id === this.hot || id === this.hover;
        const opened = l.spec.kind === 'item' && see.opened(id);
        // What sits in an open machine, or has an alarm, is named from further away. In a narrow view only the machine's own parts are named
        const range = Math.max(l.spec.range * (opened ? 4 : 1), alarm ? 170 : 0);
        l.hidden = part || opened ? !l.clear : blocked(see.solids, c.x, c.y, c.z, a.x, a.y + 0.15, a.z, this.ray);
        const on = l.spec.kind === 'connection' ? this.pipes : this.equipment;
        l.wanted = this.v.z < 1 && (part ? on && l.clear && l.ax > 0 && l.ax < width && l.ay > 0 && l.ay < height : (id !== this.named || alarm) && (hot || alarm || !opened || width >= 700) && (hot || (on && l.dist < range && see.exposed(id) && !l.hidden)));
        l.el.classList.toggle('pv-alarm', alarm);
        l.priority = hot ? 1000 : alarm ? 950 : part ? 900 : l.spec.priority - l.dist * 0.15;
      }
      if (part && l.wanted) parts.push(l);
    }
    callouts(parts, see.outline, { width, height });
    // A hole in the layer of lines for every display
    const around = `M0 0H${width}V${height}H0Z`;
    this.lines.style.clipPath = see.displays.length ? `path(evenodd,"${around}${see.displays.map((d) => `M${d.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('')}")` : '';
    if (decide) for (const l of this.labels) {
      const { id } = l.spec;
      if (l.wanted && id !== this.hot && id !== this.hover && !see.alarmed(id) && (see.kept.some((k) => !k.own(id) && covers(l, k.area)) || see.displays.some((d) => covers(l, frame(d))))) l.wanted = false;
    }
    if (decide) declutter(this.labels, { width, height }, 32);
    this.shown = 0;
    for (const l of this.labels) {
      if (l.shown) {
        this.shown++;
        const [tx, ty] = [Math.round(l.x - l.w / 2), Math.round(l.y - l.h)];
        if (l.line) {
          l.line.style.width = `${Math.hypot(l.ax - l.ex, l.ay - l.ey)}px`;
          l.line.style.transform = `translate(${l.ex}px,${l.ey}px) rotate(${Math.atan2(l.ay - l.ey, l.ax - l.ex)}rad)`;
        }
        if (tx !== l.tx || ty !== l.ty) { l.el.style.transform = `translate(${tx}px,${ty}px)`; l.tx = tx; l.ty = ty; }
      }
      if (!decide) continue;
      if (l.shown !== l.wasShown) { l.el.classList.toggle('pv-on', l.shown); l.line?.classList.toggle('pv-on', l.shown); l.wasShown = l.shown; }
      if (l.shown) { l.el.classList.toggle('pv-behind', l.hidden); l.el.classList.toggle('pv-hot', l.spec.id === this.hot); }
    }
  }
  dispose(): void { this.el.remove(); this.style.remove(); }
}
