/** Pumps with their motor and base. Each stands on y = 0, centred in x and z. */
import { box, casing, cyl, faces, isHigh, join, prism, put, repeat, revolve, tube } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { alongX } from './pipe';
import { gearbox, motor } from './motor';
import { skid } from './steelwork';
import { saddle } from './vessel';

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
/** Progressive cavity pump: a long tube with a screw turning in a rubber sleeve. Good with thick slurry. Pumps from the hopper end at -x to +x. */
export function screwPump(l: number, d: number, axis: number, paint: Paint = 'machine'): PumpParts & { rotor: Geo; rotorAt: readonly [number, number, number] } {
  const r = Math.min(axis * 0.32, d * 0.22);
  const x0 = -l * 0.1; // suction chamber
  const stator = l * 0.42;
  const m = motor(r * 0.95, l * 0.24, axis - 0.12);
  const n = isHigh() ? 72 : 24;
  const screw = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 5; return [stator * (i / n), r * 0.16 * Math.cos(a), r * 0.16 * Math.sin(a)] as const; });
  return {
    base: skid(l * 0.98, d * 0.7, 0.12),
    casing: join(
      put(alongX(revolve([[0, 0], [r * 1.25, 0], [r * 1.25, l * 0.16], [r, l * 0.18], [0, l * 0.18]], paint)), x0 - l * 0.02, axis),
      put(alongX(cyl(r * 0.86, stator, 'steelDark')), x0 + l * 0.16, axis), put(alongX(cyl(r * 1.1, 0.03, 'steel')), x0 + l * 0.16, axis), put(alongX(cyl(r * 1.1, 0.03, 'steel')), x0 + l * 0.16 + stator - 0.03, axis),
      put(saddle(r * 0.86, axis - 0.12), x0 + l * 0.3, 0.12), put(saddle(r * 0.86, axis - 0.12), x0 + l * 0.52, 0.12),
    ),
    motor: join(put(m.body, -l * 0.25, axis, 0), put(gearbox(l * 0.1, r * 1.7, r * 1.7), -l * 0.24, axis, 0), put(box(l * 0.1, axis - r * 0.8 - 0.12, r * 1.2, 'machineDark'), -l * 0.19, 0.12)),
    shaft: alongX(cyl(r * 0.3, l * 0.06, 'stainless')), shaftAt: [-l * 0.14, axis, 0],
    rotor: tube(screw.map((p) => [p[0], p[1], p[2]] as const), r * 0.42, 'stainless', { seg: isHigh() ? 10 : 6 }),
    rotorAt: [x0 + l * 0.16, axis, 0],
  };
}
/** Small round-cornered compressor head with cooling fins, axis upward, standing on y = 0. */
export function finnedCylinder(r: number, h: number, paint: Paint): Geo {
  const n = isHigh() ? 7 : 3;
  return join(cyl(r * 0.8, h, paint), ...Array.from({ length: n }, (_, i) => put(cyl(r, h * 0.05, paint), 0, h * (0.12 + (0.7 * i) / (n - 1)))), put(casing(r * 1.7, h * 0.14, r * 1.7, paint, 0.01), 0, h * 0.9));
}
export const gaugeBoard = (w: number, h: number): Geo => join(casing(w, h, 0.04, 'claddingDark', 0.01), repeat(put(cyl(h * 0.24, 0.02, 'white'), 0, 0, 0, Math.PI / 2), [[-w * 0.28, h * 0.5, 0.02], [w * 0.28, h * 0.5, 0.02]]));

type Outline = ReadonlyArray<readonly [number, number]>;
/** Closed outline in the x-y plane, listed anticlockwise, moved inward by d. */
function inset(line: Outline, d: number): Array<[number, number]> {
  const left = (a: readonly [number, number], b: readonly [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l] as const; };
  return line.map((p, i) => {
    const [u, v] = [left(line[(i + line.length - 1) % line.length]!, p), left(p, line[(i + 1) % line.length]!)];
    const k = d / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k];
  });
}
/** Hollow housing with this outline and a wall t thick, from z0 to z1, open at both ends. `rim` paints the ends, which show once a cover is off. */
export function hollow(line: Outline, t: number, z0: number, z1: number, paint: Paint, rim: Paint = paint): Geo {
  const inner = inset(line, t);
  const ring = line.map((_, i) => [i, (i + 1) % line.length] as const);
  const at = (p: readonly [number, number], z: number) => [p[0], p[1], z] as const;
  return join(
    faces(ring.flatMap(([a, b]) => [[at(line[a]!, z0), at(line[b]!, z0), at(line[b]!, z1), at(line[a]!, z1)] as const, [at(inner[b]!, z0), at(inner[a]!, z0), at(inner[a]!, z1), at(inner[b]!, z1)] as const]), paint),
    faces(ring.flatMap(([a, b]) => [[at(line[a]!, z1), at(line[b]!, z1), at(inner[b]!, z1), at(inner[a]!, z1)] as const, [at(line[b]!, z0), at(line[a]!, z0), at(inner[a]!, z0), at(inner[b]!, z0)] as const]), rim),
  );
}
/**
 * Snail-shaped pump casing round the z axis, seen from +z: it widens anticlockwise from r0 by `grow` and leaves at the bottom towards +x.
 * The middle of the outlet is voluteExit() below the axis.
 */
export function volute(r0: number, grow: number, out: number, t: number): Outline {
  const n = isHigh() ? 32 : 16;
  const start = 0.35; // blunt tongue between the wheel and the outlet
  const round = Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = start + ((Math.PI * 2 - start) * i) / n; const r = r0 + (grow * i) / n; return [r * Math.sin(a), -r * Math.cos(a)]; });
  return [...round, [out, -r0 - grow], [out, -r0 - 2 * t], [r0 * Math.sin(start), -r0 - 2 * t]];
}
export const voluteExit = (r0: number, grow: number, t: number): number => r0 + grow / 2 + t;
/** Pump wheel round the z axis: back plate at -z and curved blades that trail when it turns anticlockwise. Its open side faces +z. */
export function runner(r: number, w: number, blades: number, paint: Paint): Geo {
  const n = isHigh() ? 7 : 3;
  const edge = (side: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const [q, a] = [r * (0.3 + (0.7 * i) / n), (-1.1 * i) / n]; return [q * Math.cos(a) - side * r * 0.035 * Math.sin(a), q * Math.sin(a) + side * r * 0.035 * Math.cos(a)]; });
  const blade = prism([...edge(-1), ...edge(1).reverse()], w, paint);
  return join(put(cyl(r, w * 0.16, paint), 0, 0, -w * 0.66, Math.PI / 2), put(cyl(r * 0.24, w * 0.9, 'steelDark', r * 0.14), 0, 0, -w * 0.5, Math.PI / 2), ...Array.from({ length: blades }, (_, i) => put(blade.clone(), 0, 0, 0, 0, 0, (2 * Math.PI * i) / blades)));
}
