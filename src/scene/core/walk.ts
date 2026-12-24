/** Walking: ground movement with simple collision against equipment footprints. Pure numbers. */
export const EYE_HEIGHT = 1.7;
export const BODY_RADIUS = 0.35;
export const WALK_SPEED = 3.2; // m/s
export const RUN_SPEED = 8;

export type Footprint =
  | { readonly kind: 'round'; readonly x: number; readonly z: number; readonly r: number }
  | { readonly kind: 'rect'; readonly x: number; readonly z: number; readonly hx: number; readonly hz: number };
export interface Area { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Spot { x: number; z: number }

/** Push a point out of every footprint and keep it inside the area. Returns the same object. */
export function pushOut(p: Spot, solids: readonly Footprint[], area: Area, body = BODY_RADIUS): Spot {
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const s of solids) {
      const dx = p.x - s.x;
      const dz = p.z - s.z;
      if (s.kind === 'round') {
        const gap = Math.hypot(dx, dz);
        const need = s.r + body;
        if (gap >= need) continue;
        const k = gap > 1e-6 ? need / gap : 0;
        p.x = k ? s.x + dx * k : s.x + need;
        p.z = k ? s.z + dz * k : s.z;
      } else {
        const ox = s.hx + body - Math.abs(dx);
        const oz = s.hz + body - Math.abs(dz);
        if (ox <= 0 || oz <= 0) continue;
        if (ox < oz) p.x += dx < 0 ? -ox : ox; else p.z += dz < 0 ? -oz : oz;
      }
      moved = true;
    }
    if (!moved) break;
  }
  p.x = Math.min(area.maxX - body, Math.max(area.minX + body, p.x));
  p.z = Math.min(area.maxZ - body, Math.max(area.minZ + body, p.z));
  return p;
}

export const isFree = (x: number, z: number, solids: readonly Footprint[], body = BODY_RADIUS): boolean =>
  solids.every((s) => (s.kind === 'round' ? Math.hypot(x - s.x, z - s.z) >= s.r + body - 1e-6 : Math.abs(x - s.x) >= s.hx + body - 1e-6 || Math.abs(z - s.z) >= s.hz + body - 1e-6));

/** One step: long steps are split so nobody walks through a thin wall. */
export function walkStep(p: Spot, dx: number, dz: number, solids: readonly Footprint[], area: Area): Spot {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25));
  for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; pushOut(p, solids, area); }
  return p;
}
