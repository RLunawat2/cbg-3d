/** Gas looks the same in every machine: dots in two colours, one for each gas, and collars that run along the pipes. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { newSample, RoutePath, roundCorners } from '../core/route';
import { markerStep } from '../flow';
import { colourOf, follower, gauge, isHigh, join, MAT, mix, pipeRadius, place, put, revolve } from '../parts';
import type { Geo, Paint } from '../parts';
import type { Kit } from './kit';

export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
/** Pressure of the outside air, bar */
export const ATM = 1.013;
export const medium = (m: keyof typeof MEDIA): Paint => MEDIA[m].colour as Paint;
/** Methane has the green of the product and carbon dioxide the purple of the off-gas, everywhere */
export const METHANE = mix(medium('biomethane'), 'white', 0.32);
export const CARBON_DIOXIDE = mix(medium('off-gas'), 'white', 0.22);
/** Evenly spread 0..1, so that any share of the dots can be given the second colour */
export const spread = (i: number): number => (i * 0.618034 + 0.31) % 1;

/** Dial from -1 to 7 bar(g), facing +z; the part below zero, vacuum, is marked in the colour of carbon dioxide. */
export function pressureDial(r: number): Geo {
  const arc = (r0: number, r1: number, z: number, paint: Paint, sweep: number): Geo => put(revolve([[r * r1, z], [r * r0, z]], paint, { from: -1.2 - Math.PI / 2, sweep }), 0, 0, 0, Math.PI / 2);
  return join(gauge(r, 0.02).body, arc(0.68, 0.86, 0.016, 'steelDark', 2.4), arc(0.66, 0.88, 0.018, CARBON_DIOXIDE, 0.3));
}
/** Turn of its needle for a pressure in bar(a) */
export const dialAngle = (barA: number): number => 1.2 - (2.4 * clamp(barA - ATM + 1, 0, 8)) / 8;

export interface Stream { readonly points: readonly Vec3[]; readonly dn: number; readonly paint: Paint }
/**
 * Collars on the pipes of a machine, one draw call, like those on the lines outside. The returned function moves them: `flow(i)` is the share of
 * normal flow in pipe i, and a pipe without flow has no collars. `inner` draws them inside the pipe, for pipes that are cut open.
 */
export function streams(k: Kit, key: string, list: readonly Stream[], every = 0.6): (flow: (i: number) => number, dt: number, inner?: boolean) => void {
  let count = 0;
  const tracks = list.map((s) => {
    const path = new RoutePath(roundCorners(s.points, pipeRadius(s.dn) * 2.4, 5));
    const n = Math.max(1, Math.round(path.length / (isHigh() ? every : every * 1.7)));
    const t = { path, n, first: count, gap: path.length / n, r: pipeRadius(s.dn), shift: 0, size: follower(5) };
    count += n;
    return t;
  });
  const m = k.add(key, revolve([[0, -0.5], [1, -0.5], [1, -0.38], [0.66, 0.5], [0, 0.5]], 'white', { seg: isHigh() ? 9 : 6 }), { role: 'moving', count }) as THREE.InstancedMesh;
  m.visible = false; // or the version for far away would hold one collar at full size
  tracks.forEach((t, j) => { for (let i = 0; i < t.n; i++) m.setColorAt(t.first + i, colourOf(mix(list[j]!.paint, 'white', 0.68))); });
  const s = newSample();
  return (flow, dt, inner = false) => {
    m.visible = true;
    tracks.forEach((t, j) => {
      const f = flow(j);
      t.shift = (t.shift + markerStep(f, dt) / t.gap) % 1;
      const size = t.size(f > 0.004 ? 1 : 0, dt) * (inner ? t.r * 0.6 : t.r * 1.3 + 0.012);
      for (let i = 0; i < t.n; i++) {
        const at = (i + t.shift) * t.gap;
        t.path.sample(at, s);
        let w = size * Math.min(1, at / 0.12, (t.path.length - at) / 0.12);
        if (!inner && w < t.r) w = 0; // a shrinking collar would cut into its pipe
        place(m, t.first + i, s.x, s.y, s.z, w, w * 2.4, s.dx, s.dy, s.dz);
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
}

/**
 * Beads on a cut face, drawn much larger than the real ones of about 2 mm, in the x-y plane at height z of `to` (or of the part). Seen from +z, or
 * from -z with `back`. The returned function colours them by height: 0 = first paint, 1 = second.
 */
export function beadFace(k: Kit, key: string, x0: number, x1: number, y0: number, y1: number, paints: readonly [Paint, Paint], o: { to?: THREE.Object3D; z?: number; back?: boolean } = {}): (t: (y: number) => number, second?: Paint) => void {
  const size = isHigh() ? 0.031 : 0.05;
  const spots: Array<readonly [number, number]> = [];
  for (let row = 0, y = y0 + size; y < y1 - size * 0.6; row++, y += size * 1.72) for (let x = x0 + size * (row % 2 ? 2 : 1); x < x1 - size * 0.7; x += size * 2) spots.push([x, y]);
  const m = k.add(key, put(revolve([[1, 0], [0.74, 0.62], [0, 0.95]], 'white', { seg: isHigh() ? 8 : 6, crease: 2 }), 0, 0, 0, o.back ? -Math.PI / 2 : Math.PI / 2), { role: 'inside', material: MAT.shell, count: spots.length, ...(o.to ? { to: o.to } : {}) }) as THREE.InstancedMesh;
  spots.forEach(([x, y], i) => { place(m, i, x, y, o.z ?? 0, size); m.setColorAt(i, colourOf(paints[0])); });
  const colour = new THREE.Color();
  return (t, second = paints[1]) => {
    spots.forEach(([, y], i) => m.setColorAt(i, colour.copy(colourOf(paints[0])).lerp(colourOf(second), clamp(t(y)))));
    m.instanceColor!.needsUpdate = true;
  };
}
