/** Ground, roads, slabs, fence, gate, trees, sky and light. None of it can be picked. */
import * as THREE from 'three';
import { EQUIPMENT, SITE } from '../data/equipment';
import { pipeSupports } from './pipes';
import { MAT, bar, box, colourOf, cyl, faces, isHigh, join, mix, put, repeat, revolve, rod, withDetail } from './parts';
import type { Detail, Geo, Paint } from './parts';
import { mayGiveWay } from './see';

export const SKY = { horizon: '#c9d1cf', zenith: '#9fb6c4' } as const;
/** Trees inside the fence: also avoided when looking for a clear camera side */
export const INNER_TREES: ReadonlyArray<[number, number]> = [[-66, -30], [-58, -36], [-70, -20], [-60, -13], [-72, -38], [-43, 43]];
/** Small repeatable random numbers, so the site always looks the same. */
function random(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
const flat = (w: number, d: number, y: number, x: number, z: number, paint: Paint): Geo => faces([[[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]]], paint);

/** Round ground out to the horizon: fine in the middle, coarse far away, with farmland patches round the site. */
function lawn(): Geo {
  const rings = isHigh() ? [0, 40, 80, 120, 160, 200, 250, 310, 390, 500, 640, 795] : [0, 80, 160, 250, 400, 795];
  const g = revolve([...rings].reverse().map((r) => [r, 0] as const), 'lawn', { seg: isHigh() ? 64 : 32 });
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  const [a, b] = [colourOf('lawn'), colourOf('lawnDark')];
  const mixed = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    mixed.copy(a).lerp(b, 0.5 + 0.25 * Math.sin(x * 0.033 + 1.3) * Math.cos(z * 0.041) + 0.25 * Math.sin((x + z) * 0.017));
    c.setXYZ(i, mixed.r, mixed.g, mixed.b);
  }
  const rnd = random(21);
  const fields: Geo[] = [];
  const tones: Paint[] = [mix('lawn', 'straw', 0.35), mix('lawn', 'leaf', 0.5), mix('lawnDark', 'grass', 0.6), mix('lawn', 'timber', 0.25), 'lawnDark'];
  for (let i = -5; i <= 4; i++) for (const [z0, d] of [[-150, 110], [-270, 105], [-395, 110], [158, 95], [265, 100]] as const) {
    const tone = tones[Math.floor(rnd() * tones.length)]!;
    fields.push(flat(76, d, 0.006, i * 80 + 40, z0, tone));
  }
  return join(g, ...fields);
}
/** Rounded loop road as a strip between two outlines. */
function loopRoad(): Geo {
  const { minX, maxX, minZ, maxZ, width } = SITE.road;
  const R = 9;
  const steps = isHigh() ? 10 : 5;
  const outline = (off: number): Array<[number, number]> => {
    const out: Array<[number, number]> = [];
    for (const [cx, cz, a0] of [[maxX - R, maxZ - R, 0], [minX + R, maxZ - R, 1], [minX + R, minZ + R, 2], [maxX - R, minZ + R, 3]] as const)
      for (let i = 0; i <= steps; i++) { const a = (a0 + i / steps) * (Math.PI / 2); out.push([cx + (R + off) * Math.cos(a), cz + (R + off) * Math.sin(a)]); }
    return out;
  };
  const strip = (o: number, i: number, y: number, paint: Paint): Geo => {
    const [a, b] = [outline(o), outline(i)];
    return faces(a.map((p, k) => { const m = (k + 1) % a.length; return [[p[0], y, p[1]], [b[k]![0], y, b[k]![1]], [b[m]![0], y, b[m]![1]], [a[m]![0], y, a[m]![1]]] as const; }).map((q) => [q[3], q[2], q[1], q[0]] as const), paint, true);
  };
  const h = width / 2;
  const dashes: Geo[] = [];
  const gate = SITE.gate;
  for (let x = minX + 12; x < maxX - 11; x += 5) for (const z of [minZ, maxZ]) if (!(z === maxZ && (Math.abs(x) < 12 || Math.abs(x - gate.x) < 6 || Math.abs(x + 61) < 14))) dashes.push(flat(2.2, 0.14, 0.055, x, z, 'marking'));
  for (let z = minZ + 12; z < maxZ - 11; z += 5) for (const x of [minX, maxX]) dashes.push(flat(0.14, 2.2, 0.055, x, z, 'marking'));
  return join(strip(h, -h, 0.04, 'asphalt'), strip(h - 0.2, h - 0.34, 0.052, 'marking'), strip(-h + 0.34, -h + 0.2, 0.052, 'marking'), ...dashes);
}

