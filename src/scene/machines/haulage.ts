/**
 * Who drives where in the feed yard. The tractor, the wheel loader, the bunker and the weighbridge all read this one timetable, so the
 * two vehicles never meet and the scale shows the trailer that stands on it. Site coordinates, real seconds; everything stands still without feed.
 */
import { d } from '../../data/design';
import { getItem, SITE } from '../../data/equipment';
import type { Sim } from '../../sim';
import type { Controls } from '../../sim/types';
import { shares } from '../core/recipe';
import type { Feed } from '../core/recipe';
import { RoutePath, newSample, roundCorners } from '../core/route';
import type { PathSample } from '../core/route';
import { STOPPED } from '../flow';

/** Middle of the way into each bay, and of the loader's own lane to the hopper, metres from the middle of the bunker */
export const BAY_X = [-5.5, 4.2, 9.2] as const;
/** Metres ahead of the trailer axle: drawbar hook, rear and front axle of the tractor */
export const AHEAD = { hook: 4.4, rear: 5, front: 6.95 } as const;

const [BX, , BZ] = getItem('feed-bunker').position;
const ROAD = SITE.road.maxZ;
const way = (r: number, ...p: ReadonlyArray<readonly [number, number]>): RoutePath => new RoutePath(roundCorners(p.map(([x, z]) => [x, 0, z] as const), r, 10));
const probe = newSample();
/** Distance along a path at which it first passes a place */
const at = (path: RoutePath, there: (p: PathSample) => boolean): number => { let s = 0; while (s < path.length && !there(path.sample(s, probe))) s += 0.05; return s; };

const [FAR, OUTSIDE] = [170, SITE.bounds.maxZ + 20];
const TIPPING = BZ + 6.9;
// Traffic keeps left on the public road
const arrive = way(7, [FAR, OUTSIDE + 2], [SITE.gate.x, OUTSIDE + 2], [SITE.gate.x, ROAD], [SITE.road.minX, ROAD], [SITE.road.minX, 20]);
const lanes = BAY_X.map((x) => {
  const lane = BX + x;
  const back = way(7, [lane, TIPPING], [lane, ROAD], [SITE.road.minX, ROAD], [SITE.road.minX, 20]);
  const leave = way(7, [lane, TIPPING], [lane, ROAD], [SITE.gate.x, ROAD], [SITE.gate.x, OUTSIDE - 2], [FAR, OUTSIDE - 2]);
  const turn = (p: PathSample): boolean => p.z > ROAD - 1 && p.x < lane - 7.5;
  return { back, leave, stop: at(arrive, turn), from: at(back, turn), weigh: at(leave, (p) => p.z > ROAD - 0.1 && p.x > -3.05) };
});
const WEIGH_IN = at(arrive, (p) => p.z < ROAD + 0.1 && p.x < 3.05);
// Loader: backs out of one opening with its tail turned away, drives across in front of the bunker and into the next
const [HOPPER, FRONT, TOE] = [BZ - 3, BZ + 9, BZ + 4.3];
const scoops = BAY_X.map((x) => {
  const [bay, side] = [BX + x, Math.sign(x) * 5];
  return {
    fromLane: way(2.6, [BX, HOPPER], [BX, FRONT], [BX - side, FRONT]), toBay: way(2.6, [BX - side, FRONT], [bay, FRONT], [bay, TOE]),
    fromBay: way(2.6, [bay, TOE], [bay, FRONT], [bay + side, FRONT]), toLane: way(2.6, [bay + side, FRONT], [BX, FRONT], [BX, HOPPER]),
  };
});

