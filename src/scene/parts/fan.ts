/** Blowers and fans. */
import * as THREE from 'three';
import { adopt, bar, box, cyl, hoop, isHigh, join, put, revolve } from './geo';
import type { Geo } from './geo';
import type { Paint } from './palette';
import { alongX } from './pipe';
import { motor } from './motor';
import { skid } from './steelwork';

export interface FanParts { base: Geo; casing: Geo; motor: Geo; impeller: Geo; impellerAt: readonly [number, number, number] }

/** Centrifugal blower: round housing with the outlet going up and out along +x, motor behind it (-z). R = housing radius. */
export function blower(l: number, d: number, axis: number, R: number, paint: Paint = 'machine'): FanParts {
  const w = d * 0.34;
  const m = motor(R * 0.42, d * 0.42, axis - 0.1);
  return {
    base: skid(l * 0.94, d * 0.94, 0.1),
    casing: join(
      put(revolve([[0, -w / 2], [R * 0.86, -w / 2], [R, -w * 0.3], [R, w * 0.3], [R * 0.86, w / 2], [0, w / 2]], paint, { crease: 0.9 }), 0, axis, d * 0.16, Math.PI / 2),
      put(revolve([[R * 0.5, 0], [R * 0.42, 0.05], [0, 0.05]], 'steelDark'), 0, axis, d * 0.16 + w / 2, Math.PI / 2),
      put(box(R * 0.35, axis - R * 0.7, w * 0.8, paint), -R * 0.55, 0.1, d * 0.16), put(box(R * 0.35, axis - R * 0.7, w * 0.8, paint), R * 0.55, 0.1, d * 0.16),
    ),
    motor: put(m.body, 0, axis, -d * 0.02, 0, -Math.PI / 2, 0),
    impeller: impeller(R * 0.72, w * 0.6),
    impellerAt: [0, axis, d * 0.16],
  };
}
/** Wheel with curved blades turning about z, centred on the origin. */
export function impeller(r: number, w: number, blades = 8): Geo {
  const all = Array.from({ length: blades }, (_, i) => put(bar([r * 0.3, 0, 0], [r * 0.95, r * 0.18, 0], w * 0.9, 0.02, 'steel'), 0, 0, 0, 0, 0, (2 * Math.PI * i) / blades));
  return join(put(cyl(r, 0.02, 'steelDark'), 0, 0, -w / 2, Math.PI / 2), put(cyl(r * 0.25, w, 'steelDark'), 0, 0, -w / 2, Math.PI / 2), ...all);
}
/** Large slow propeller turning about x, pushing towards +x, centred on the origin: broad twisted blades, as used in slurry. */
export function propeller(r: number, blades: number, paint: Paint): Geo {
  const n = isHigh() ? 7 : 3;
  const hub = r * 0.17;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const at = hub * 0.8 + (r - hub * 0.8) * t;
    const chord = r * (0.2 + 0.62 * t - 0.6 * t * t * t); // widest at two thirds, narrow at root and tip
    const pitch = 0.95 - 0.55 * t; // steep at the root, flat at the tip
    const thick = r * (0.03 - 0.02 * t);
    const back = r * 0.22 * t * t; // swept tip sheds fibre
    for (const [u, v] of [[0.5, 0], [0, 1], [-0.5, 0], [0, -1]] as const) {
      const [c, h] = [u * chord - back, v * thick];
      pos.push(c * Math.sin(pitch) + h * Math.cos(pitch), at, c * Math.cos(pitch) - h * Math.sin(pitch));
    }
    if (i) for (let k = 0; k < 4; k++) { const [a, b, m] = [4 * (i - 1) + k, 4 * (i - 1) + ((k + 1) % 4), 4]; idx.push(a, a + m, b, b, a + m, b + m); }
  }
  idx.push(4 * n, 4 * n + 2, 4 * n + 1, 4 * n, 4 * n + 3, 4 * n + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const blade = adopt(g, paint);
  return join(
    put(cyl(hub, r * 0.26, 'steelDark'), -r * 0.13, 0, 0, 0, 0, -Math.PI / 2), put(revolve([[hub, 0], [hub * 0.7, r * 0.09], [0, r * 0.13]], 'steelDark', { crease: 1.2 }), r * 0.13, 0, 0, 0, 0, -Math.PI / 2),
    ...Array.from({ length: blades }, (_, i) => put(blade.clone(), 0, 0, 0, (2 * Math.PI * i) / blades)),
  );
}
/** Open axial fan facing up, centred on the origin: `ring` is fixed, `blades` turn about y. */
export function axialFan(r: number, paint: Paint = 'steelDark'): { ring: Geo; blades: Geo } {
  const n = 5;
  return {
    ring: join(revolve([[r * 1.04, -0.08], [r * 1.12, -0.08], [r * 1.12, 0.06], [r * 1.04, 0.06], [r * 1.04, -0.08]], paint), isHigh() && put(hoop(r * 0.65, 0.008, paint), 0, 0.05), isHigh() && put(hoop(r * 0.33, 0.008, paint), 0, 0.05), bar([-r, 0.055, 0], [r, 0.055, 0], 0.02, 0.012, paint), bar([0, 0.055, -r], [0, 0.055, r], 0.02, 0.012, paint)),
    blades: join(put(cyl(r * 0.2, 0.09, 'machineDark'), 0, -0.06), ...Array.from({ length: n }, (_, i) => put(bar([r * 0.15, 0, 0], [r * 0.95, 0, 0], r * 0.34, 0.012, 'galvanised').rotateX(0.35), 0, -0.02, 0, 0, (2 * Math.PI * i) / n, 0))),
  };
}
/** Louvred panel facing +z, standing on y = 0. */
export function louvre(w: number, h: number, paint: Paint = 'claddingDark'): Geo {
  const n = isHigh() ? Math.max(3, Math.floor(h / 0.09)) : 3;
  return join(box(w, h, 0.02, 'steelDark'), ...Array.from({ length: n }, (_, i) => put(box(w, 0.015, 0.06, paint), 0, ((i + 0.5) * h) / n, 0.02, 0.6)));
}
export const disc = (r: number, t: number, paint: Paint): Geo => alongX(cyl(r, t, paint));
