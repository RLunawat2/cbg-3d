/**
 * Shape helpers. Every function returns a painted BufferGeometry with exactly position, normal, colour and an index,
 * so any two can be joined. Metres, y up.
 *
 * Where things sit: box, casing, cyl, revolve and dome stand ON y = 0 and are centred in x and z. ball is centred on the origin.
 * Use put() to move and turn, join() to merge. Both reuse their input: treat a geometry as used up once it is joined.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../../data/equipment';
import { colourOf } from './palette';
import type { Paint } from './palette';

export type Geo = THREE.BufferGeometry;
export type Detail = 'high' | 'low';

let level: Detail = 'high';
/** Current detail level. Parts read it by themselves; machine builders rarely need it. */
export const isHigh = (): boolean => level === 'high';
export function withDetail<T>(d: Detail, build: () => T): T {
  const before = level;
  level = d;
  try { return build(); } finally { level = before; }
}
/** Number of sides for a circle of radius r at the current detail level. */
export function around(r: number): number {
  const n = isHigh() ? 8 + 15 * Math.sqrt(r) : 5 + 7 * Math.sqrt(r);
  return Math.min(isHigh() ? 80 : 40, Math.max(6, 2 * Math.round(n / 2)));
}

function build(pos: number[], nor: number[], idx: number[], paint: Paint): Geo {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return tint(g, paint);
}

/** Paint a whole geometry one colour. */
export function tint(g: Geo, paint: Paint): Geo {
  const c = colourOf(paint);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[3 * i] = c.r; a[3 * i + 1] = c.g; a[3 * i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** Make a three.js geometry usable here. */
export function adopt(g: Geo, paint: Paint): Geo {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
  g.clearGroups();
  return tint(g, paint);
}

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1);
/** Turn (radians, x then y then z axis order 'XYZ') and then move. */
export function put(g: Geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Geo {
  return g.applyMatrix4(M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE));
}
/** Turn a geometry that points along +y so it points along `dir`, then move it to `at`. */
export function aim(g: Geo, dir: Vec3, at: Vec3 = [0, 0, 0]): Geo {
  Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return g.applyMatrix4(M.compose(new THREE.Vector3(...at), Q, ONE));
}
/** Point at an angle about the y axis (radians, 0 = +x, PI/2 = +z), r metres out and y up. */
export const polar = (a: number, r: number, y: number): Vec3 => [r * Math.cos(a), y, r * Math.sin(a)];
/** Recolour between two paints: t(x, y, z) runs from 0 to 1. */
export function shade(g: Geo, from: Paint, to: Paint, t: (x: number, y: number, z: number) => number): Geo {
  const [p, c, m] = [g.getAttribute('position'), g.getAttribute('color'), new THREE.Color()];
  for (let i = 0; i < p.count; i++) { m.copy(colourOf(from)).lerp(colourOf(to), t(p.getX(i), p.getY(i), p.getZ(i))); c.setXYZ(i, m.r, m.g, m.b); }
  return g;
}
/** Bend a flat piece facing +z round an upright cylinder of radius R, its middle at angle a. */
export function wrap(g: Geo, R: number, a: number): Geo {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...polar(a - p.getX(i) / R, R + p.getZ(i), p.getY(i)));
  g.computeVertexNormals();
  return g;
}
/** Merge into one geometry. Empty and missing entries are skipped. */
export function join(...list: ReadonlyArray<Geo | null | undefined | false>): Geo {
  const all = list.filter((g): g is Geo => !!g && g.getAttribute('position').count > 0);
  if (!all.length) return build([], [], [], 'steel');
  if (all.length === 1) return all[0]!;
  const out = mergeGeometries(all);
  if (!out) throw new Error('Geometries could not be joined');
  for (const g of all) g.dispose();
  return out;
}
/** Copies of one geometry at many places. */
export function repeat(g: Geo, places: ReadonlyArray<Vec3 | readonly [number, number, number, number]>): Geo {
  const out = places.map((p) => put(g.clone(), p[0], p[1], p[2], 0, p[3] ?? 0));
  g.dispose();
  return join(...out);
}