/** Drive along a path from one distance to another (backwards when `to` is smaller), or stand still for some seconds */
interface Leg { readonly name: string; readonly path?: RoutePath; readonly from?: number; readonly to?: number; readonly fast?: number; readonly wait?: number }
export class Driver {
  leg: Leg;
  s: number;
  path: RoutePath;
  /** 0..1 through a stop */
  waited = 0;
  /** Metres rolled, for the wheels */
  rolled = 0;
  private speed = 0;
  private t = 0;
  private rest: Leg[] = [];
  constructor(first: Leg, path: RoutePath, s: number, private readonly plan: () => Leg[]) { this.leg = first; this.path = path; this.s = s; }
  run(dt: number): void {
    const { path, to = 0, wait } = this.leg;
    let done: boolean;
    if (path) {
      const left = to - this.s;
      const top = Math.min(this.leg.fast ?? 4, Math.sqrt(2 * Math.abs(left)) + 0.03);
      this.speed = Math.min(top, this.speed + 1.1 * dt);
      const step = Math.sign(left) * Math.min(Math.abs(left), this.speed * dt);
      this.s += step;
      this.rolled += step;
      done = Math.abs(to - this.s) < 0.01;
    } else {
      this.t += dt;
      this.waited = Math.min(1, this.t / Math.max(0.01, wait!));
      done = this.waited >= 1;
    }
    if (!done) return;
    if (!this.rest.length) this.rest = this.plan();
    this.leg = this.rest.shift()!;
    this.speed = this.t = this.waited = 0;
    if (this.leg.path) { this.path = this.leg.path; this.s = this.leg.from!; }
  }
}
const smooth = (x: number, a: number, b: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Haulage {
  /** What the trailer brings, and how full it is */
  feed: Feed = 0;
  load = 1;
  /** 0 = trailer flat, 1 = tipped up */
  tip = 0;
  /** Fresh heap left by the trailer, 0..1; the loader pushes it up the big one */
  readonly fresh: [number, number, number] = [0, 0, 0];
  scoop: Feed = 0;
  bucket = 0;
  /** 0 = bucket at the ground, 1 = above the hopper, and how far it is turned over */
  lift = 0;
  dump = 0;
  moving = false;
  /** The loader's tail points the way it drives */
  backwards = true;
  readonly tractor: Driver;
  readonly loader: Driver;
  private time = NaN;
  private rate = 1;
  private readonly owed: readonly [number[], number[]] = [[0, 0.3, 0], [0, 0, 0.3]];
  private q: Controls;
  constructor(sim: Sim) {
    this.q = sim.controls;
    this.tractor = new Driver({ name: 'weigh', wait: 5 }, arrive, WEIGH_IN, () => this.trip());
    this.loader = new Driver({ name: 'idle', wait: 2 }, scoops[0]!.fromLane, 0, () => this.round());
  }
  /** Takes turns, so that over time every feed gets the share set in the controls */
  private next(owed: number[]): Feed {
    shares(this.q).forEach((x, i) => { owed[i]! += x; });
    const i = owed.indexOf(Math.max(...owed)) as Feed;
    owed[i]! -= 1;
    return i;
  }
  private trip(): Leg[] {
    const lane = lanes[this.feed]!;
    return [
      { name: 'in', path: arrive, from: WEIGH_IN, to: lane.stop }, { name: 'back', path: lane.back, from: lane.from, to: 0, fast: 1.8 }, { name: 'tip', wait: 10 },
      { name: 'out', path: lane.leave, from: 0, to: lane.weigh }, { name: 'weigh-empty', wait: 4 }, { name: 'leave', path: lane.leave, from: lane.weigh, to: lane.leave.length - 9, fast: 9 },
      // The driving pace stays calm; more feed means a shorter gap until the next load
      { name: 'away', wait: Math.max(1, 125 / this.rate - 105) }, { name: 'arrive', path: arrive, from: 0, to: WEIGH_IN, fast: 9 }, { name: 'weigh', wait: 5 },
    ];
  }
  private round(): Leg[] {
    const { name, s } = this.tractor.leg.path ? { name: this.tractor.leg.name, s: this.tractor.s } : { name: this.tractor.leg.name, s: 0 };
    // Only while the tractor is well away from the yard
    if (!(['weigh-empty', 'leave', 'away'].includes(name) || (name === 'arrive' && s < 60))) return [{ name: 'idle', wait: 1 }];
    this.scoop = this.next(this.owed[1]);
    const r = scoops[this.scoop]!;
    const go = (name: string, path: RoutePath): Leg => ({ name, path, from: 0, to: path.length, fast: 3 });
    return [
      go('lane', r.fromLane), go('bay', r.toBay), { name: 'fill', wait: 2 }, go('reverse', r.fromBay), go('carry', r.toLane), { name: 'dump', wait: 5 },
      { name: 'idle', wait: Math.max(1, 5 / this.rate - 3) },
    ];
  }
  /** `time` = seconds of unpaused animation; asking twice in one frame changes nothing */
  update(sim: Sim, time: number): this {
    const dt = Math.min(0.1, Math.max(0, time - this.time)) || 0;
    this.time = time;
    this.q = sim.controls;
    this.rate = Math.max(0.05, sim.flows.feed.fraction);
    this.moving = sim.flows.feed.fraction > STOPPED;
    if (!dt || !this.moving) return this;
    const [t, l] = [this.tractor, this.loader];
    const before = t.leg.name;
    t.run(dt);
    if (before === 'away' && t.leg.name === 'arrive') { this.feed = this.next(this.owed[0]); this.load = 1; }
    const w = t.leg.name === 'tip' ? t.waited : 0;
    this.tip = smooth(w, 0, 0.4) - smooth(w, 0.75, 1);
    if (w) this.load = 1 - smooth(w, 0.28, 0.68);
    for (const i of [0, 1, 2] as const) this.fresh[i] = w && i === this.feed ? Math.max(this.fresh[i], 1 - this.load) : Math.max(0, this.fresh[i] - dt / 16);
    l.run(dt);
    const p = l.leg.path ? l.s / l.leg.path.length : l.waited;
    const { name } = l.leg;
    if (l.leg.path) this.backwards = name === 'lane' || name === 'reverse';
    this.bucket = name === 'fill' ? smooth(p, 0.1, 0.9) : name === 'dump' ? 1 - smooth(p, 0.35, 0.7) : ['reverse', 'carry'].includes(name) ? 1 : 0;
    this.lift = name === 'carry' ? 0.12 + 0.88 * smooth(p, 0.45, 0.8) : name === 'dump' ? 1 : name === 'lane' ? 1 - smooth(p, 0.15, 0.7) : name === 'reverse' ? 0.12 : name === 'fill' ? 0.12 * smooth(p, 0.5, 1) : name === 'idle' ? this.lift : 0;
    this.dump = name === 'dump' ? smooth(p, 0.1, 0.45) - smooth(p, 0.8, 1) : 0;
    return this;
  }
  get away(): boolean { return this.tractor.leg.name === 'away'; }
  /** Tonnes on the weighbridge: each axle counts while it stands on the deck */
  get weight(): number {
    const t = this.tractor;
    const on = (ahead: number): number => { t.path.sample(t.s + ahead, probe); return Math.abs(probe.z - ROAD) < 1.5 && Math.abs(probe.x) < 6.7 ? 1 : 0; };
    const empty = d('tractorEmpty');
    return on(0) * (0.4 * empty + d('trailerLoad') * this.load) + on(AHEAD.rear) * 0.36 * empty + on(AHEAD.front) * 0.24 * empty;
  }
}
const all = new WeakMap<Sim, Haulage>();
export function haulage(sim: Sim, time: number): Haulage {
  let h = all.get(sim);
  if (!h) all.set(sim, (h = new Haulage(sim)));
  return h.update(sim, time);
}
