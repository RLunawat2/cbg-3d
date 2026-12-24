/** Many small moving copies of one shape in one draw call: bubbles, floating fibre, pulses in a pipe. Make the mesh with kit.add(..., { count }). */
import type * as THREE from 'three';
import { isHigh, revolve } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';

/** Small shape that still looks round, for the pieces of a swarm; radius 1. */
export const drop = (paint: Paint): Geo => revolve([[0, -1], [0.75, -0.66], [1, 0], [0.75, 0.66], [0, 1]], paint, { seg: isHigh() ? 9 : 6, crease: 3 });

/** Repeatable number 0..1 for piece i; use another `salt` for each property. */
export const chance = (i: number, salt = 0): number => { const s = Math.sin(i * 12.9898 + salt * 78.233 + 1) * 43758.5453; return s - Math.floor(s); };

/** Set piece i: middle at (x, y, z), half-width w, half-length l along the direction (dx, dy, dz). w = 0 hides it. */
export function place(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, w: number, l = w, dx = 0, dy = 1, dz = 0): void {
  const e = m.instanceMatrix.array;
  const k = i * 16;
  const flat = Math.hypot(dx, dz);
  const [ax, az] = flat > 1e-6 ? [-dz / flat, dx / flat] : [1, 0]; // level side direction
  e[k] = ax * w; e[k + 1] = 0; e[k + 2] = az * w; e[k + 3] = 0;
  e[k + 4] = dx * l; e[k + 5] = dy * l; e[k + 6] = dz * l; e[k + 7] = 0;
  e[k + 8] = -az * dy * w; e[k + 9] = (az * dx - ax * dz) * w; e[k + 10] = ax * dy * w; e[k + 11] = 0;
  e[k + 12] = x; e[k + 13] = y; e[k + 14] = z; e[k + 15] = 1;
}
/** Set piece i lying flat, turned by `yaw`: s wide, h high. */
export function lay(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number, h: number, yaw: number): void {
  const [c, n] = [Math.cos(yaw) * s, Math.sin(yaw) * s];
  m.instanceMatrix.array.set([c, 0, -n, 0, 0, h, 0, 0, n, 0, c, 0, x, y, z, 1], i * 16);
}
/** Follows a value smoothly. The first call jumps straight to it. */
export function follower(rate = 1.5): (to: number, dt: number) => number {
  let now = NaN;
  return (to, dt) => (now = Number.isNaN(now) ? to : now + (to - now) * Math.min(1, dt * rate));
}
