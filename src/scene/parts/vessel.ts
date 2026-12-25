/** Tanks and pressure vessels, and the things bolted to them. */
import type { Port, Vec3 } from '../../data/equipment';
import { aim, bar, box, cyl, dome, faces, isHigh, join, polar, put, repeat, revolve, sheet, tube, wallRing } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { boltCircle } from './pipe';

/** Profile points of a dished end (2:1 ellipse). `up` true = top end, listed bottom to top either way. */
export function dishedEnd(r: number, y: number, up: boolean, steps = isHigh() ? 7 : 4): Array<[number, number]> {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (Math.PI / 2) * (i / steps);
    return up ? [r * Math.cos(a), y + (r / 2) * Math.sin(a)] : [r * Math.sin(a), y - (r / 2) * Math.cos(a)];
  });
}
/** Closed pressure vessel body with dished ends. `h` is the total height; it stands on its lowest point at y = 0. */
export const dishedVessel = (r: number, h: number, paint: Paint): Geo =>
  revolve([...dishedEnd(r, r / 2, false), ...dishedEnd(r, h - r / 2, true)], paint, { crease: 0.9 });
/** Outer profile of a dishedVessel whose lowest point is at height `y`, or only the piece between two heights. */
export const dishedPiece = (r: number, h: number, y: number, from = -Infinity, to = Infinity): Array<[number, number]> => [
  ...(from > y ? [[r, from] as [number, number]] : []), ...[...dishedEnd(r, y + r / 2, false), ...dishedEnd(r, y + h - r / 2, true)].filter((p) => p[1] > from && p[1] < to), ...(to < y + h ? [[r, to] as [number, number]] : []),
];
/** Outline of its cut wall, `t` thick, for Kit.section. */
export const vesselWall = (r: number, h: number, t: number, y: number, from = -Infinity, to = Infinity): Array<[number, number]> =>
  [...dishedPiece(r, h, y, from, to), ...dishedPiece(r - t, h - 2 * t, y + t, from, to).reverse()];
/** Ring that joins two halves of a vessel of radius r. */
export const girth = (r: number, y: number, out = 0.06, h = 0.03, paint: Paint = 'steel'): Geo => put(revolve([[r, 0], [r + out, 0], [r + out, h], [r, h]], paint), 0, y);
/** Outline of what lies in the dished bottom of that vessel, up to height `top`. */
export const vesselFill = (r: number, top: number, y = 0): Array<[number, number]> => [...dishedEnd(r, y + r / 2, false).filter((q) => q[1] < top - 0.005), [r, top], [0, top]];
/** Cut wall of a dished vessel, facing +z: the half at x > 0, or at x < 0 with side = -1. t is the thickness, drawn thicker than real to be seen. */
export function dishedCut(r: number, h: number, t: number, paint: Paint, side = 1): Geo {
  const ring = (o: number): Array<[number, number]> => [...dishedEnd(r - o, r / 2 + o / 2, false), ...dishedEnd(r - o, h - r / 2 - o / 2, true)];
  return sheet([...ring(0), ...ring(t).reverse()].map(([x, y]) => [x * side, y] as const), paint);
}
/** The same lying down along x, centred on the origin. */
export const lyingVessel = (r: number, length: number, paint: Paint): Geo => put(dishedVessel(r, length, paint), length / 2, 0, 0, 0, 0, Math.PI / 2);

/** Support skirt with an access opening shadow, under an upright vessel. */
export const skirt = (r: number, h: number, paint: Paint): Geo =>
  join(revolve([[r * 1.12, 0], [r * 1.12, 0.03], [r * 0.96, 0.03], [r * 0.96, h]], paint), put(box(r * 0.5, h * 0.55, 0.02, 'steelDark'), 0, h * 0.12, r * 0.955), boltCircle(r * 1.05, 0.03, 12, 0.014));