export function box(w: number, h: number, d: number, paint: Paint): Geo {
  return adopt(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), paint);
}
/** Box with softened edges, for machine housings. */
export function casing(w: number, h: number, d: number, paint: Paint, r = 0.05): Geo {
  if (!isHigh()) return box(w, h, d, paint);
  return adopt(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(0, h / 2, 0), paint);
}

export interface RevolveOptions {
  seg?: number;
  /** Start angle and sweep, radians. 0 = +x, PI/2 = +z */
  from?: number; sweep?: number;
  /** Corners sharper than this stay sharp, radians */
  crease?: number;
}
/**
 * Spin a profile of [radius, height] points about the y axis. List the outside from bottom to top; it faces outward.
 * Sharp corners stay sharp, gentle ones are smoothed. This makes tanks, flanges, cones, domes, drums and wheels.
 */
export function revolve(profile: ReadonlyArray<readonly [number, number]>, paint: Paint, o: RevolveOptions = {}): Geo {
  const seg = o.seg ?? around(Math.max(...profile.map((p) => p[0])));
  const from = o.from ?? 0;
  const sweep = o.sweep ?? Math.PI * 2;
  const crease = Math.cos(o.crease ?? 0.7);
  const pts = profile.filter((p, i) => i === 0 || Math.hypot(p[0] - profile[i - 1]![0], p[1] - profile[i - 1]![1]) > 1e-6);
  const flat = pts.slice(1).map((p, i) => {
    const [dr, dy] = [p[0] - pts[i]![0], p[1] - pts[i]![1]];
    const l = Math.hypot(dr, dy);
    return [dy / l, -dr / l] as const;
  });
  const blend = (i: number, j: number): readonly [number, number] => {
    const a = flat[i]!;
    const b = flat[j];
    if (!b || a[0] * b[0] + a[1] * b[1] < crease) return a;
    const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < flat.length; i++) {
    const [ends, normals] = [[pts[i]!, pts[i + 1]!], [blend(i, i - 1), blend(i, i + 1)]];
    const base = pos.length / 3;
    for (let s = 0; s <= seg; s++) {
      const a = from + (sweep * s) / seg;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      for (const k of [0, 1] as const) {
        pos.push(ends[k]![0] * c, ends[k]![1], ends[k]![0] * n);
        nor.push(normals[k]![0] * c, normals[k]![1], normals[k]![0] * n);
      }
    }
    for (let s = 0; s < seg; s++) {
      const a = base + 2 * s;
      if (ends[0]![0] > 1e-6) idx.push(a, a + 1, a + 2);
      if (ends[1]![0] > 1e-6) idx.push(a + 2, a + 1, a + 3);
    }
  }
  return build(pos, nor, idx, paint);
}

/** Upright cylinder or cone with closed ends. */
export function cyl(r: number, h: number, paint: Paint, rTop = r, seg?: number): Geo {
  return revolve([[0, 0], [r, 0], [rTop, h], [0, h]], paint, seg ? { seg } : {});
}
/** Open upright tube wall with thickness, for tanks that are cut open. */
export function wallRing(r: number, h: number, thick: number, paint: Paint, o: RevolveOptions = {}): Geo {
  return revolve([[r - thick, 0], [r, 0], [r, h], [r - thick, h], [r - thick, 0]], paint, o);
}
/** Part of a sphere: base radius r, height `rise`. Rise = r gives a half ball. */
export function dome(r: number, rise: number, paint: Paint, o: RevolveOptions & { steps?: number } = {}): Geo {
  return revolve(domeProfile(r, rise, 0, o.steps), paint, { crease: 1.2, ...o });
}
export function domeProfile(r: number, rise: number, y = 0, steps = isHigh() ? 10 : 5): Array<[number, number]> {
  const R = (r * r + rise * rise) / (2 * rise);
  const a0 = rise > r ? Math.PI - Math.asin(Math.min(1, r / R)) : Math.asin(Math.min(1, r / R));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 * (1 - i / steps);
    return [R * Math.sin(a), y + R * Math.cos(a) - (R - rise)];
  });
}
export function ball(r: number, paint: Paint, seg = around(r)): Geo {
  const n = Math.max(4, Math.round(seg / 2));
  return revolve(Array.from({ length: n + 1 }, (_, i) => [r * Math.sin((Math.PI * i) / n), -r * Math.cos((Math.PI * i) / n)] as const), paint, { crease: 1.6, seg });
}
/** Ring of round bar lying flat: R to the bar centre, r = bar radius. */
export function hoop(R: number, r: number, paint: Paint, o: RevolveOptions = {}): Geo {
  const n = isHigh() ? 8 : 5;
  return revolve(Array.from({ length: n + 1 }, (_, i) => [R + r * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), r + r * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)] as const), paint, { crease: 1.6, seg: around(R), ...o });
}

