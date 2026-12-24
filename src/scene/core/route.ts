/** Pipe routes with rounded bends. Pure numbers: used by the pipe builder, the flow markers, labels and tests. */
import type { Vec3 } from '../../data/equipment';

export interface PathSample { x: number; y: number; z: number; dx: number; dy: number; dz: number }
export const newSample = (): PathSample => ({ x: 0, y: 0, z: 0, dx: 1, dy: 0, dz: 0 });

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
const add = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec3): Vec3 => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };

/** Replace each square corner by an arc of the given radius (smaller where the legs are short). */
export function roundCorners(route: readonly Vec3[], radius: number, steps: number): Vec3[] {
  const out: Vec3[] = [route[0]!];
  for (let i = 1; i < route.length - 1; i++) {
    const p = route[i]!;
    const before = sub(p, route[i - 1]!);
    const after = sub(route[i + 1]!, p);
    const [d1, d2] = [unit(before), unit(after)];
    // End legs belong to one bend only, so it may use almost all of them
    const free = (l: number, isEnd: boolean) => l * (isEnd ? 0.92 : 0.499);
    const r = Math.min(radius, free(len(before), i === 1), free(len(after), i === route.length - 2));
    if (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2] > 0.999 || r < 1e-4) { out.push(p); continue; }
    const centre = add(add(p, d1, -r), d2, r);
    for (let k = 0; k <= steps; k++) {
      const a = (k / steps) * (Math.PI / 2);
      out.push(add(add(centre, d2, -r * Math.cos(a)), d1, r * Math.sin(a)));
    }
  }
  out.push(route[route.length - 1]!);
  return out;
}

/** A hose hangs: the same ends, with a sag that starts after `from` metres. */
export function sag(route: readonly Vec3[], from: number, depth: number, steps = 14): Vec3[] {
  const a = route[0]!;
  const b = route[route.length - 1]!;
  const total = len(sub(b, a));
  const dir = unit(sub(b, a));
  const out: Vec3[] = [a, add(a, dir, from)];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = add(a, dir, from + (total - from) * t);
    out.push([p[0], p[1] - depth * Math.sin(Math.PI * t) ** 2, p[2]]);
  }
  return out;
}

export class RoutePath {
  readonly points: readonly Vec3[];
  readonly length: number;
  private readonly cum: Float64Array;
  constructor(points: readonly Vec3[]) {
    this.points = points.filter((p, i) => i === 0 || len(sub(p, points[i - 1]!)) > 1e-5);
    this.cum = new Float64Array(this.points.length);
    for (let i = 1; i < this.points.length; i++) this.cum[i] = this.cum[i - 1]! + len(sub(this.points[i]!, this.points[i - 1]!));
    this.length = this.cum[this.cum.length - 1]!;
  }
  /** Position and direction at a distance from the start. Writes into `out`, so it makes no garbage. */
  sample(at: number, out: PathSample): PathSample {
    const c = this.cum;
    let lo = 0;
    let hi = c.length - 1;
    const s = Math.min(this.length, Math.max(0, at));
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (c[mid]! <= s) lo = mid; else hi = mid;
    }
    const a = this.points[lo]!;
    const b = this.points[hi]!;
    const l = c[hi]! - c[lo]!;
    const t = (s - c[lo]!) / l;
    out.dx = (b[0] - a[0]) / l; out.dy = (b[1] - a[1]) / l; out.dz = (b[2] - a[2]) / l;
    out.x = a[0] + (b[0] - a[0]) * t; out.y = a[1] + (b[1] - a[1]) * t; out.z = a[2] + (b[2] - a[2]) * t;
    return out;
  }
}
