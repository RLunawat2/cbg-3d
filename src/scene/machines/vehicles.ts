/** Road vehicles. All face -x (west), stand on y = 0 and are centred in x and z. */
import { box, casing, disc, heap, isHigh, join, prism, put, repeat, revolve, rod } from '../parts';
import type { Geo, Paint } from '../parts';

/** Tyre with rim, axle along z, centred on the origin. */
export function wheel(r: number, w: number, rim: Paint = 'steel'): Geo {
  return join(
    put(revolve([[r * 0.55, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.9, w / 2], [r * 0.55, w / 2]], 'rubber', { crease: 0.9 }), 0, 0, 0, Math.PI / 2),
    put(revolve([[0, -w * 0.3], [r * 0.56, -w * 0.42], [r * 0.56, w * 0.42], [0, w * 0.3]], rim), 0, 0, 0, Math.PI / 2),
  );
}
const pair = (x: number, r: number, w: number, track: number, rim?: Paint) => repeat(wheel(r, w, rim), [[x, r, track / 2], [x, r, -track / 2]]);

/** Farm tractor, about 3.6 m long and 2.8 m high. */
export const tractor = (): Geo => join(
  pair(0.75, 0.82, 0.45, 1.75, 'safety'), pair(-1.2, 0.55, 0.34, 1.6, 'safety'),
  put(casing(1.75, 0.75, 0.75, 'tractor', 0.1), -0.95, 0.85), put(box(1.6, 0.32, 0.6, 'steelDark'), -0.7, 0.55), put(box(0.05, 0.5, 0.6, 'steelDark'), -1.84, 0.95),
  put(casing(1.25, 0.6, 1.25, 'tractor', 0.08), 0.6, 0.85), put(casing(1.2, 1.15, 1.2, 'window', 0.08), 0.58, 1.4), put(box(1.35, 0.1, 1.35, 'tractor'), 0.58, 2.52),
  ...[-0.6, 0.6].map((z) => put(box(0.07, 1.1, 0.07, 'tractor'), 0, 1.42, z)),
  ...[-0.88, 0.88].map((z) => put(box(1.25, 0.08, 0.5, 'tractor'), 0.75, 1.68, z)), rod([-1.0, 1.55, 0.22], [-1.0, 2.35, 0.22], 0.045, 'steelDark'),
);
/** Tipping trailer, about 4.8 m long. */
export const trailer = (): Geo => join(
  pair(0.55, 0.5, 0.36, 1.7), pair(1.65, 0.5, 0.36, 1.7),
  put(box(4.9, 0.18, 0.9, 'steelDark'), 0, 0.72), rod([-2.4, 0.75, 0], [-3.3, 0.7, 0], 0.06, 'steelDark'),
  put(box(4.8, 0.1, 2.3, 'trailer'), 0, 0.98), ...[-1.12, 1.12].map((z) => put(box(4.8, 0.95, 0.07, 'trailer'), 0, 1.0, z)), ...[-2.37, 2.37].map((x) => put(box(0.07, 0.95, 2.3, 'trailer'), x, 1.0, 0)),
  ...(isHigh() ? [-1.8, -0.6, 0.6, 1.8].flatMap((x) => [-1.17, 1.17].map((z) => put(box(0.09, 0.95, 0.06, 'steelDark'), x, 1.0, z))) : []),
);
/** Flat-bed truck that carries racks of gas cylinders: chassis and cab only. About 7 m long. */
export const cylinderTruck = (): Geo => join(
  pair(-2.45, 0.46, 0.3, 1.9), pair(1.3, 0.46, 0.44, 1.8), pair(2.4, 0.46, 0.44, 1.8),
  put(box(6.7, 0.22, 0.85, 'steelDark'), 0.05, 0.6), put(box(4.9, 0.1, 2.25, 'truckBed'), 1.0, 0.84),
  put(casing(1.55, 1.75, 2.2, 'truck', 0.12), -2.65, 0.7), put(prism([[-3.46, 1.55], [-3.38, 1.55], [-3.26, 2.25], [-3.34, 2.25]], 1.9, 'window'), 0, 0),
  ...[-1.1, 1.1].map((z) => put(box(0.75, 0.6, 0.03, 'window'), -2.75, 1.6, z)), put(box(0.12, 0.35, 2.1, 'steelDark'), -3.42, 0.6), put(box(0.06, 0.22, 1.3, 'steelDark'), -3.44, 1.05),
);
/** Rack of lying cylinders, axis along x, standing on y = 0. */
export function cylinderRack(l: number, h: number, d: number, rows: number, cols: number, r: number, paint: Paint): { frame: Geo; cylinders: Geo } {
  const [px, py] = [(d - 0.2) / cols, (h - 0.2) / rows];
  const one = join(put(revolve([[0, 0], [r * 0.6, 0.03], [r, r * 0.8], [r, l - 0.55], [r * 0.5, l - 0.36], [r * 0.3, l - 0.3], [r * 0.3, l - 0.24], [0, l - 0.24]], paint, { crease: 1.1, seg: isHigh() ? 14 : 7 }), l / 2 - 0.12, 0, 0, 0, 0, Math.PI / 2), put(disc(r * 0.34, 0.09, 'brass'), -l / 2 + 0.05));
  const spots = Array.from({ length: rows * cols }, (_, i) => [0, 0.14 + py * (Math.floor(i / cols) + 0.5), (-(cols - 1) / 2 + (i % cols)) * px] as const);
  const bars = [-l / 2 + 0.3, 0, l / 2 - 0.3];
  return {
    cylinders: repeat(one, spots),
    frame: join(
      ...bars.map((x) => join(...[-1, 1].map((s) => put(box(0.08, h, 0.08, 'steelDark'), x, 0, s * (d / 2 - 0.04))), ...Array.from({ length: rows + 1 }, (_, i) => put(box(0.08, 0.05, d - 0.1, 'steelDark'), x, 0.08 + (i * (h - 0.13)) / rows)))),
      ...[-1, 1].flatMap((s) => [0.03, h - 0.08].map((y) => put(box(l, 0.08, 0.08, 'steelDark'), 0, y, s * (d / 2 - 0.04)))),
    ),
  };
}
export const cargo = (w: number, d: number, h: number): Geo => heap(w, d, h, 'grass', 2);