/** Round tube along a list of points (use many points for bends). Ends are closed unless told otherwise. */
export function tube(points: readonly Vec3[], r: number, paint: Paint, o: { seg?: number; open?: boolean } = {}): Geo {
  const seg = o.seg ?? around(r);
  const p = points.map((q) => new THREE.Vector3(...q)).filter((q, i, all) => i === 0 || q.distanceTo(all[i - 1]!) > 1e-5);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const dirs = p.slice(1).map((q, i) => q.clone().sub(p[i]!).normalize());
  const side = Math.abs(dirs[0]!.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  side.addScaledVector(dirs[0]!, -side.dot(dirs[0]!)).normalize();
  const other = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const tan = new THREE.Vector3();
  let last = dirs[0]!;
  p.forEach((q, i) => {
    tan.copy(dirs[Math.max(0, i - 1)]!).add(dirs[Math.min(dirs.length - 1, i)]!).normalize();
    side.applyQuaternion(turn.setFromUnitVectors(last, tan)).normalize();
    last = tan.clone();
    other.crossVectors(tan, side);
    for (let s = 0; s <= seg; s++) {
      const a = (2 * Math.PI * s) / seg;
      const [c, n] = [Math.cos(a), Math.sin(a)];
      const [nx, ny, nz] = [side.x * c + other.x * n, side.y * c + other.y * n, side.z * c + other.z * n];
      pos.push(q.x + nx * r, q.y + ny * r, q.z + nz * r);
      nor.push(nx, ny, nz);
    }
    if (i) for (let s = 0; s < seg; s++) {
      const b = i * (seg + 1) + s;
      const a = b - seg - 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  });
  if (!o.open) for (const [i, d] of [[0, dirs[0]!.clone().negate()], [p.length - 1, dirs[dirs.length - 1]!]] as const) {
    const start = pos.length / 3;
    for (let s = 0; s < seg; s++) {
      const k = 3 * (i * (seg + 1) + s);
      pos.push(pos[k]!, pos[k + 1]!, pos[k + 2]!);
      nor.push(d.x, d.y, d.z);
    }
    for (let s = 1; s < seg - 1; s++) i ? idx.push(start, start + s, start + s + 1) : idx.push(start, start + s + 1, start + s);
  }
  return build(pos, nor, idx, paint);
}
/** Straight round bar between two points. */
export const rod = (a: Vec3, b: Vec3, r: number, paint: Paint, seg?: number): Geo => tube([a, b], r, paint, seg ? { seg } : {});
/** Straight rectangular bar between two points, `w` wide and `h` high (h is upward for a level bar). */
export function bar(a: Vec3, b: Vec3, w: number, h: number, paint: Paint): Geo {
  const [va, vb] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const l = va.distanceTo(vb);
  const g = adopt(new THREE.BoxGeometry(w, h, l), paint);
  const m = new THREE.Matrix4();
  const up = Math.abs(vb.y - va.y) > l * 0.99 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  m.lookAt(vb, va, up);
  return g.applyMatrix4(m.setPosition(va.add(vb).multiplyScalar(0.5)));
}
/** Flat shape in the x-y plane pushed out along z, centred on z = 0. Points run anticlockwise seen from +z. */
export function prism(points: ReadonlyArray<readonly [number, number]>, depth: number, paint: Paint): Geo {
  const s = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])));
  return adopt(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), paint);
}
/** Flat outline of [x, y] points, facing +z: the cut face of something sliced open. */
export const sheet = (points: ReadonlyArray<readonly [number, number]>, paint: Paint): Geo =>
  adopt(new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])))), paint);
