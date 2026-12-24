/** Small drops that travel along a path inside an open machine: gas, falling water, smoke. Pace and direction are those of the pipe markers. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { RoutePath, newSample, roundCorners } from '../core/route';
import { markerStep } from '../flow';
import { chance, colourOf, drop, follower, isHigh, place } from '../parts';
import type { Paint } from '../parts';
import type { Kit } from './kit';
import type { FrameContext } from './types';

export interface StreamOptions {
  count: number;
  /** Radius of a drop, metres */
  size: number;
  from: Paint;
  /** Colour at the end of the path, when the machine changes what passes through */
  to?: Paint;
  /** Where along the path the colour changes, 0..1 */
  change?: readonly [number, number];
  /** How far drops stray from the path, metres each way */
  spread?: number | Vec3;
  /** Come together at both ends, as in a nozzle */
  pinch?: boolean;
  /** Length of a drop compared with its width */
  long?: number;
  /** Share of the marker speed */
  speed?: number;
  bend?: number;
}
/** Returns a function to call every frame with the flow (0..1.5). Without flow the drops fade away. */
export function stream(k: Kit, key: string, points: readonly Vec3[], o: StreamOptions): (fraction: number, f: FrameContext) => void {
  const path = new RoutePath(roundCorners(points, o.bend ?? 0.15, 5));
  const n = isHigh() ? o.count : Math.ceil(o.count / 2);
  const m = k.add(key, drop('white'), { role: 'inside', count: n }) as THREE.InstancedMesh;
  const [sx, sy, sz] = typeof o.spread === 'number' ? [o.spread, o.spread, o.spread] : (o.spread ?? [0, 0, 0]);
  const [from, to, now] = [colourOf(o.from), colourOf(o.to ?? o.from), new THREE.Color()];
  const [c0, c1] = o.change ?? [0, 1];
  for (let i = 0; i < n; i++) m.setColorAt(i, from);
  const s = newSample();
  const seen = follower(2);
  let gone = 0;
  return (fraction, f) => {
    if (!f.inside) return;
    const show = seen(Math.min(1, fraction * 5), f.dt);
    m.visible = show > 0.02;
    gone = (gone + (markerStep(fraction, f.dt) * (o.speed ?? 0.4)) / path.length) % 1;
    for (let i = 0; i < n; i++) {
      const u = (i / n + gone) % 1;
      path.sample(u * path.length, s);
      const wide = o.pinch === false ? 1 : Math.min(1, u * 5, (1 - u) * 5);
      const w = o.size * show * Math.min(1, u * 12, (1 - u) * 12) * (0.75 + 0.5 * chance(i, 4));
      const spin = i * 2.39996;
      const r = Math.sqrt(chance(i, 1)) * wide;
      place(m, i, s.x + r * Math.cos(spin) * sx, s.y + (2 * chance(i, 2) - 1) * wide * sy, s.z + r * Math.sin(spin) * sz, w, w * (o.long ?? 1.5), s.dx, s.dy, s.dz);
      if (o.to) m.setColorAt(i, now.copy(from).lerp(to, Math.min(1, Math.max(0, (u - c0) / (c1 - c0)))));
    }
    m.instanceMatrix.needsUpdate = true;
    if (o.to) m.instanceColor!.needsUpdate = true;
  };
}
