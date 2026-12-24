/** Where pipes need posts. Pure numbers, worked out from the routes so that supports always follow the data. */
import type { Connection, EquipmentItem, Vec3 } from '../../data/equipment';
import { pipeRadius } from '../parts/pipe';

export interface Support { x: number; z: number; /** Underside of the pipe */ top: number; /** Direction of the saddle, square to the pipe */ across: 'x' | 'z'; dn: number }
/** Frame that carries several parallel pipes running along x. */
export interface Portal { x: number; z0: number; z1: number; beams: number[] }
interface Leg { c: Connection; a: Vec3; b: Vec3; axis: 0 | 2; y: number }

const SPACING = 4.8;

export function legsOf(lines: readonly Connection[]): Leg[] {
  return lines.filter((c) => c.kind === 'pipe').flatMap((c) => c.route.slice(1).flatMap((b, i) => {
    const a = c.route[i]!;
    const axis = Math.abs(b[0] - a[0]) > 0.01 ? 0 : Math.abs(b[2] - a[2]) > 0.01 ? 2 : null;
    return axis === null || a[1] < 0.15 ? [] : [{ c, a, b, axis, y: a[1] } as Leg];
  }));
}
/** True when a post here would stand in a machine or in another pipe. */
export function postClashes(x: number, z: number, top: number, self: readonly Connection[], items: readonly EquipmentItem[], lines: readonly Connection[]): boolean {
  for (const i of items) {
    if (i.parentId || (i.inline && i.type !== 'gas-detector' && i.type !== 'estop')) continue;
    const [dx, dz] = [Math.abs(x - i.position[0]), Math.abs(z - i.position[2])];
    const gap = i.shape === 'cyl' ? Math.hypot(dx, dz) - Math.max(i.size[0], i.size[2]) / 2 : Math.max(dx - i.size[0] / 2, dz - i.size[2] / 2);
    if (gap < 0.45) return true;
  }
  for (const c of lines) {
    if (c.kind === 'cable') continue;
    for (let i = 1; i < c.route.length; i++) {
      const [a, b] = [c.route[i - 1]!, c.route[i]!];
      const low = Math.min(a[1], b[1]);
      if (low > top - (self.includes(c) ? 0.05 : 0) || Math.max(a[1], b[1]) < 0) continue;
      const gx = Math.max(Math.min(a[0], b[0]) - x, x - Math.max(a[0], b[0]), 0);
      const gz = Math.max(Math.min(a[2], b[2]) - z, z - Math.max(a[2], b[2]), 0);
      if (Math.hypot(gx, gz) < pipeRadius(c.dn) + (c.kind === 'haul' ? 2 : 0.2)) return true;
    }
  }
  return false;
}

export function findSupports(items: readonly EquipmentItem[], lines: readonly Connection[]): { posts: Support[]; portals: Portal[] } {
  const legs = legsOf(lines);
  // Long high pipes along x that run side by side share a rack
  const high = legs.filter((l) => l.axis === 0 && l.y > 4 && Math.abs(l.b[0] - l.a[0]) > 12);
  const racks: Leg[][] = [];
  for (const l of high) {
    const near = racks.find((r) => r.some((o) => Math.abs(o.a[2] - l.a[2]) < 2.6));
    if (near) near.push(l); else racks.push([l]);
  }
  const portals: Portal[] = [];
  const done = new Set<Leg>();
  const span = (l: Leg): [number, number] => [Math.min(l.a[l.axis], l.b[l.axis]), Math.max(l.a[l.axis], l.b[l.axis])];
  for (const rack of racks.filter((r) => r.length > 1)) {
    rack.forEach((l) => done.add(l));
    const [from, to] = [Math.min(...rack.map((l) => span(l)[0])), Math.max(...rack.map((l) => span(l)[1]))];
    const zs = rack.map((l) => l.a[2]);
    const [z0, z1] = [Math.min(...zs) - 0.55, Math.max(...zs) + 0.55];
    const n = Math.round((to - from - 1.6) / SPACING);
    for (let i = 0; i <= n; i++) {
      const at = from + 0.8 + (i * (to - from - 1.6)) / n;
      const here = rack.filter((l) => span(l)[0] <= at && span(l)[1] >= at);
      const beams = [...new Set(here.map((l) => +(l.y - pipeRadius(l.c.dn)).toFixed(3)))].sort();
      const self = here.map((l) => l.c);
      const free = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((d) => at + d).find((x) => ![z0, z1].some((z) => postClashes(x, z, beams[beams.length - 1] ?? 5, self, items, lines)));
      if (free !== undefined && beams.length) portals.push({ x: free, z0, z1, beams });
    }
  }
  const posts: Support[] = [];
  for (const l of legs) {
    if (done.has(l)) continue;
    const [from, to] = span(l);
    const long = to - from;
    if (long < 2.4) continue;
    const r = pipeRadius(l.c.dn);
    const top = l.y - r;
    if (top < 0.12) continue;
    const n = Math.max(1, Math.round(long / SPACING));
    const start = l.c.route.slice(0, l.c.route.indexOf(l.a) + 1).reduce((s, p, i, all) => (i ? s + Math.hypot(p[0] - all[i - 1]![0], p[1] - all[i - 1]![1], p[2] - all[i - 1]![2]) : 0), 0);
    for (let i = 0; i < n; i++) {
      const mid = from + ((i + 0.5) * long) / n;
      const place = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.8, -1.8].map((d) => mid + d).find((v) => {
        if (v < from + 0.5 || v > to - 0.5) return false;
        const along = start + Math.abs(v - l.a[l.axis]);
        if (l.c.inline.some((q) => Math.abs(q.at - along) < 0.5)) return false;
        return !postClashes(l.axis === 0 ? v : l.a[0], l.axis === 0 ? l.a[2] : v, top, [l.c], items, lines);
      });
      if (place !== undefined) posts.push({ x: l.axis === 0 ? place : l.a[0], z: l.axis === 0 ? l.a[2] : place, top, across: l.axis === 0 ? 'z' : 'x', dn: l.c.dn });
    }
  }
  return { posts, portals };
}