function groundWork(): Geo {
  const { bounds, gate, road } = SITE;
  const out: Geo[] = [flat(bounds.maxX - bounds.minX - 4, bounds.maxZ - bounds.minZ - 4, 0.012, 0, 0, 'gravel'), loopRoad()];
  // Way in from the public road, and the yard where trailers back up to the feed bunker
  out.push(flat(gate.width, bounds.maxZ + 16 - road.maxZ, 0.042, gate.x, (bounds.maxZ + 16 + road.maxZ) / 2, 'asphalt'), flat(420, 9, 0.041, 0, bounds.maxZ + 20, 'asphalt'), flat(420, 0.16, 0.054, 0, bounds.maxZ + 20, 'marking'));
  out.push(flat(28, 13.6, 0.041, -61, 41.8, 'concrete'));
  // Green areas inside the fence keep the yard calm
  for (const [x, z, w, d] of [[-55, -22, 40, 34], [0, 26, 34, 8], [-29, 43, 34, 8], [32, 23, 20, 14], [-30, -42, 50, 7], [73, -14, 9, 30]] as const) out.push(flat(w, d, 0.022, x, z, 'lawn'));
  // Concrete slab under every machine, joined into one apron per area by overlapping
  for (const i of EQUIPMENT) {
    if (i.parentId || i.inline || i.type === 'weighbridge' || i.type === 'vehicle' || i.type === 'hydrant') continue;
    const m = i.section === 'digestion' && i.size[0] > 15 ? 1.6 : 1.1;
    if (i.shape === 'cyl') out.push(put(revolve([[i.size[0] / 2 + m, 0], [0, 0]], 'concrete'), i.position[0], 0.05, i.position[2]));
    else out.push(flat(i.size[0] + 2 * m, i.size[2] + 2 * m, 0.05, i.position[0], i.position[2], 'concrete'));
  }
  for (const [x, z, w, d] of [[49.5, 2.5, 32, 12], [58, 15.5, 38, 7.5], [57, 23.5, 21, 7], [62, 35, 9, 19], [-43, 14.5, 45, 9]] as const) out.push(flat(w, d, 0.05, x, z, 'concrete'));
  // Footpath from the control room to the machines
  for (const [x, z, w, d] of [[-13, 33.6, 40, 1.6], [6.5, 21, 1.6, 26.8], [21, 9.2, 30.6, 1.6]] as const) out.push(flat(w, d, 0.046, x, z, 'plinth'));
  return join(...out);
}

function fence(): { solid: Geo; mesh: Geo } {
  const { minX, maxX, minZ, maxZ } = SITE.bounds;
  const g = SITE.gate;
  const sides: Array<[number, number, number, number]> = [[minX, minZ, maxX, minZ], [maxX, minZ, maxX, maxZ], [minX, maxZ, g.x - g.width / 2, maxZ], [g.x + g.width / 2, maxZ, maxX, maxZ], [minX, minZ, minX, maxZ]];
  const solid: Geo[] = [];
  const mesh: Geo[] = [];
  const h = 2.1;
  for (const [x0, z0, x1, z1] of sides) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(l / (isHigh() ? 4 : 8));
    solid.push(repeat(box(0.07, h + 0.05, 0.07, 'steelDark'), Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, 0, z0 + ((z1 - z0) * i) / n] as const)), bar([x0, h, z0], [x1, h, z1], 0.05, 0.05, 'steelDark'), bar([x0, 0.12, z0], [x1, 0.12, z1], 0.05, 0.05, 'steelDark'));
    mesh.push(faces([[[x0, 0.1, z0], [x1, 0.1, z1], [x1, h, z1], [x0, h, z0]]], 'steel', true));
  }
  // Gate standing open
  const leaf = (x: number, dir: number): Geo => join(...[0.25, 1.1, 2].map((y) => bar([x, y, maxZ], [x + dir * 1.2, y, maxZ - 4.2], 0.06, 0.08, 'safety')), ...[0, 0.33, 0.66, 1].map((t) => put(box(0.06, 1.8, 0.06, 'safety'), x + dir * 1.2 * t, 0.2, maxZ - 4.2 * t)));
  for (const s of [-1, 1]) solid.push(put(box(0.35, 2.5, 0.35, 'wallDark'), g.x + s * (g.width / 2 + 0.1), 0, maxZ), leaf(g.x + s * (g.width / 2 - 0.1), s));
  solid.push(put(join(box(0.06, 1.2, 0.06, 'steelDark'), put(box(0.06, 1.2, 0.06, 'steelDark'), 2.6), put(box(3.2, 1.1, 0.08, 'tankBand'), 1.3, 1.2), put(box(2.9, 0.14, 0.02, 'white'), 1.3, 1.85, 0.05), put(box(2.1, 0.08, 0.02, 'white'), 1.3, 1.55, 0.05)), g.x + 6.2, 0, maxZ + 2.5));
  return { solid: join(...solid), mesh: join(...mesh) };
}

