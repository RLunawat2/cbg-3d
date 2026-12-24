/** Vehicles, standing on y = 0. Road vehicles face -x (west). */
import { bar, box, casing, disc, isHigh, join, prism, put, repeat, revolve, rod } from '../parts';
import type { Geo, Paint } from '../parts';

/** Tyre with rim, axle along z, centred on the origin. */
export function wheel(r: number, w: number, rim: Paint = 'steel'): Geo {
  return join(
    put(revolve([[r * 0.55, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.9, w / 2], [r * 0.55, w / 2]], 'rubber', { crease: 0.9 }), 0, 0, 0, Math.PI / 2),
    put(revolve([[0, -w * 0.3], [r * 0.56, -w * 0.42], [r * 0.56, w * 0.42], [0, w * 0.3]], rim), 0, 0, 0, Math.PI / 2),
  );
}
const pair = (x: number, r: number, w: number, track: number, rim?: Paint) => repeat(wheel(r, w, rim), [[x, r, track / 2], [x, r, -track / 2]]);
/** Two wheels on one axle, turning about the origin. Lugs on the tyre show that it turns. */
export function axle(r: number, w: number, track: number, rim?: Paint): Geo {
  const lugs = Array.from({ length: isHigh() ? 14 : 6 }, (_, i) => { const a = (i * Math.PI * 2) / (isHigh() ? 14 : 6); return [-1, 1].map((s) => put(box(0.07, r * 0.07, w * 0.5, 'rubber'), r * 0.97 * Math.sin(a), r * 0.97 * Math.cos(a), s * w * 0.22, 0, 0, -a)); }).flat();
  const one = join(wheel(r, w, rim), ...lugs, ...[0, 1, 2, 3, 4].map((i) => put(disc(0.03, w * 0.46, 'steelDark'), 0, 0, 0, 0, Math.PI / 2).translate(r * 0.3 * Math.cos(i * 1.257), r * 0.3 * Math.sin(i * 1.257), w * 0.23)));
  return join(repeat(one, [[0, 0, track / 2], [0, 0, -track / 2, Math.PI]]), rod([0, 0, -track / 2], [0, 0, track / 2], 0.06, 'steelDark', 6));
}

