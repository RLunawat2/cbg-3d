/** Road vehicles. All face -x (west), stand on y = 0 and are centred in x and z. */
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import type { Sim } from '../../sim';
import { RoutePath, roundCorners } from '../core/route';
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
/** Flat-bed truck that carries racks of gas cylinders: chassis and cab, without wheels. About 7 m long. */
export const cylinderTruck = (): Geo => join(
  put(box(6.7, 0.22, 0.85, 'steelDark'), 0.05, 0.6), put(box(4.9, 0.1, 2.25, 'truckBed'), 1.0, 0.84),
  put(casing(1.55, 1.75, 2.2, 'truck', 0.12), -2.65, 0.7), put(prism([[-3.46, 1.55], [-3.38, 1.55], [-3.26, 2.25], [-3.34, 2.25]], 1.9, 'window'), 0, 0),
  ...[-1.1, 1.1].flatMap((z) => [put(box(0.75, 0.6, 0.03, 'window'), -2.75, 1.6, z), put(box(0.025, 0.95, 0.02, 'steelDark'), -2.2, 0.95, z), put(box(0.14, 0.03, 0.04, 'steelDark'), -2.32, 1.45, z), put(box(0.08, 0.3, 0.16, 'steelDark'), -3.35, 1.65, z * 1.12), put(box(0.35, 0.06, 0.2, 'steelDark'), -2.7, 0.62, z * 0.97)]),
  put(box(0.12, 0.35, 2.1, 'steelDark'), -3.42, 0.6), put(box(0.06, 0.22, 1.3, 'steelDark'), -3.44, 1.05), ...[-0.85, 0.85].map((z) => put(box(0.05, 0.14, 0.26, 'white'), -3.48, 0.72, z)),
  ...[-0.9, 0.9].map((z) => put(box(0.05, 0.12, 0.3, 'lampRed'), 3.42, 0.7, z)), put(box(1.0, 0.4, 0.4, 'steelDark'), -0.6, 0.45, 0.8),
);
/** Its wheels, one axle each: distance from the middle and wheel width */
export const TRUCK_AXLES = [[-2.45, 0.3], [1.3, 0.44], [2.4, 0.44]] as const;
export const TRUCK_WHEEL = 0.46;
export const truckAxle = (w: number): Geo => join(...[-0.92, 0.92].map((z) => join(put(wheel(TRUCK_WHEEL, w), 0, 0, z), ...[0, 1, 2, 3, 4].map((i) => put(disc(0.03, 0.02, 'steelDark'), 0.15 * Math.cos(i * 1.257), 0.15 * Math.sin(i * 1.257), z + Math.sign(z) * w * 0.43, 0, Math.PI / 2)))));

/**
 * Where the delivery truck is, worked out from the engine alone. It drives off when it is full and comes back in time for the next filling.
 * At high time speeds the half hour between two trucks is over too quickly to drive calmly, so there the truck stays and only its load changes.
 */
