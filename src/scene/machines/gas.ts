/** Gas looks the same in every machine: dots in two colours, one for each gas, and collars that run along the pipes. */
import type * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { newSample, RoutePath, roundCorners } from '../core/route';
import { markerStep } from '../flow';
import { colourOf, follower, mix, pipeRadius, place, revolve } from '../parts';
import type { Paint } from '../parts';
import type { Kit } from './kit';

export const medium = (m: keyof typeof MEDIA): Paint => MEDIA[m].colour as Paint;
/** Methane has the green of the product and carbon dioxide the purple of the off-gas, everywhere */
export const METHANE = mix(medium('biomethane'), 'white', 0.32);
export const CARBON_DIOXIDE = mix(medium('off-gas'), 'white', 0.22);
/** Evenly spread 0..1, so that any share of the dots can be given the second colour */
export const spread = (i: number): number => (i * 0.618034 + 0.31) % 1;

export interface Stream { readonly points: readonly Vec3[]; readonly dn: number; readonly paint: Paint }
/**
 * Collars on the pipes of a machine, one draw call, like those on the lines outside. The returned function moves them: `flow(i)` is the share of
 * normal flow in pipe i, and a pipe without flow has no collars. `inner` draws them inside the pipe, for pipes that are cut open.
 */
export function streams(k: Kit, key: string, list: readonly Stream[], every = 0.45): (flow: (i: number) => number, dt: number, inner?: boolean) => void {
  let count = 0;
  const tracks = list.map((s) => {
    const path = new RoutePath(roundCorners(s.points, pipeRadius(s.dn) * 2.4, 5));
    const n = Math.max(1, Math.round(path.length / every));
    const t = { path, n, first: count, gap: path.length / n, r: pipeRadius(s.dn), shift: 0, size: follower(5) };
    count += n;
    return t;
  });
  const m = k.add(key, revolve([[0, -0.5], [1, -0.5], [1, -0.38], [0.66, 0.5], [0, 0.5]], 'white', { seg: 10 }), { role: 'moving', count }) as THREE.InstancedMesh;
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