/** Farm tractor without wheels, about 3.6 m long and 2.8 m high. Its rear axle stands above x = 0, the front one at x = -1.95. */
export const tractorBody = (): Geo => join(
  put(casing(1.75, 0.72, 0.72, 'tractor', 0.12), -1.7, 0.88), put(box(1.6, 0.32, 0.55, 'steelDark'), -1.45, 0.55), put(box(0.05, 0.5, 0.56, 'steelDark'), -2.59, 0.95),
  ...[-1, 1].flatMap((s) => [put(box(1.1, 0.26, 0.02, 'steelDark'), -1.75, 1.05, s * 0.365), put(disc(0.07, 0.03, 'white'), -2.6, 1.38, s * 0.24), put(box(0.07, 1.1, 0.07, 'tractor'), -0.75, 1.42, s * 0.6), put(box(0.07, 1.1, 0.07, 'tractor'), 0.4, 1.42, s * 0.6),
    // Mudguards over the big wheels, front ones over the small
    put(revolve([[0.9, -0.24], [0.94, -0.24], [0.94, 0.24], [0.9, 0.24]], 'tractor', { from: -Math.PI, sweep: Math.PI * 0.85, seg: 10 }), 0, 0.82, s * 0.88, Math.PI / 2), put(box(0.35, 0.05, 0.3, 'steelDark'), -0.75, 0.62, s * 0.62), put(casing(0.07, 0.2, 0.14, 'steelDark', 0.02), -0.95, 1.95, s * 0.78)]),
  put(casing(1.3, 0.62, 1.2, 'tractor', 0.08), -0.15, 0.85), put(casing(1.14, 1.12, 1.16, 'window', 0.06), -0.18, 1.42), put(casing(1.4, 0.1, 1.36, 'tractor', 0.04), -0.18, 2.5),
  rod([-1.75, 1.55, 0.22], [-1.75, 2.35, 0.22], 0.045, 'steelDark'), bar([0.3, 0.6, 0], [0.62, 0.62, 0], 0.16, 0.08, 'steelDark'),
);
/** Chassis of the tipping trailer, its axle pair above x = 0 and its hook at x = -4.4. */
export const trailerChassis = (): Geo => join(
  ...[-1, 1].map((s) => bar([-3.55, 0.78, s * 0.42], [1.3, 0.78, s * 0.42], 0.1, 0.18, 'steelDark')), ...[-3.5, -2, -0.4, 1.2].map((x) => put(box(0.1, 0.14, 0.84, 'steelDark'), x, 0.7)),
  ...[-1, 1].map((s) => bar([-3.5, 0.78, s * 0.38], [-4.35, 0.64, s * 0.05], 0.08, 0.12, 'steelDark')), put(box(0.16, 0.08, 0.16, 'steel'), -4.38, 0.6), ...[-1, 1].map((s) => put(box(0.03, 0.1, 0.3, 'warnRed'), 1.36, 0.72, s * 0.6)),
);
/** Tipping body: the hinge at its rear end is the origin, and the floor reaches 4.8 m to -x. */
export const trailerBed = (): Geo => join(
  put(box(4.8, 0.1, 2.3, 'trailer'), -2.4, 0), put(box(0.07, 1.05, 2.3, 'trailer'), -4.77, 0.05), put(box(4.8, 0.1, 0.12, 'steelDark'), -2.4, -0.08, 0.42), put(box(4.8, 0.1, 0.12, 'steelDark'), -2.4, -0.08, -0.42),
  ...[-1, 1].flatMap((s) => [put(box(4.8, 0.95, 0.07, 'trailer'), -2.4, 0.05, s * 1.12), put(box(4.8, 0.08, 0.12, 'steelDark'), -2.4, 0.98, s * 1.12), ...(isHigh() ? [-4.2, -3, -1.8, -0.6] : []).map((x) => put(box(0.09, 0.95, 0.06, 'steelDark'), x, 0.05, s * 1.17))]),
);
/** Wheel loader without wheels and bucket, facing +x; its two axles stand at x = -0.75 and 0.75. */
export const loaderBody = (): Geo => join(
  put(casing(1.45, 0.72, 1.05, 'safety', 0.1), -0.8, 0.58), put(box(0.04, 0.45, 0.8, 'steelDark'), -1.53, 0.7), put(casing(0.98, 0.5, 0.98, 'safety', 0.06), 0.45, 0.5), put(casing(0.94, 1.02, 1.0, 'window', 0.05), 0.05, 1.08), put(casing(1.08, 0.08, 1.1, 'safety', 0.03), 0.05, 2.1),
  ...[-1, 1].flatMap((s) => [put(box(0.06, 1.0, 0.06, 'claddingDark'), 0.5, 1.1, s * 0.48), put(box(0.06, 1.0, 0.06, 'claddingDark'), -0.4, 1.1, s * 0.48), bar([0.62, 0.55, s * 0.34], [0.62, 1.32, s * 0.34], 0.1, 0.24, 'safety'), put(box(0.4, 0.05, 0.3, 'steelDark'), -0.05, 0.55, s * 0.62)]),
  rod([-1.0, 1.28, 0.3], [-1.0, 1.75, 0.3], 0.04, 'steelDark'),
);
/** Two arms from the hinge at the origin forward and down to the bucket hinge at LOADER_ARM. */
export const LOADER_ARM: readonly [number, number] = [1.35, -0.92];
export const loaderArms = (): Geo => join(...[-1, 1].flatMap((s) => [bar([0, 0, s * 0.34], [0.75, -0.2, s * 0.34], 0.08, 0.18, 'safety'), bar([0.72, -0.18, s * 0.34], [...LOADER_ARM, s * 0.34], 0.08, 0.16, 'safety')]), rod([0.72, -0.2, -0.36], [0.72, -0.2, 0.36], 0.05, 'safety'), bar([0.35, 0.05, 0], [LOADER_ARM[0] - 0.05, LOADER_ARM[1] + 0.32, 0], 0.07, 0.07, 'steel'));
/** Open bucket, its hinge at the origin, mouth to +x. */
export const loaderBucket = (): Geo => join(
  put(prism([[-0.02, -0.28], [0.85, -0.3], [0.85, -0.26], [0.12, -0.22], [0.04, 0.1], [0.06, 0.52], [0, 0.54], [-0.04, 0.1]], 1.95, 'steelDark'), 0, 0),
  ...[-1, 1].map((s) => put(prism([[0, -0.28], [0.85, -0.29], [0.6, 0.1], [0.06, 0.52], [-0.02, 0.1]], 0.04, 'steelDark'), 0, 0, s * 0.96)), ...(isHigh() ? [-0.8, -0.4, 0, 0.4, 0.8] : []).map((z) => put(box(0.14, 0.04, 0.09, 'steel'), 0.88, -0.3, z)),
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
