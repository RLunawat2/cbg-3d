/** Instruments and signs of life: gauges, transmitters, flow meters, probes, lamps, posts. */
import { box, casing, cyl, isHigh, join, put, revolve, rod } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { alongX, flange, flangeRadius, flangeThickness, pipeRadius } from './pipe';

/** Round dial facing +z, centred on the origin, with a stem of length `stem` going down. The needle is separate so it can turn about z. */
export function gauge(r = 0.07, stem = 0.12): { body: Geo; needle: Geo } {
  const back = put(revolve([[0, -0.02], [r, -0.02], [r, 0.02], [r * 0.9, 0.02], [r * 0.9, 0.012], [0, 0.012]], 'steelDark'), 0, 0, 0, Math.PI / 2);
  const face = put(revolve([[0, 0.013], [r * 0.9, 0.013]].reverse() as Array<[number, number]>, 'white'), 0, 0, 0, Math.PI / 2);
  const ticks = isHigh() ? [-2, -1, 0, 1, 2].map((k) => put(box(r * 0.05, r * 0.18, 0.004, 'steelDark'), 0, r * 0.62, 0.015).rotateZ(-k * 0.6)) : [];
  return {
    body: join(back, face, ...ticks, rod([0, -r, 0], [0, -r - stem, 0], 0.012, 'brass', 6)),
    needle: join(put(box(r * 0.08, r * 0.7, 0.005, 'warnRed'), 0, -r * 0.1, 0.018)),
  };
}
/** Two-lid electronic head on a neck, standing on y = 0. The usual "this is a transmitter" shape. */
export function transmitter(h = 0.35, paint: Paint = 'machine'): Geo {
  const r = Math.min(0.075, h * 0.2);
  const y = h - r;
  return join(
    rod([0, 0, 0], [0, y, 0], r * 0.28, 'steel', 8),
    put(revolve([[0, -r * 1.25], [r * 0.95, -r * 1.25], [r * 0.95, -r * 0.7], [r * 0.8, -r * 0.7], [r * 0.8, r * 0.7], [r * 0.95, r * 0.7], [r * 0.95, r * 1.25], [0, r * 1.25]], paint), 0, y, 0, Math.PI / 2),
    put(revolve([[0, 0.002], [r * 0.6, 0.002]].reverse() as Array<[number, number]>, 'white'), 0, y, r * 1.25, Math.PI / 2),
    put(cyl(r * 0.28, r * 0.5, 'steelDark'), r * 0.75, y, 0, 0, 0, -Math.PI / 2),
  );
}
/** Flow meter in a pipe along x, centred on the origin, with its head on top reaching up to `top`. */
export function flowMeter(dn: number, half: number, top: number): { body: Geo; head: Geo } {
  const r = pipeRadius(dn);
  const t = flangeThickness(dn);
  return {
    body: join(put(flange(dn), half - t), put(flange(dn), -half, 0, 0, 0, Math.PI), alongX(revolve([[r, -half], [r * 1.3 + 0.01, -half * 0.6], [r * 1.3 + 0.01, half * 0.6], [r, half]], 'machine', { crease: 0.3 }))),
    head: put(transmitter(Math.max(0.12, top - r * 1.2), 'machine'), 0, r * 1.2),
  };
}
/** Tapping on a pipe with a head, for pressure and gas quality. Pipe along x, centred on the origin. */
export function pipeTap(dn: number, top: number, paint: Paint = 'machine'): { body: Geo; head: Geo } {
  const r = pipeRadius(dn);
  return {
    body: join(alongX(revolve([[r * 1.12 + 0.004, -0.05], [r * 1.12 + 0.004, 0.05]], 'steel')), put(cyl(0.018, 0.05, 'brass'), 0, r)),
    head: put(transmitter(Math.max(0.12, top - r - 0.04), paint), 0, r + 0.04),
  };
}
/** Sensor pushed through a tank wall: the rod points along -z into the tank, the head stays outside at the origin. */
export function wallProbe(length: number, paint: Paint = 'machine'): Geo {
  return join(put(alongX(cyl(0.07, 0.03, 'steel')), 0, 0, 0, 0, Math.PI / 2), rod([0, 0, 0.03], [0, 0, -length], 0.018, 'stainless', 8), put(transmitter(0.24, paint), 0, -0.02, 0.1), rod([0, 0, 0], [0, 0, 0.1], 0.02, 'steel', 8));
}
/** Post with a base plate, standing on y = 0. */
export const post = (h: number, r = 0.03, paint: Paint = 'galvanised'): Geo => join(box(0.24, 0.02, 0.24, 'steel'), rod([0, 0.02, 0], [0, h, 0], r, paint, 8));
/** Matte indicator lamp facing +z. */
export const lamp = (r: number, paint: Paint): Geo => put(revolve([[r * 1.25, 0], [r * 1.25, r * 0.4], [r, r * 0.4], [r * 0.7, r * 0.9], [0, r * 1.05]], paint, { crease: 0.9 }), 0, 0, 0, Math.PI / 2);
/** Cabinet door panel with handle, facing +z, standing on y = 0. */
export const cabinet = (w: number, h: number, d: number, paint: Paint): Geo =>
  join(casing(w, h, d, paint, 0.03), put(box(w * 0.88, h * 0.86, 0.02, 'claddingDark'), 0, h * 0.07, d / 2), put(box(0.03, 0.14, 0.03, 'steelDark'), w * 0.34, h * 0.45, d / 2 + 0.02));
/** Collar height helper: how far the flange of a pipe reaches from its axis. */
export const reach = (dn: number): number => flangeRadius(dn);
