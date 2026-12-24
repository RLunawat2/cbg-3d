/**
 * Simple solid shapes standing in for the real geometry: for picking, for hiding labels behind machines, and for finding a clear camera side.
 * Pure numbers, site coordinates. `ray...` functions return the distance along the ray, or Infinity.
 */
export type Shape =
  | { readonly kind: 'box'; readonly x: number; readonly y: number; readonly z: number; readonly hx: number; readonly hy: number; readonly hz: number; readonly ry?: number }
  /** Upright cylinder; y is the base */
  | { readonly kind: 'cyl'; readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly h: number }
  /** Sphere, or the part of it above minY */
  | { readonly kind: 'ball'; readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly minY?: number }
  /** Straight piece of pipe */
  | { readonly kind: 'seg'; readonly a: readonly [number, number, number]; readonly b: readonly [number, number, number]; readonly r: number };

export interface Ray { ox: number; oy: number; oz: number; dx: number; dy: number; dz: number }

/** `slack` makes thin things easier to hit: extra metres of reach per metre of distance. */
export function rayShape(s: Shape, q: Ray, slack = 0): number {
  switch (s.kind) {
    case 'box': {
      const c = Math.cos(s.ry ?? 0);
      const n = Math.sin(s.ry ?? 0);
      const px = q.ox - s.x;
      const pz = q.oz - s.z;
      const lx = px * c - pz * n;
      const lz = px * n + pz * c;
      const ex = q.dx * c - q.dz * n;
      const ez = q.dx * n + q.dz * c;
      const grow = slack ? slack * Math.hypot(px, q.oy - s.y, pz) : 0;
      let t0 = 0;
      let t1 = Infinity;
      const slab = (o: number, d: number, h: number): boolean => {
        if (Math.abs(d) < 1e-9) return Math.abs(o) <= h;
        const a = (-h - o) / d;
        const b = (h - o) / d;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
        return t0 <= t1;
      };
      return slab(lx, ex, s.hx + grow) && slab(q.oy - s.y, q.dy, s.hy + grow) && slab(lz, ez, s.hz + grow) ? t0 : Infinity;
    }
    case 'cyl': {
      const px = q.ox - s.x;
      const pz = q.oz - s.z;
      const r = s.r + (slack ? slack * Math.hypot(px, q.oy - s.y, pz) : 0);
      const top = s.y + s.h;
      if (px * px + pz * pz <= r * r && q.oy >= s.y && q.oy <= top) return 0;
      let best = Infinity;
      const a = q.dx * q.dx + q.dz * q.dz;
      const b = px * q.dx + pz * q.dz;
      const c = px * px + pz * pz - r * r;
      const disc = b * b - a * c;
      if (a > 1e-12 && disc >= 0) {
        const t = (-b - Math.sqrt(disc)) / a;
        const y = q.oy + q.dy * t;
        if (t >= 0 && y >= s.y && y <= top) best = t;
      }
      if (Math.abs(q.dy) > 1e-9) for (const y of [s.y, top]) {
        const t = (y - q.oy) / q.dy;
        if (t >= 0 && t < best && (px + q.dx * t) ** 2 + (pz + q.dz * t) ** 2 <= r * r) best = t;
      }
      return best;
    }
    case 'ball': {
      const px = q.ox - s.x;
      const py = q.oy - s.y;
      const pz = q.oz - s.z;
      const b = px * q.dx + py * q.dy + pz * q.dz;
      const disc = b * b - (px * px + py * py + pz * pz - s.r * s.r);
      if (disc < 0) return Infinity;
      const root = Math.sqrt(disc);
      for (const t of [-b - root, -b + root]) if (t >= 0 && q.oy + q.dy * t >= (s.minY ?? -Infinity)) return t;
      return Infinity;
    }
    case 'seg': {
      // Closest approach of the ray to the segment
      const ux = s.b[0] - s.a[0], uy = s.b[1] - s.a[1], uz = s.b[2] - s.a[2];
      const wx = q.ox - s.a[0], wy = q.oy - s.a[1], wz = q.oz - s.a[2];
      const uu = ux * ux + uy * uy + uz * uz;
      const ud = ux * q.dx + uy * q.dy + uz * q.dz;
      const uw = ux * wx + uy * wy + uz * wz;
      const dw = q.dx * wx + q.dy * wy + q.dz * wz;
      const den = uu - ud * ud;
      let k = den > 1e-9 ? (uw - ud * dw) / den : 0;
      k = Math.min(1, Math.max(0, k));
      const t = k * ud - dw;
      if (t < 0) return Infinity;
      const gap = Math.hypot(wx + q.dx * t - ux * k, wy + q.dy * t - uy * k, wz + q.dz * t - uz * k);
      return gap <= s.r + slack * t ? Math.max(0, t - s.r) : Infinity;
    }
  }
}