function trees(group: THREE.Group, material: THREE.Material): void {
  const rnd = random(7);
  const crown = (r: number, squash: number): Geo => {
    const g = new THREE.IcosahedronGeometry(r, isHigh() ? 2 : 1);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 1 + 0.13 * Math.sin(x * 3.1 + y * 2.2) * Math.cos(z * 2.7 - y); p.setXYZ(i, x * k, y * k * squash, z * k); }
    g.computeVertexNormals();
    // Round normals make the crown soft instead of faceted
    const n = g.getAttribute('normal');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize().lerp(new THREE.Vector3().fromBufferAttribute(n, i), 0.35).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    const c = new Float32Array(p.count * 3);
    const [lo, hi] = [colourOf('leafDark'), colourOf('leaf')];
    const m = new THREE.Color();
    for (let i = 0; i < p.count; i++) m.copy(lo).lerp(hi, 0.5 + (0.5 * p.getY(i)) / (r * squash)).toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const tree = join(cyl(0.2, 2.6, 'bark', 0.12, 7), rod([0, 1.7, 0], [0.7, 3.0, 0.3], 0.07, 'bark', 5), put(crown(1.9, 0.85), 0, 4.1), put(crown(1.25, 0.8), 1.0, 3.4, 0.4), put(crown(1.2, 0.8), -0.8, 3.6, -0.6));
  const shrub = join(put(crown(0.8, 0.7), 0, 0.4), put(crown(0.6, 0.7), 0.7, 0.3, 0.2));
  const { minX, maxX, minZ, maxZ } = SITE.bounds;
  const spots: Array<[number, number]> = [];
  for (let x = minX - 6; x <= maxX + 6; x += 11) spots.push([x + rnd() * 5, minZ - 7 - rnd() * 7]);
  for (let z = minZ; z <= maxZ; z += 12) spots.push([minX - 7 - rnd() * 6, z + rnd() * 5], [maxX + 7 + rnd() * 6, z + rnd() * 5]);
  for (let x = minX; x <= maxX; x += 17) if (Math.abs(x - SITE.gate.x) > 14) spots.push([x + rnd() * 5, maxZ + 30 + rnd() * 5]);
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2; const r = 135 + rnd() * 90; spots.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); }
  const place = (g: Geo, at: ReadonlyArray<[number, number]>, lo: number, hi: number) => {
    const m = new THREE.InstancedMesh(g, material, at.length);
    const o = new THREE.Object3D();
    const tone = new THREE.Color();
    at.forEach(([x, z], i) => {
      o.position.set(x, 0, z); o.rotation.y = rnd() * 6.28; o.scale.setScalar(lo + rnd() * (hi - lo)); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const t = 0.9 + rnd() * 0.2;
      m.setColorAt(i, tone.setRGB(t, 0.96 + (t - 1) * 0.5, t * 0.98));
    });
    m.castShadow = true;
    m.computeBoundingSphere();
    group.add(m);
  };
  place(tree, [...spots.filter(([x, z]) => Math.abs(z - (maxZ + 20)) > 7 || Math.abs(x) > 215), ...INNER_TREES], 0.85, 1.4);
  const shrubs: Array<[number, number]> = [];
  for (let x = minX + 6; x < maxX; x += 6.5) if (Math.abs(x - SITE.gate.x) > 9) shrubs.push([x + rnd() * 2, maxZ - 2.2]);
  for (const x of [-27, -12.5, -0.5, 1.5]) shrubs.push([x, 36.2]);
  place(shrub, shrubs, 0.7, 1.2);
}

function sky(): THREE.Mesh {
  const g = new THREE.SphereGeometry(800, 32, 16);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  const [lo, hi] = [new THREE.Color(SKY.horizon), new THREE.Color(SKY.zenith)];
  const m = new THREE.Color();
  for (let i = 0; i < p.count; i++) m.copy(lo).lerp(hi, Math.min(1, Math.max(0, p.getY(i) / 800) ** 0.6)).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'sky', vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

export interface Site { readonly group: THREE.Group; readonly sun: THREE.DirectionalLight; follow(camera: THREE.Camera): void; dispose(): void }

export function buildSite(detail: Detail): Site {
  const group = new THREE.Group();
  group.name = 'site';
  const material = mayGiveWay(new THREE.MeshLambertMaterial({ name: 'site', vertexColors: true }));
  const fenceMesh = new THREE.MeshLambertMaterial({ name: 'fence', vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false });
  const dome = sky();
  withDetail(detail, () => {
    const add = (g: Geo, m: THREE.Material, cast: boolean, receive = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = receive; group.add(o); return o; };
    add(join(lawn(), groundWork()), material, false);
    const f = fence();
    add(join(f.solid, pipeSupports()), MAT.solid, true);
    add(f.mesh, fenceMesh, false, false);
    trees(group, material);
  });
  group.add(dome);
  // Late-morning sun from the south-east, one hemisphere light for the open sky
  const sun = new THREE.DirectionalLight('#fff1dc', 2.35);
  sun.position.set(70, 120, 85);
  if (detail === 'high') {
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const cam = sun.shadow.camera;
    Object.assign(cam, { left: -100, right: 100, top: 82, bottom: -82, near: 20, far: 300 });
    sun.shadow.normalBias = 0.12;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 2.5;
    sun.shadow.intensity = 0.72;
  }
  group.add(sun, sun.target, new THREE.HemisphereLight('#dfe7ea', '#b0a994', 1.95));
  group.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  dome.matrixAutoUpdate = true;
  return {
    group, sun,
    follow: (camera) => { dome.position.set(camera.position.x, 0, camera.position.z); },
    dispose() {
      group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); } });
      material.dispose(); fenceMesh.dispose(); (dome.material as THREE.Material).dispose(); sun.dispose();
      group.removeFromParent();
    },
  };
}
