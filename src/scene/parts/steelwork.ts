/** Columns, beams, platforms, ladders, handrails and stairs. */
import type { Vec3 } from '../../data/equipment';
import { bar, box, hoop, isHigh, join, prism, put, repeat, rod } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';

/** I-section column standing on y = 0 with a base plate. */
export function column(h: number, w = 0.16, paint: Paint = 'galvanised'): Geo {
  if (!isHigh()) return box(w, h, w, paint);
  return join(box(w * 1.8, 0.025, w * 1.8, 'steel'), put(box(w, h, 0.02, paint), 0, 0, w / 2 - 0.01), put(box(w, h, 0.02, paint), 0, 0, -w / 2 + 0.01), box(0.018, h, w - 0.03, paint));
}
/** Beam between two points; h is its depth. */
export function beam(a: Vec3, b: Vec3, w = 0.12, h = 0.16, paint: Paint = 'galvanised'): Geo {
  if (!isHigh()) return bar(a, b, w, h, paint);
  const up = (p: Vec3, d: number): Vec3 => [p[0], p[1] + d, p[2]];
  return join(bar(up(a, h / 2 - 0.01), up(b, h / 2 - 0.01), w, 0.02, paint), bar(up(a, -h / 2 + 0.01), up(b, -h / 2 + 0.01), w, 0.02, paint), bar(a, b, 0.02, h - 0.03, paint));
}
/** Open box frame: four columns and a ring of beams, standing on y = 0. */
export function frame(w: number, h: number, d: number, paint: Paint = 'galvanised', s = 0.1): Geo {
  const [x, z] = [w / 2 - s / 2, d / 2 - s / 2];
  return join(
    repeat(column(h, s, paint), [[x, 0, z], [-x, 0, z], [x, 0, -z], [-x, 0, -z]]),
    beam([-x, h - s / 2, z], [x, h - s / 2, z], s, s, paint), beam([-x, h - s / 2, -z], [x, h - s / 2, -z], s, s, paint),
    beam([x, h - s / 2, -z], [x, h - s / 2, z], s, s, paint), beam([-x, h - s / 2, -z], [-x, h - s / 2, z], s, s, paint),
  );
}
/** Steel base with two long runners, for skid-mounted machines. */
export const skid = (w: number, d: number, h = 0.16, paint: Paint = 'steelDark'): Geo =>
  join(put(box(w, h, 0.1, paint), 0, 0, d / 2 - 0.05), put(box(w, h, 0.1, paint), 0, 0, -d / 2 + 0.05), repeat(box(0.1, h * 0.9, d - 0.2, paint), [[-w / 2 + 0.05, 0, 0], [0, 0, 0], [w / 2 - 0.05, 0, 0]]), put(box(w - 0.1, 0.015, d - 0.1, 'steel'), 0, h - 0.03));
/** Concrete plinth. */
export const plinth = (w: number, h: number, d: number): Geo => box(w, h, d, 'plinth');

/** Handrail along points at floor level: posts, top rail and mid rail, 1.1 m high. */
export function handrail(points: readonly Vec3[], paint: Paint = 'safety', o: { closed?: boolean; every?: number } = {}): Geo {
  const pts = o.closed ? [...points, points[0]!] : points;
  const parts: Geo[] = [];
  const r = isHigh() ? 0.02 : 0.024;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const up = (p: Vec3, h: number): Vec3 => [p[0], p[1] + h, p[2]];
    parts.push(rod(up(a, 1.1), up(b, 1.1), r, paint, 6));
    if (isHigh()) parts.push(rod(up(a, 0.55), up(b, 0.55), r * 0.8, paint, 6), bar(up(a, 0.06), up(b, 0.06), 0.008, 0.1, paint));
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (o.every ?? 1.4)));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p: Vec3 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n];
      parts.push(rod(p, up(p, 1.1), r, paint, 6));
    }
  }
  return join(...parts);
}
/** Round handrail for tank tops. */
export function ringRail(R: number, y: number, paint: Paint = 'safety', from = 0, sweep = Math.PI * 2): Geo {
  const n = Math.max(6, Math.round((R * sweep) / 1.5));
  const posts = Array.from({ length: n + (sweep < 6.2 ? 1 : 0) }, (_, i): Vec3 => { const a = from + (sweep * i) / n; return [R * Math.cos(a), y, R * Math.sin(a)]; });
  return join(put(hoop(R, 0.022, paint, { from, sweep }), 0, y + 1.08), isHigh() && put(hoop(R, 0.018, paint, { from, sweep }), 0, y + 0.55), repeat(rod([0, 0, 0], [0, 1.1, 0], 0.02, paint, 6), posts));
}
/** Grating floor at height y with edge channel, centred on x and z. */
export const deck = (w: number, d: number, y: number, paint: Paint = 'steel'): Geo =>
  join(put(box(w, 0.04, d, paint), 0, y - 0.04), put(box(w, 0.12, 0.05, 'galvanised'), 0, y - 0.14, d / 2 - 0.025), put(box(w, 0.12, 0.05, 'galvanised'), 0, y - 0.14, -d / 2 + 0.025));