/** Is a point inside a shape (made larger by `pad`)? Used to keep the camera out of machines. */
export function contains(s: Shape, x: number, y: number, z: number, pad = 0): boolean {
  switch (s.kind) {
    case 'box': { const [c, n] = [Math.cos(s.ry ?? 0), Math.sin(s.ry ?? 0)]; const [dx, dz] = [x - s.x, z - s.z]; return Math.abs(dx * c - dz * n) < s.hx + pad && Math.abs(y - s.y) < s.hy + pad && Math.abs(dx * n + dz * c) < s.hz + pad; }
    case 'cyl': return y > s.y - pad && y < s.y + s.h + pad && Math.hypot(x - s.x, z - s.z) < s.r + pad;
    case 'ball': return y > (s.minY ?? -Infinity) - pad && Math.hypot(x - s.x, y - s.y, z - s.z) < s.r + pad;
    case 'seg': return false;
  }
}

export interface Bounds { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number }
export const emptyBounds = (): Bounds => ({ minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity });
export function growBounds(b: Bounds, x: number, y: number, z: number): Bounds {
  b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x);
  b.minY = Math.min(b.minY, y); b.maxY = Math.max(b.maxY, y);
  b.minZ = Math.min(b.minZ, z); b.maxZ = Math.max(b.maxZ, z);
  return b;
}
export function shapeBounds(s: Shape, b: Bounds = emptyBounds()): Bounds {
  if (s.kind === 'seg') {
    for (const p of [s.a, s.b]) { growBounds(b, p[0] - s.r, p[1] - s.r, p[2] - s.r); growBounds(b, p[0] + s.r, p[1] + s.r, p[2] + s.r); }
  } else if (s.kind === 'cyl') {
    growBounds(b, s.x - s.r, s.y, s.z - s.r); growBounds(b, s.x + s.r, s.y + s.h, s.z + s.r);
  } else if (s.kind === 'ball') {
    const up = Math.max(0, (s.minY ?? -Infinity) - s.y); // a flat cap is much narrower than its ball
    const r = Math.sqrt(Math.max(0, s.r * s.r - up * up));
    growBounds(b, s.x - r, Math.max(s.minY ?? -Infinity, s.y - s.r), s.z - r); growBounds(b, s.x + r, s.y + s.r, s.z + r);
  } else {
    const c = Math.abs(Math.cos(s.ry ?? 0));
    const n = Math.abs(Math.sin(s.ry ?? 0));
    const ex = s.hx * c + s.hz * n;
    const ez = s.hx * n + s.hz * c;
    growBounds(b, s.x - ex, s.y - s.hy, s.z - ez); growBounds(b, s.x + ex, s.y + s.hy, s.z + ez);
  }
  return b;
}

/** Something the pointer can hit. */
export interface Pickable {
  readonly id: string;
  readonly kind: 'item' | 'connection';
  readonly shapes: readonly Shape[];
  /** Metres of advantage over things in front of it: small parts sit inside the rough shape of their parent */
  readonly bonus: number;
  /** Reach added for thin things */
  readonly thin: boolean;
  /** False while hidden inside a closed machine */
  exposed: boolean;
}

/** Nearest pickable under a ray. `slack` = metres per metre of distance (a few screen pixels). */
export function pick(list: readonly Pickable[], q: Ray, slack: number): Pickable | null {
  let best: Pickable | null = null;
  let bestScore = Infinity;
  for (const p of list) {
    if (!p.exposed) continue;
    let t = Infinity;
    for (const s of p.shapes) t = Math.min(t, rayShape(s, q, p.thin ? slack : 0));
    if (t - p.bonus < bestScore) { bestScore = t - p.bonus; best = p; }
  }
  return best;
}

/** True when any shape blocks the straight line between two points. */
export function blocked(shapes: readonly Shape[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, q: Ray): boolean {
  const l = Math.hypot(bx - ax, by - ay, bz - az) || 1;
  q.ox = ax; q.oy = ay; q.oz = az;
  q.dx = (bx - ax) / l; q.dy = (by - ay) / l; q.dz = (bz - az) / l;
  for (const s of shapes) if (rayShape(s, q) < l - 0.05) return true;
  return false;
}