/** Round flat surface made of many small faces, so that ripple() or bumps can shape it. */
export function pond(R: number, paint: Paint, fine = 1): Geo {
  const n = Math.round((isHigh() ? 9 : 5) * fine);
  return revolve(Array.from({ length: n + 1 }, (_, i) => [R * (1 - i / n), 0] as const), paint, { seg: Math.round((isHigh() ? 44 : 24) * fine), crease: 2 });
}
/** Give a pond slow, low waves. h = height from trough to crest, metres. */
export function ripple(g: Geo, time: number, h: number): void {
  const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const [a, b] = [x * 0.9 + z * 0.35 + time * 0.7, z * 1.1 - x * 0.5 - time * 0.55];
    p.setY(i, (h / 4) * (Math.sin(a) + Math.sin(b)));
    n.setXYZ(i, (h / 4) * (0.5 * Math.cos(b) - 0.9 * Math.cos(a)), 1, (h / -4) * (0.35 * Math.cos(a) + 1.1 * Math.cos(b)));
  }
  p.needsUpdate = n.needsUpdate = true;
}
/** Lumpy heap of loose material on a w x d floor. `bumps` seeds the shape, so the same number always looks the same. */
export function heap(w: number, d: number, h: number, paint: Paint, bumps = 1): Geo {
  const n = isHigh() ? 12 : 6;
  const g = new THREE.PlaneGeometry(w, d, n, n).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [(2 * p.getX(i)) / w, (2 * p.getZ(i)) / d];
    const edge = Math.max(0, 1 - Math.max(Math.abs(u), Math.abs(v)) ** 3.2);
    const lump = 0.86 + 0.14 * Math.sin(u * 5.1 + bumps * 1.7) * Math.cos(v * 4.3 + bumps * 2.3);
    p.setY(i, h * edge * lump * (0.8 + 0.2 * (1 - u * u)));
  }
  g.computeVertexNormals();
  return adopt(g, paint);
}
/** Flat four-cornered faces, each listed anticlockwise seen from outside. `both` adds the back side too. */
export function faces(quads: ReadonlyArray<readonly [Vec3, Vec3, Vec3, Vec3]>, paint: Paint, both = false): Geo {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const n = new THREE.Vector3();
  const [u, v] = [new THREE.Vector3(), new THREE.Vector3()];
  const one = (q: readonly Vec3[]) => {
    n.crossVectors(u.set(...q[2]!).sub(v.set(...q[0]!)), new THREE.Vector3(...q[3]!).sub(v.set(...q[1]!))).normalize();
    const b = pos.length / 3;
    for (const p of q) { pos.push(...p); nor.push(n.x, n.y, n.z); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (const q of quads) { one(q); if (both) one([...q].reverse()); }
  return build(pos, nor, idx, paint);
}
/** Four-sided funnel, open at both ends, standing on y = 0: bottom w0 x d0, top w1 x d1. */
export function funnel(w0: number, d0: number, w1: number, d1: number, h: number, paint: Paint): Geo {
  const c = (w: number, d: number, y: number): Vec3[] => [[w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2], [-w / 2, y, d / 2]];
  const [b, t] = [c(w0, d0, 0), c(w1, d1, h)];
  return faces([0, 1, 2, 3].map((i) => [b[i]!, b[(i + 1) % 4]!, t[(i + 1) % 4]!, t[i]!] as const), paint, true);
}
/** Spiral ribbon of a screw conveyor or auger along +x, from x = 0 to l. */
export function auger(l: number, r: number, turns: number, paint: Paint): Geo {
  const n = Math.max(8, Math.round(turns * (isHigh() ? 18 : 9)));
  const at = (i: number, k: number): Vec3 => { const a = (2 * Math.PI * turns * i) / n; return [(l * i) / n, k * Math.cos(a), k * Math.sin(a)]; };
  return join(faces(Array.from({ length: n }, (_, i) => [at(i, r * 0.2), at(i, r), at(i + 1, r), at(i + 1, r * 0.2)] as const), paint, true), rod([0, 0, 0], [l, 0, 0], r * 0.24, paint));
}