/** Platform: deck on legs with a handrail round it. `open` leaves out one side for the ladder: 'e' | 'w' | 'n' | 's'. */
export function platform(w: number, d: number, h: number, open?: 'e' | 'w' | 'n' | 's'): Geo {
  const [x, z] = [w / 2 - 0.04, d / 2 - 0.04];
  const c: Record<string, Vec3> = { ne: [x, h, -z], nw: [-x, h, -z], sw: [-x, h, z], se: [x, h, z] };
  const loop = { n: ['nw', 'sw', 'se', 'ne'], e: ['ne', 'nw', 'sw', 'se'], s: ['se', 'ne', 'nw', 'sw'], w: ['sw', 'se', 'ne', 'nw'] };
  const pts = open ? loop[open].map((k) => c[k]!) : [c.ne!, c.nw!, c.sw!, c.se!];
  return join(deck(w, d, h), repeat(column(h - 0.14, 0.09), [[x, 0, z], [-x, 0, z], [x, 0, -z], [-x, 0, -z]]), handrail(pts, 'safety', { closed: !open }));
}
/** Upright ladder with its rungs along x, front facing +z, standing on y = 0. Tall ladders get a safety cage. */
export function ladder(h: number, paint: Paint = 'safety', cage = h > 3.5): Geo {
  const step = isHigh() ? 0.3 : 0.75;
  const rungs = Array.from({ length: Math.floor((h - 0.2) / step) }, (_, i): Vec3 => [0, 0.25 + i * step, 0]);
  const hoops = cage && isHigh() ? Array.from({ length: Math.max(1, Math.floor((h - 2.3) / 0.9) + 1) }, (_, i) => put(hoop(0.36, 0.014, paint, { from: 0, sweep: Math.PI, seg: 8 }), 0, 2.3 + i * 0.9, 0.02)) : [];
  const strips = cage && isHigh() ? [0.5, 1.57, 2.64].map((a) => rod([0.36 * Math.cos(a), 2.3, 0.02 + 0.36 * Math.sin(a)], [0.36 * Math.cos(a), h, 0.02 + 0.36 * Math.sin(a)], 0.012, paint, 5)) : [];
  return join(rod([-0.22, 0, 0], [-0.22, h + 0.9, 0], 0.022, paint, 6), rod([0.22, 0, 0], [0.22, h + 0.9, 0], 0.022, paint, 6), repeat(rod([-0.22, 0, 0], [0.22, 0, 0], 0.013, paint, 5), rungs), ...hoops, ...strips);
}
/** Straight stair rising along +x from the origin to height h, with handrails. */
export function stairs(h: number, width = 0.8, paint: Paint = 'galvanised'): Geo {
  const n = Math.max(3, Math.round(h / 0.19));
  const run = n * 0.24;
  const steps = Array.from({ length: n }, (_, i): Vec3 => [(i + 0.5) * 0.24, ((i + 1) * h) / n - 0.03, 0]);
  const side = (z: number) => join(bar([0, 0.02, z], [run, h - 0.05, z], 0.03, 0.18, paint), rod([0.1, 1, z], [run, h + 1.05, z], 0.02, 'safety', 6), rod([0.1, 0, z], [0.1, 1, z], 0.02, 'safety', 6), rod([run, h, z], [run, h + 1.05, z], 0.02, 'safety', 6));
  return join(repeat(box(0.25, 0.03, width, 'steel'), steps), side(width / 2), side(-width / 2));
}
/** Pitched roof over w (along the ridge, x) by d: two sloping sheets and gable ends. Eaves at y = 0, ridge at `rise`. */
export function gableRoof(w: number, d: number, rise: number, paint: Paint = 'roof', thick = 0.07): { south: Geo; north: Geo; gables: Geo } {
  const slope = (s: 1 | -1) => {
    const ribs = isHigh() ? Array.from({ length: Math.floor(w / 1.5) }, (_, i) => bar([-w / 2 + 0.75 + i * 1.5, rise + thick, 0], [-w / 2 + 0.75 + i * 1.5, thick, (s * d) / 2], 0.05, 0.05, paint)) : [];
    const pts: Array<readonly [number, number]> = s > 0 ? [[0, rise], [d / 2, 0], [d / 2, thick], [0, rise + thick]] : [[0, rise + thick], [-d / 2, thick], [-d / 2, 0], [0, rise]];
    return join(put(prism(pts, w, paint), 0, 0, 0, 0, -Math.PI / 2), ...ribs);
  };
  const gable = (x: number) => put(prism([[-d / 2 + 0.15, 0], [d / 2 - 0.15, 0], [0, rise]], 0.06, 'wall'), x, 0, 0, 0, -Math.PI / 2);
  return { south: slope(1), north: slope(-1), gables: join(gable(w / 2 - 0.15), gable(-w / 2 + 0.15)) };
}