const TRIP = 12; // real seconds for one way
const CALM = (d('truckSwapTime') * 3600) / (2 * TRIP); // highest time speed at which both ways fit into the swap
export const truckDocked = (sim: Sim): boolean => sim.state.truckHere || (sim.controls.timeSpeed > CALM && sim.controls.truckAvailable);
/** What the displays at the filling point show. `filling` follows the averaged flow, so it does not flicker; from an hour per second on, a count for one truck would be a blur, so the flow is shown instead. */
export function fillingNow(sim: Sim): { filling: boolean; amount: string; share: number } {
  const { value, fraction } = sim.flows.fillGas;
  const fast = sim.controls.timeSpeed >= 3600;
  return { filling: fraction > 0.1, amount: fast ? `${Math.round(value / 10) * 10} Nm³/h` : `${Math.round(sim.state.truckKg / 5) * 5} kg`, share: fast ? 0.5 : sim.readings.truckFill / 100 };
}
const DOCK: Vec3 = [62, 0, 43.4];
const road = (points: ReadonlyArray<readonly [number, number]>) => new RoutePath(roundCorners(points.map(([x, z]): Vec3 => [x - DOCK[0], 0, z - DOCK[2]]), 5.5, 8));
/** Out: past the bay, along the road, through the gate and away. Back: through the gate, along the road and into the bay from behind. Left-hand traffic */
const WAYS = { out: road([[62, 43.4], [45, 43.4], [45, 53.7], [18.2, 53.7], [18.2, 82], [-30, 82]]), back: road([[90, 78], [21.8, 78], [21.8, 50.3], [74, 50.3], [74, 43.4], [62, 43.4]]) };
/** Which way it is driving, how far along in metres, and how full it is, 0 to 1; null = out of sight. `path` is undefined while it stands at the filling point */
export function truckTrip(sim: Sim): { path?: RoutePath; at: number; load: number } | null {
  if (truckDocked(sim)) return { at: 0, load: sim.readings.truckFill / 100 };
  const hours = (TRIP * sim.controls.timeSpeed) / 3600;
  const [gone, left] = [d('truckSwapTime') - sim.state.truckTimer, sim.state.truckTimer];
  const soft = (u: number) => u * u * (3 - 2 * u);
  if (gone < hours) return { path: WAYS.out, at: WAYS.out.length * soft(gone / hours), load: 1 };
  if (left < hours) return { path: WAYS.back, at: WAYS.back.length * soft(1 - left / hours), load: 0 };
  return null;
}

/** Steel gas cylinder lying along x from 0 to l, its valve end at x = l. */
export const bottle = (l: number, r: number, paint: Paint): Geo =>
  put(revolve([[0, 0], [r * 0.6, 0.02], [r, r * 0.6], [r, l - r * 1.3], [r * 0.62, l - r * 0.6], [r * 0.3, l - r * 0.35], [r * 0.3, l], [0, l]], paint, { crease: 1.1, seg: isHigh() ? 14 : 7 }), 0, 0, 0, 0, 0, -Math.PI / 2);
/** Rack of lying cylinders, axis along x, standing on y = 0. */
export function cylinderRack(l: number, h: number, w: number, rows: number, cols: number, r: number, paint: Paint): { frame: Geo; cylinders: Geo } {
  const [px, py] = [(w - 0.2) / cols, (h - 0.2) / rows];
  const spots = Array.from({ length: rows * cols }, (_, i): Vec3 => [l / 2 - 0.1, 0.14 + py * (Math.floor(i / cols) + 0.5), (-(cols - 1) / 2 + (i % cols)) * px]);
  const bars = [-l / 2 + 0.3, 0, l / 2 - 0.3];
  return {
    cylinders: repeat(put(bottle(l - 0.45, r, paint), 0, 0, 0, 0, Math.PI), spots.map((s) => [s[0], s[1], s[2]] as const)),
    frame: join(
      ...bars.map((x) => join(...[-1, 1].map((s) => put(box(0.08, h, 0.08, 'steelDark'), x, 0, s * (w / 2 - 0.04))), ...Array.from({ length: rows + 1 }, (_, i) => put(box(0.08, 0.05, w - 0.1, 'steelDark'), x, 0.08 + (i * (h - 0.13)) / rows)))),
      ...[-1, 1].flatMap((s) => [0.03, h - 0.08].map((y) => put(box(l, 0.08, 0.08, 'steelDark'), 0, y, s * (w / 2 - 0.04)))),
      // Valves at the front end, joined by one pipe per row
      ...spots.map((s) => put(disc(r * 0.36, 0.08, 'brass'), -l / 2 + 0.29, s[1], s[2])), ...Array.from({ length: rows }, (_, i) => rod([-l / 2 + 0.24, 0.14 + py * (i + 0.5), -w / 2 + 0.15], [-l / 2 + 0.24, 0.14 + py * (i + 0.5), w / 2 - 0.15], 0.016, 'stainless', 6)),
    ),
  };
}
export const cargo = (w: number, d: number, h: number): Geo => heap(w, d, h, 'grass', 2);