/** Three or four legs reaching from the ground to height h on a circle of radius r. */
export const legs = (r: number, h: number, n: 3 | 4, paint: Paint, w = 0.08): Geo =>
  repeat(join(box(w * 2.2, 0.02, w * 2.2, 'steel'), box(w, h, w, paint)), Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n + Math.PI / 4; return [r * Math.cos(a), 0, r * Math.sin(a), -a] as const; }));
/** Saddle for a lying vessel of radius r whose axis is at height `axis`. */
export const saddle = (r: number, axis: number, paint: Paint = 'steelDark'): Geo =>
  join(box(0.16, 0.03, r * 1.9, paint), box(0.03, axis - r * 0.72, r * 1.6, paint), put(revolve([[r * 1.0, -0.07], [r * 1.04, -0.07], [r * 1.04, 0.07], [r * 1.0, 0.07]], paint, { from: 0.25, sweep: Math.PI - 0.5 }).rotateX(Math.PI / 2).rotateY(Math.PI / 2), 0, axis));

/** Upright round tank with flat bottom: wall with thickness, floor and stiffening rings. Open at the top. */
export function flatTank(r: number, h: number, paint: Paint, o: { thick?: number; rings?: number; band?: Paint } = {}): Geo {
  const t = o.thick ?? 0.05;
  const n = o.rings ?? 2;
  return join(
    wallRing(r, h, t, paint), cyl(r - t * 0.5, 0.06, 'concreteDark'),
    ...Array.from({ length: n }, (_, i) => put(revolve([[r, 0], [r + 0.05, 0], [r + 0.05, 0.07], [r, 0.07]], o.band ?? 'tankBand'), 0, (h * (i + 1)) / (n + 1))),
    put(revolve([[r, 0], [r + 0.06, 0], [r + 0.06, 0.09], [r - t, 0.09]], o.band ?? 'tankBand'), 0, h - 0.06),
  );
}
/** Upright metal sheet with trapezoidal ribs round a tank. R = outside of the ribs. */
export function ribbedSheet(R: number, h: number, paint: Paint, depth = 0.08): Geo {
  if (!isHigh()) return revolve([[R - depth / 2, 0], [R - depth / 2, h]], paint);
  const n = Math.round(R * 9);
  const line = Array.from({ length: n }, (_, i) => [[0, 0], [0.12, depth], [0.5, depth], [0.62, 0]].map(([u, out]) => polar((2 * Math.PI * (i + u!)) / n, R - depth + out!, 0))).flat();
  return faces(line.map((a, i) => { const b = line[(i + 1) % line.length]!; return [b, a, [a[0], h, a[2]], [b[0], h, b[2]]] as const; }), paint);
}
/** Shallow cone roof sheet for a tank, resting on y = 0. */
export const coneRoof = (r: number, rise: number, paint: Paint): Geo => join(revolve([[r + 0.08, -0.05], [r + 0.08, 0.02], [0.25, rise], [0, rise]], paint), put(cyl(0.22, 0.18, 'steel'), 0, rise));
/** Fabric roof dome with straps lying over it. */
export function strappedDome(r: number, rise: number, paint: Paint, strap: Paint, straps = 8): Geo {
  const R = (r * r + rise * rise) / (2 * rise);
  const a0 = Math.asin(Math.min(1, r / R));
  const n = isHigh() ? 12 : 6;
  const line = Array.from({ length: n + 1 }, (_, i): Vec3 => { const a = a0 * (1 - i / n); return [(R + 0.02) * Math.sin(a), (R + 0.02) * Math.cos(a) - (R - rise), 0]; });
  const one = tube(line, 0.045, strap, { seg: 4, open: true });
  return join(dome(r, rise, paint), ...Array.from({ length: straps }, (_, i) => put(one.clone(), 0, 0, 0, 0, (2 * Math.PI * i) / straps)));
}

