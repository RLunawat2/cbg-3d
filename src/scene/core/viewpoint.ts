/** Where to put the camera so an item fills the view and nothing stands in front of it. Pure numbers. */
import type { Bounds, Ray, Shape } from './shapes';
import { blocked, contains } from './shapes';

export type P3 = [number, number, number];
export interface Lens { /** Vertical field of view, radians */ fov: number; aspect: number }
export interface Viewpoint { position: P3; target: P3; /** Share of test lines that are blocked, 0 = clear */ hidden: number }

export interface ViewpointOptions {
  /** Preferred compass angle of the camera seen from the item, radians: 0 = east, PI/2 = south */
  azimuth?: number;
  /** Item size on screen: 1 = just touching the window edge */
  fill?: number;
  minDistance?: number;
  /** Only this side (a cutaway opening) */
  only?: boolean;
  elevations?: readonly number[];
}

/** Smallest distance at which every corner of the box is inside the view. (ux, uy, uz) points from the target to the camera. */
export function fitDistance(b: Bounds, t: P3, u: P3, lens: Lens, fill: number): number {
  const tanV = Math.tan(lens.fov / 2) * fill;
  const tanH = tanV * lens.aspect;
  const flat = Math.hypot(u[0], u[2]) || 1e-6;
  const right: P3 = [u[2] / flat, 0, -u[0] / flat];
  const up: P3 = [u[1] * right[2] - u[2] * right[1], u[2] * right[0] - u[0] * right[2], u[0] * right[1] - u[1] * right[0]];
  let d = 0;
  for (let i = 0; i < 8; i++) {
    const x = (i & 1 ? b.maxX : b.minX) - t[0];
    const y = (i & 2 ? b.maxY : b.minY) - t[1];
    const z = (i & 4 ? b.maxZ : b.minZ) - t[2];
    const toward = x * u[0] + y * u[1] + z * u[2];
    const h = Math.abs(x * right[0] + y * right[1] + z * right[2]);
    const v = Math.abs(x * up[0] + y * up[1] + z * up[2]);
    d = Math.max(d, h / tanH + toward, v / tanV + toward);
  }
  return d;
}

const RAY: Ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };

export function findViewpoint(box: Bounds, blockers: readonly Shape[], lens: Lens, o: ViewpointOptions = {}): Viewpoint {
  const target: P3 = [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2, (box.minZ + box.maxZ) / 2];
  const az0 = o.azimuth ?? Math.PI / 4;
  const size = Math.hypot(box.maxX - box.minX, box.maxY - box.minY, box.maxZ - box.minZ);
  const elevations = o.elevations ?? (size < 2 ? [0.3, 0.5, 0.75, 1.05] : [0.42, 0.62, 0.85, 1.1]);
  // Points on the item that should be visible, pulled in a little from the edges
  const pts: P3[] = [target];
  for (const [fx, fy, fz] of [[0, 1, 0], [1, 0.4, 0], [-1, 0.4, 0], [0, 0.4, 1], [0, 0.4, -1], [0.7, -0.5, 0.7], [-0.7, -0.5, -0.7]] as const)
    pts.push([target[0] + (fx * 0.85 * (box.maxX - box.minX)) / 2, target[1] + (fy * 0.9 * (box.maxY - box.minY)) / 2, target[2] + (fz * 0.85 * (box.maxZ - box.minZ)) / 2]);
  let best: Viewpoint = { position: [...target], target, hidden: 1 };
  let bestCost = Infinity;
  const turns = o.only ? [0, 1, -1, 2, -2] : [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8];
  elevations.forEach((el, e) => {
    for (const k of turns) {
      const az = az0 + (k * Math.PI) / 8;
      const u: P3 = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
      const dist = Math.max(o.minDistance ?? 2.2, fitDistance(box, target, u, lens, o.fill ?? 0.62));
      const pos: P3 = [target[0] + u[0] * dist, target[1] + u[1] * dist, target[2] + u[2] * dist];
      if (pos[1] < 0.7 || blockers.some((s) => contains(s, pos[0], pos[1], pos[2], 0.6))) continue;
      let hidden = 0;
      for (const p of pts) if (blocked(blockers, p[0], p[1], p[2], pos[0], pos[1], pos[2], RAY)) hidden++;
      const cost = (hidden / pts.length) * 12 + e * 0.55 + (o.only ? k * k * 0.4 : Math.abs(k) * 0.16); // turned far away, an opening shows little
      if (cost < bestCost) { bestCost = cost; best = { position: pos, target, hidden: hidden / pts.length }; }
    }
  });
  return best;
}
