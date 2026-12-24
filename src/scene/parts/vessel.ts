/** Tanks and pressure vessels, and the things bolted to them. */
import type { Port, Vec3 } from '../../data/equipment';
import { aim, bar, box, cyl, dome, isHigh, join, put, repeat, revolve, tube, wallRing } from './geo';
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
  join(box(0.16, 0.03, r * 1.9, paint), box(0.03, axis - r * 0.72, r * 1.6, paint), put(revolve([[r * 1.0, -0.07], [r * 1.04, -0.07], [r * 1.04, 0.07], [r * 1.0, 0.07]], paint, { from: 0.25, sweep: Math.PI - 0.5 }), 0, axis, 0, Math.PI / 2, 0, 0).rotateY(0));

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
/** Name plate on a wall: a plain pale plate at a point, facing `dir`. */
export const plate = (w: number, h: number, at: Vec3, dir: Vec3): Geo => aim(put(box(w, 0.015, h, 'white'), 0, 0), dir, at);
/** Sight glass: pale tube between two short arms, on the outside of a vessel at local x = r, from y0 to y1. */
export const sightGlass = (r: number, y0: number, y1: number): Geo =>
  join(tube([[r, y0, 0], [r + 0.08, y0, 0], [r + 0.08, y1, 0], [r, y1, 0]], 0.014, 'steel', { seg: 6 }), put(cyl(0.024, y1 - y0 - 0.08, 'white'), r + 0.08, y0 + 0.04));
/** Where a port sits on the ground plan, as an angle about the item's centre. */
export const portAngle = (p: Port): number => Math.atan2(p.pos[2], p.pos[0]);