/** Round access cover with bolts and a hinge arm, facing `dir`, centred on `at`. */
export function manhole(r: number, at: Vec3, dir: Vec3, paint: Paint = 'steel'): Geo {
  return aim(join(cyl(r * 0.85, 0.1, paint), put(cyl(r, 0.04, paint), 0, 0.08), put(cyl(r, 0.035, 'steelDark'), 0, 0.125), put(boltCircle(r * 0.88, 0.16, 12, 0.014), 0, 0), put(bar([-r * 0.35, 0.19, 0], [r * 0.35, 0.19, 0], 0.025, 0.025, 'steelDark'), 0, 0)), dir, at);
}
/** Strokes of each character on a grid 2 wide and 4 high: "xy xy ..." is one line, | starts the next. */
const STROKES: Readonly<Record<string, string>> = {
  A: '00 03 14 23 20|02 22', B: '00 04 14 23 12 02|12 21 10 00', C: '23 14 03 01 10 21', D: '00 04 14 23 21 10 00', E: '20 00 04 24|02 12', F: '00 04 24|02 12',
  G: '23 14 03 01 10 21 22 12', H: '00 04|20 24|02 22', I: '10 14', K: '00 04|24 02 20', L: '04 00 20', M: '00 04 12 24 20', O: '10 01 03 14 23 21 10', P: '00 04 14 23 12 02',
  R: '00 04 14 23 12 02|12 20', S: '01 10 21 12 03 14 23', T: '10 14|04 24', V: '04 10 24', W: '04 00 12 20 24', '-': '02 22',
  0: '10 01 03 14 23 21 10', 1: '03 14 10', 2: '03 14 23 00 20', 3: '04 24 12 21 10 01', 4: '10 14 01 21', 5: '24 04 02 12 21 10 01', 6: '23 14 03 01 10 21 12 01', 7: '04 24 10', 8: '12 03 14 23 12 01 10 21 12', 9: '01 10 21 23 14 03 12 23',
};
/** Raised no more than a fifth of the stroke spacing: on small letters the sides would fill the gaps */
const RAISED = 0.2;
/** Equipment tag in raised letters `h` high, facing +z, centred on x, standing on y = 0. Needs no texture, so it stays sharp and costs no draw call. */
export function sign(text: string, h: number, paint: Paint): Geo {
  const s = h / 4;
  const step = s * 3;
  const x0 = -((text.length - 1) * step) / 2 - s;
  return join(...[...text].flatMap((ch, i) => (STROKES[ch] ?? '').split('|').flatMap((line) => {
    const p = line.split(' ').filter(Boolean).map((q): Vec3 => [x0 + i * step + Number(q[0]) * s, Number(q[1]) * s, 0]);
    return p.slice(1).map((b, k) => {
      const a = p[k]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ex, ey] = [((b[0] - a[0]) / l) * s * 0.12, ((b[1] - a[1]) / l) * s * 0.12]; // overlap at the corners
      return bar([a[0] - ex, a[1] - ey, 0], [b[0] + ex, b[1] + ey, 0], s * 0.55, Math.min(0.03, s * RAISED), paint);
    });
  })));
}
/** Name plate on a wall: a plain pale plate at a point, facing `dir`. */
export const plate = (w: number, h: number, at: Vec3, dir: Vec3): Geo => aim(put(box(w, 0.015, h, 'white'), 0, 0), dir, at);
/** Sight glass: pale tube between two short arms, on the outside of a vessel at local x = r, from y0 to y1. */
export const sightGlass = (r: number, y0: number, y1: number): Geo =>
  join(tube([[r, y0, 0], [r + 0.08, y0, 0], [r + 0.08, y1, 0], [r, y1, 0]], 0.014, 'steel', { seg: 6 }), put(cyl(0.024, y1 - y0 - 0.08, 'white'), r + 0.08, y0 + 0.04));
/** Where a port sits on the ground plan, as an angle about the item's centre. */
export const portAngle = (p: Port): number => Math.atan2(p.pos[2], p.pos[0]);
