/** Pumps with their motor and base. Each stands on y = 0, centred in x and z. */
import { box, casing, cyl, isHigh, join, put, repeat, revolve } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { alongX } from './pipe';
import { motor } from './motor';
import { skid } from './steelwork';

export interface PumpParts {
  base: Geo; casing: Geo; motor: Geo;
  /** Turning shaft, about the x axis through `shaftAt` */
  shaft: Geo; shaftAt: readonly [number, number, number];
}
/** Centrifugal pump: snail-shaped casing at +x, motor at -x. l x d is the footprint, `axis` the shaft height. */
export function centrifugalPump(l: number, d: number, axis: number, paint: Paint = 'machine'): PumpParts {
  const R = Math.min(axis - 0.12, d * 0.36);
  const m = motor(R * 0.72, l * 0.44, axis - 0.1);
  const x = l * 0.26;
  return {
    base: skid(l * 0.96, d * 0.8, 0.1),
    casing: join(
      put(alongX(revolve([[0, -R * 0.34], [R * 0.7, -R * 0.34], [R, -R * 0.2], [R, R * 0.2], [R * 0.7, R * 0.34], [0, R * 0.34]], paint, { crease: 0.9 })), x, axis),
      put(alongX(cyl(R * 0.42, R * 0.5, paint)), x + R * 0.3, axis), put(box(R * 0.55, axis - 0.1, R * 1.1, paint), x, 0.1),
    ),
    motor: put(m.body, -l * 0.02, axis, 0),
    shaft: m.shaft, shaftAt: [-l * 0.02, axis, 0],
  };
}
/** Small round-cornered compressor head with cooling fins, axis upward, standing on y = 0. */
export function finnedCylinder(r: number, h: number, paint: Paint): Geo {
  const n = isHigh() ? 7 : 3;
  return join(cyl(r * 0.8, h, paint), ...Array.from({ length: n }, (_, i) => put(cyl(r, h * 0.05, paint), 0, h * (0.12 + (0.7 * i) / (n - 1)))), put(casing(r * 1.7, h * 0.14, r * 1.7, paint, 0.01), 0, h * 0.9));
}
export const gaugeBoard = (w: number, h: number): Geo => join(casing(w, h, 0.04, 'claddingDark', 0.01), repeat(put(cyl(h * 0.24, 0.02, 'white'), 0, 0, 0, Math.PI / 2), [[-w * 0.28, h * 0.5, 0.02], [w * 0.28, h * 0.5, 0.02]]));
