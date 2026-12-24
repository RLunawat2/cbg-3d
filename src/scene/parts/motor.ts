/** Electric motors and drives. Shaft along +x at height 0 (the shaft axis is the origin line). */
import { box, casing, cyl, isHigh, join, put, repeat, revolve } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { alongX } from './pipe';

export interface MotorParts {
  /** Finned body, fan cowl, terminal box and feet. The drive end is at x = 0 and the body reaches to -x */
  body: Geo;
  /** Shaft and coupling half, reaching to +x. Turns about x */
  shaft: Geo;
}
/** r = body radius, l = body length, both metres. Feet reach down to y = -foot. */
export function motor(r: number, l: number, foot = r * 1.15, paint: Paint = 'motor'): MotorParts {
  const n = isHigh() ? 20 : 0;
  const fins = n ? join(...Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return put(box(l * 0.62, r * 0.12, r * 0.05, paint), -l * 0.45, r * 0.9 * Math.cos(a), r * 0.9 * Math.sin(a), a, 0, 0);
  })) : null;
  return {
    body: join(
      alongX(revolve([[0, -l], [r * 0.7, -l], [r * 0.93, -l * 0.97], [r * 0.93, -l * 0.8], [r * 0.9, -l * 0.8], [r * 0.9, -l * 0.12], [r, -l * 0.12], [r, -l * 0.03], [r * 0.5, 0], [0, 0]], paint)),
      fins,
      put(casing(l * 0.3, r * 0.5, r * 0.75, 'machineDark', 0.01), -l * 0.45, r * 0.85),
      ...[-0.72, -0.2].map((k) => put(box(l * 0.1, foot - r * 0.7, r * 1.7, paint), l * k, -foot)),
    ),
    shaft: join(alongX(cyl(r * 0.2, r * 0.75, 'stainless')), put(alongX(cyl(r * 0.45, r * 0.28, 'steelDark')), r * 0.3), isHigh() && put(box(r * 0.1, r * 0.98, r * 0.12, 'safety'), r * 0.44, -r * 0.49)),
  };
}
/** Gearbox block with its output along +x, input from -x. Centred on the shaft line. */
export const gearbox = (w: number, h: number, d: number, paint: Paint = 'machineDark'): Geo =>
  join(put(casing(w, h, d, paint, 0.03), w / 2, -h / 2), repeat(box(w * 1.04, 0.02, d * 0.12, paint), [[w / 2, h * 0.5, -d * 0.3], [w / 2, h * 0.5, 0], [w / 2, h * 0.5, d * 0.3]]), alongX(cyl(h * 0.2, w * 1.12, 'steelDark')));
/** Half-round mesh guard over a coupling, from x = 0 to x = l. */
export const guard = (r: number, l: number, paint: Paint = 'safety'): Geo => put(revolve([[r, 0], [r + 0.012, 0], [r + 0.012, l], [r, l]], paint, { from: Math.PI / 2, sweep: Math.PI }), 0, 0, 0, 0, 0, -Math.PI / 2);
