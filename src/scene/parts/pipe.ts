/** Pipe pieces. Loose pieces lie along +x, centred on the pipe axis. `dn` is the nominal diameter in mm, as in equipment.ts. */
import type { Port, Vec3 } from '../../data/equipment';
import { aim, around, box, cyl, isHigh, join, put, repeat, revolve, rod, tube } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';

/** Drawn outer radius, metres. Very thin lines are drawn a little thicker so they can be seen. */
export const pipeRadius = (dn: number): number => Math.max(0.022, (dn / 2000) * 1.06);
export const flangeRadius = (dn: number): number => pipeRadius(dn) * 1.55 + 0.028;
export const flangeThickness = (dn: number): number => 0.014 + dn * 0.00009;

/** Turn a piece built along +y so it lies along +x. */
export const alongX = (g: Geo): Geo => put(g, 0, 0, 0, 0, 0, -Math.PI / 2);

/** One flange disc with bolts, starting at x = 0 and reaching to +x. */
export function flange(dn: number, paint: Paint = 'steel'): Geo {
  const [r, t] = [flangeRadius(dn), flangeThickness(dn)];
  const disc = alongX(cyl(r, t, paint));
  if (!isHigh() || dn < 40) return disc;
  const n = dn >= 150 ? 8 : 4;
  const ring = (pipeRadius(dn) + r) / 2 + 0.004;
  const bolt = Math.min(0.012, r * 0.09);
  return join(disc, ...Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    return rod([-0.012, ring * Math.cos(a), ring * Math.sin(a)], [t + 0.012, ring * Math.cos(a), ring * Math.sin(a)], bolt, 'steelDark', 6);
  }));
}
/** Two flanges bolted together, centred on x = 0. */
export function flangePair(dn: number, paint: Paint = 'steel'): Geo {
  const t = flangeThickness(dn);
  return join(put(flange(dn, paint), 0.002), put(alongX(cyl(flangeRadius(dn), t, paint)), -t - 0.002));
}
/**
 * Pipe stub on a machine: a flange exactly at the port and a short pipe going `depth` metres back into the body.
 * This is what makes routes meet machines, so every pipe port needs one.
 */
export function nozzle(port: Port, dn: number, depth = 0.25, paint: Paint = 'steel'): Geo {
  const r = pipeRadius(dn);
  const t = flangeThickness(dn);
  const g = join(put(alongX(cyl(flangeRadius(dn), t, paint)), -t), alongX(revolve([[r * 0.98, -depth], [r * 0.98, -t]], paint)));
  return aim(put(g, 0, 0, 0, 0, 0, Math.PI / 2), port.dir, port.pos);
}

/** Pipe along finished points (see core/route.ts for rounded bends). */
export function pipeRun(points: readonly Vec3[], dn: number, paint: Paint): Geo {
  return tube(points, pipeRadius(dn), paint, { seg: Math.max(isHigh() ? 10 : 6, around(pipeRadius(dn)) - 2) });
}

/** Post that carries a pipe from below: base plate, post, saddle. `top` is the underside of the pipe. Stands at the origin. */
export function pipePost(top: number, dn: number, across: 'x' | 'z', paint: Paint = 'galvanised'): Geo {
  const wide = Math.max(0.16, pipeRadius(dn) * 2.4);
  const [sx, sz] = across === 'x' ? [wide, 0.1] : [0.1, wide];
  if (top < 0.9) {
    // Low lines sit on a small concrete block
    const h = Math.max(0.06, top - 0.05);
    return join(put(box(sx + 0.16, h, sz + 0.16, 'plinth'), 0, 0, 0), put(box(sx, 0.05, sz, paint), 0, h, 0));
  }
  const w = top > 3 ? 0.14 : 0.09;
  return join(
    box(0.34, 0.14, 0.34, 'plinth'),
    put(box(w, top - 0.19, w, paint), 0, 0.14, 0),
    put(box(sx, 0.05, sz, paint), 0, top - 0.05, 0),
  );
}
/** Low block that keeps a ground-level pipe or cable off the soil. */
export const sleeper = (length: number, h: number): Geo => box(length, h, 0.18, 'plinth');

/** Bolts in a circle on top of a round cover, standing at height y. */
export function boltCircle(r: number, y: number, n: number, size = 0.02): Geo {
  if (!isHigh()) return join();
  return repeat(cyl(size, size * 1.4, 'steelDark', size, 6), Array.from({ length: n }, (_, i): Vec3 => [r * Math.cos((2 * Math.PI * i) / n), y, r * Math.sin((2 * Math.PI * i) / n)]));
}
