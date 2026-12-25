/** Where the feed arrives: weighbridge, tractor with trailer, and the bunker with its wheel loader. Who drives where is in haulage.ts. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MAT, adopt, ball, bar, box, casing, chance, colourOf, cyl, follower, gableRoof, heap, isHigh, join, mix, post, prism, put, repeat, rod, sign } from '../parts';
import type { Geo, Paint } from '../parts';
import { newSample } from '../core/route';
import { FEED_PAINTS, shares } from '../core/recipe';
import { AHEAD, BAY_X, haulage } from './haulage';
import type { Driver } from './haulage';
import { Kit } from './kit';
import { clamp, Pieces, some } from './pieces';
import type { MachineBuilder } from './types';
import { axle, LOADER_ARM, loaderArms, loaderBody, loaderBucket, tractorBody, trailerBed, trailerChassis } from './vehicles';

/** Strokes of a seven-stroke digit: middle x and y in units of its width, 1 = upright. Then which digits use them */
const STROKES = [[0, 1, 0, '02356789'], [-0.5, 0.5, 1, '045689'], [0.5, 0.5, 1, '01234789'], [0, 0, 0, '2345689'], [-0.5, -0.5, 1, '0268'], [0.5, -0.5, 1, '013456789'], [0, -1, 0, '0235689']] as const;

export const weighbridge: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const beams = [-1.25, -0.42, 0.42, 1.25];
  k.add('deck', join(put(box(13.4, 0.05, 3.1, 'steel'), 0, 0.35), ...beams.map((z) => put(box(13.4, 0.13, 0.12, 'steelDark'), 0, 0.22, z)), ...[-1, 1].map((s) => put(box(13.4, 0.12, 0.1, 'safety'), 0, 0.4, s * 1.5)),
    ...[-1, 1].map((s) => put(box(13.4, 0.012, 0.75, mix('steel', 'steelDark', 0.5)), 0, 0.395, s * 0.85)), repeat(box(0.03, 0.014, 2.8, 'steelDark'), Array.from({ length: 11 }, (_, i): Vec3 => [-6 + i * 1.2, 0.397, 0]))), { explode: [0, 1.6, 0] });
  // Sensors stand on the foundation at the edge, in sight below the deck; each has a cable to the display
  k.add('load-cells', join(repeat(join(box(0.34, 0.05, 0.34, 'steelDark'), put(cyl(0.075, 0.1, 'brass'), 0, 0.05), put(cyl(0.11, 0.03, 'steelDark'), 0, 0.14), put(cyl(0.12, 0.06, 'stainless'), 0, 0.16)), [-6, -2, 2, 6].flatMap((x): Vec3[] => [[x, 0.02, 1.3], [x, 0.02, -1.3]])),
    ...[-1, 1].map((s) => rod([-6, 0.045, s * 1.52], [6, 0.045, s * 1.52], 0.018, 'rubber', 5))));
  const ramp = (s: number): Geo => put(prism([[0, 0], [2.25, 0], [0, 0.4]], 3.1, 'concrete'), s * 6.75, 0, 0, 0, s > 0 ? 0 : Math.PI, 0);
  k.add('ramps', join(ramp(1), ramp(-1), ...[-1, 1].flatMap((s) => [-1, 1].map((e) => put(post(0.75, 0.05, 'safety'), e * 6.9, 0, s * 1.85)))));
  k.add('deck', box(13.5, 0.02, 3.3, 'concreteDark'));
  const [w, dx, y0] = [0.17, 0.3, 1.98];
  k.add('display', join(put(post(1.7, 0.05), 3.4, 0, -1.95), put(post(1.7, 0.05), 2.6, 0, -1.95), put(casing(1.5, 0.66, 0.16, 'machineDark', 0.03), 3, 1.65, -1.95), put(box(1.24, 0.48, 0.02, 'steelDark'), 3, 1.74, -1.865), put(sign('T', 0.2, 'white'), 3.52, 1.8, -1.85), put(box(0.035, 0.035, 0.02, 'white'), 3 + dx * 0.5 - 0.16, y0 - w - 0.02, -1.845)));
  const lit = k.add('display', box(1, 1, 0.2, 'lampGreen').translate(0, -0.5, 0), { role: 'moving', count: 21, at: [3, y0, -1.848] }) as THREE.InstancedMesh;
  let shown = '';
  return k.finish({
    labelAnchor: [5.5, 1.2, 0], shapes: [{ kind: 'box', x: 0, y: 0.2, z: 0, hx: 9, hy: 0.2, hz: 1.75 }, { kind: 'box', x: 3, y: 1.15, z: -1.95, hx: 0.75, hy: 1.15, hz: 0.12 }],
    update: (f) => {
      const text = haulage(f.sim, f.time).weight.toFixed(1).replace('.', '').padStart(3, ' ');
      if (text === shown) return;
      shown = text;
      const m = lit.instanceMatrix.array;
      for (let i = 0; i < 21; i++) {
        const [x, y, up, digits] = STROKES[i % 7]!;
        const n = Math.floor(i / 7);
        const on = text[n] !== ' ' && digits.includes(text[n]!) ? 1 : 0;
        const [long, thin] = [w * 0.88 * on, 0.032 * on];
        m.set([up ? thin : long, 0, 0, 0, 0, up ? long : thin, 0, 0, 0, 0, 0.05, 0, (n - 1) * dx - 0.16 + x * w, y * w, 0, 1], i * 16);
      }
      lit.instanceMatrix.needsUpdate = true;
    },
  });
};

const [q0, q1, q] = [newSample(), newSample(), new THREE.Vector3()];
const HOME = { x: 0, y: 0.4, z: 52 };
/** Height of the ground under a wheel: up the ramp, over the deck and down again */
const ground = (x: number, z: number): number => (Math.abs(z - HOME.z) < 2 ? Math.max(0.045, 0.4 * clamp((9 - Math.abs(x)) / 2.25)) : 0.045);
/** Stand a piece that faces -x on the road, from a point `a` metres ahead of the trailer axle to one `b` metres ahead. */
function stand(o: THREE.Object3D, t: Driver, a: number, b: number, bump = 0): void {
  t.path.sample(t.s + a, q0); t.path.sample(t.s + b, q1);
  const [dx, dz, dy] = [q1.x - q0.x, q1.z - q0.z, ground(q1.x, q1.z) - ground(q0.x, q0.z)];
  o.position.set(q0.x - HOME.x, ground(q0.x, q0.z) - HOME.y + bump, q0.z - HOME.z);
  o.rotation.set(0, Math.atan2(dz, -dx), -Math.atan2(dy, Math.hypot(dx, dz)), 'YZX');
}
export const feedTractor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [pull, tow] = [new THREE.Group(), new THREE.Group()];
  pull.position.x = 3.05 - AHEAD.rear; tow.position.x = 3.05;
  k.part('tractor').add(pull); k.part('trailer').add(tow);
  const by = (to: THREE.Object3D, at: Vec3 = [0, 0, 0]) => ({ to, at, role: 'always' as const });
  k.add('tractor', tractorBody(), by(pull));
  const wheels = ([['tractor', 0.82, 0.45, 1.75, pull, 0, 'safety'], ['tractor', 0.55, 0.34, 1.6, pull, -1.95, 'safety'], ['trailer', 0.5, 0.36, 1.7, tow, -0.56, 'steel'], ['trailer', 0.5, 0.36, 1.7, tow, 0.56, 'steel']] as const)
    .map(([key, r, w, track, on, x, rim]) => [k.add(key, axle(r, w, track, rim), by(on, [x, r, 0])), r] as const);
  k.add('trailer', trailerChassis(), by(tow));
  const bed = new THREE.Group();
  bed.position.set(1.3, 0.92, 0);
  tow.add(bed);
  k.add('trailer', trailerBed(), by(bed));
  const flap = k.add('trailer', put(box(0.06, 0.95, 2.18, 'trailer'), 0, -0.95), by(bed, [-0.02, 1.02, 0]));
  // The load slides to the tail while the trailer is tipped
  // Parts of their own that ride on the trailer
  const held = (key: string, to: THREE.Object3D): THREE.Group => { const g = (k.parts[key] = new THREE.Group()); to.add(g); return g; };
  const cargo = held('load', bed);
  const loads = FEED_PAINTS.map((p, i) => k.add('load', heap(4.6, 2.12, 0.62, p, i + 2), by(cargo)));
  const spill = new Pieces(k, 'load', some(40), { ...by(tow) });
  const ram = k.add('tipping-ram', join(cyl(0.075, 0.55, 'steelDark'), put(cyl(0.055, 0.75, 'steel'), 0, 0), put(cyl(0.038, 1, 'stainless'), 0, 0)), by(held('tipping-ram', tow), [-1.7, 0.72, 0]));
  // Soft dark patch below: the plant's own shadows are drawn once and cannot follow a vehicle
  const shade = (w: number, l: number, x: number): Geo => put(box(l, 0.004, w, 'steelDark'), x, 0.012);
  k.add('tractor', shade(1.9, 3.5, -0.9), { ...by(pull), material: MAT.glass }); k.add('trailer', shade(2.4, 5.1, -1.1), { ...by(tow), material: MAT.glass });
  k.label('tractor', [-0.2, 2.6, 0], pull); k.label('trailer', [-1.2, 0.95, 1.15], tow); k.label('load', [-2, 1.4, 0], bed); k.label('tipping-ram', [0, 0.4, 0], ram);
  const shape = { kind: 'box' as const, x: 0, y: 1.35, z: 0, hx: 4.6, hy: 1.35, hz: 1.2, ry: 0 };
  let [feed, rolled] = [-1, 0];
  const up = new THREE.Vector3(0, 1, 0);
  const machine = k.finish({
    shapes: [shape],
    update: (f) => {
      const h = haulage(f.sim, f.time);
      const t = h.tractor;
      k.group.visible = !h.away;
      stand(pull, t, AHEAD.rear, AHEAD.front); stand(tow, t, 0, AHEAD.hook);
      const step = t.rolled - rolled;
      rolled = t.rolled;
      for (const [w, r] of wheels) w.rotation.z += step / r;
      // Tipping: the front end goes up, the rear flap hangs open
      bed.rotation.z = -0.84 * h.tip;
      flap.rotation.z = bed.rotation.z * -1.1;
      const [bx, by2] = [1.3 - 2.3 * Math.cos(0.84 * h.tip) + 1.7, 0.86 + 2.3 * Math.sin(0.84 * h.tip) - 0.72];
      ram.quaternion.setFromUnitVectors(up, q.set(bx, by2, 0).normalize());
      ram.scale.y = Math.max(0.12, Math.hypot(bx, by2));
      if (h.feed !== feed) { feed = h.feed; spill.paint(FEED_PAINTS[h.feed]); }
      const s = Math.max(0.001, h.load);
      loads.forEach((m, i) => {
        m.visible = i === h.feed && h.load > 0.01;
        m.scale.set(0.35 + 0.65 * s, Math.min(1, s * 1.6), 1);
        m.position.set(-2.42 + 1.45 * (1 - s), 0.86 - 0.8 * (1 - s) ** 0.6, 0);
      });
      const pours = h.moving && t.leg.name === 'tip' && h.load > 0.01 && h.load < 0.99;
      for (let i = 0; i < spill.n; i++) {
        const u = (chance(i, 1) + t.waited * 9) % 1;
        spill.set(i, 1.35 + 0.5 * u + 0.25 * chance(i, 2), 0.95 - 0.85 * u * u, 1.9 * (chance(i, 3) - 0.5), pours ? 2.6 : 0, 0.16, chance(i, 4) - 0.5, chance(i, 5) - 0.8, chance(i, 6) - 0.5);
      }
      spill.done();
      // Name and pick shape go along inside the fence; while it is out they wait at the weighbridge
      const [a, b] = [pull.position, tow.position];
      const here = !h.away && b.z + HOME.z < 62;
      shape.ry = here ? Math.atan2(b.z - a.z, a.x - b.x) : 0;
      Object.assign(shape, here ? { x: (a.x + b.x) / 2, y: b.y + 1.35, z: (a.z + b.z) / 2 } : { x: 0, y: 1.35, z: 0 });
      machine.labelAnchor.set(shape.x, shape.y + 2.05, shape.z);
    },
  });
  return Object.assign(machine, { roams: true });
};

/** Bays of the bunker from west to east; the free lane in the middle leads the loader to the hopper */
const BAYS = [{ key: 'napier-heap', x0: -11.7, x1: -2.3, h: 3.1, usual: 0.54 }, { key: 'dung-heap', x0: 2.3, x1: 6.25, h: 2.3, usual: 0.2 }, { key: 'press-mud-heap', x0: 6.55, x1: 11.7, h: 2.4, usual: 0.26 }] as const;
/** Height of a heap that leans on the back wall and slopes down to its toe: u across and v back to front, both 0..1 */
const slope = (u: number, v: number, seed: number): number => {
  const edge = 1 - Math.abs(2 * u - 1) ** 6 * 0.35;
  const toe = 1.1 + 0.08 * Math.sin(u * 11 + seed) + 0.05 * Math.sin(u * 27 + seed * 2);
  return Math.max(-0.03, (1 - clamp(v * toe, 0, 1.4) ** 1.7) * edge * (0.9 + 0.07 * Math.sin(u * 9 + seed) * Math.cos(v * 7 + seed * 2) + 0.05 * Math.sin(u * 23 + v * 17 + seed)));
};
function mound(w: number, l: number, h: number, paint: Paint, seed: number): Geo {
  const n = isHigh() ? 16 : 7;
  const p = new THREE.PlaneGeometry(w, l, n, n).rotateX(-Math.PI / 2);
  const at = p.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, h * slope(at.getX(i) / w + 0.5, at.getZ(i) / l + 0.5, seed));
  p.computeVertexNormals();
  return adopt(p, paint);
}

/** Loose bits lying on a mound */
const scatter = (n: number, w: number, l: number, h: number, seed: number, one: (i: number) => Geo): Geo => join(...Array.from({ length: n }, (_, i) => {
  const [u, v] = [0.04 + 0.92 * chance(i, seed), 0.9 * chance(i, seed + 1) ** 0.8];
  return put(one(i), (u - 0.5) * w, h * slope(u, v, seed) + 0.02, (v - 0.5) * l);
}));

export const feedBunker: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [X, Z] = [12, 7];
  const [bx, , bz] = ctx.item.position;
  const FLOOR = 0.12;
  k.add('floor', join(box(24, FLOOR, 14, 'concrete'), put(box(23.6, 0.02, 0.4, 'steelDark'), 0, FLOOR - 0.01, 6.3), repeat(box(0.05, 0.03, 0.4, 'galvanised'), Array.from({ length: some(60) }, (_, i): Vec3 => [-11.6 + (i * 23.2) / some(60), FLOOR - 0.012, 6.3]))));
  k.label('floor', [-0.9, FLOOR, 5.4]);
  // Walls between the bays end where the loader needs to turn; the back wall has a gap for the belt
  const wall = (x: number): Geo => join(put(box(0.3, 2.6, 9.4, 'concrete'), x, 0.1, -2), put(prism([[0, 0], [2.6, 0], [0, 2.6]], 0.3, 'concrete'), x, 0.1, 2.7, 0, -Math.PI / 2));
  k.add('bay-walls', join(...[-1, 1].map((s) => put(box(11.3, 2.6, 0.3, 'concrete'), s * 6.35, 0.1, -Z + 0.15)), put(box(1.4, 1.7, 0.3, 'concrete'), 0, 0.1, -Z + 0.15), ...[-11.85, -2.15, 2.15, 6.4, 11.85].map(wall),
    ...[-1, 1].map((s) => put(box(11.3, 0.1, 0.36, 'safety'), s * 6.35, 2.7, -Z + 0.15)), ...[-2.15, 2.15, 6.4].map((x) => put(box(0.34, 0.1, 9.4, 'safety'), x, 2.7, -2))));
  k.label('bay-walls', [6.4, 2.8, 1.5]); k.label('bay-walls', [-2.15, 2.8, 1.5]);

  // Heaps: as high as the recipe needs of each feed
  const L = 8.6;
  const heaps = BAYS.map((b, i) => {
    const w = b.x1 - b.x0;
    const seed = i * 3 + 2;
    const loose = i === 0 ? scatter(some(300), w, L, b.h, seed, (n) => { const a = 6.28 * chance(n, 61); const l = 0.25 + 0.4 * chance(n, 62); const dy = (chance(n, 63) - 0.35) * 0.35; return rod([-l * Math.cos(a), -dy, -l * Math.sin(a)], [l * Math.cos(a), dy, l * Math.sin(a)], 0.022, (['grass', mix('grass', 'straw', 0.55), mix('grass', 'leafDark', 0.4)] as const)[n % 3]!, 3); })
      : scatter(some(i === 1 ? 90 : 70), w, L, b.h, seed, (n) => (i === 1 && n % 3 === 0 ? rod([-0.2, 0, 0], [0.2, 0.03, 0.1], 0.015, 'straw', 3) : put(ball(0.09 + 0.13 * chance(n, 64), mix(i === 1 ? 'dung' : 'pressMud', i === 1 ? 'straw' : 'dung', 0.3 * chance(n, 65)), 6), 0, -0.02)));
    const m = k.add(b.key, join(mound(w, L, b.h, FEED_PAINTS[i]!, seed), loose), { role: 'moving', at: [(b.x0 + b.x1) / 2, FLOOR, -6.7 + L / 2] });
    k.label(b.key, [0, b.h * 0.62, 0.2], m);
    k.explode(b.key, [0, 1.9, 0], 0.35);
    return { m, size: follower(0.8), usual: b.usual };
  });
  // What the trailer has just tipped; it is pushed up the heap
  const fresh = BAYS.map((b, i) => k.add(b.key, put(heap(2.5, 2.1, 0.95, FEED_PAINTS[i]!, i + 3), 0, 0), { role: 'moving', at: [BAY_X[i]!, FLOOR, 4.5] }));

  // Hopper in the free lane: a sloping floor with moving bars carries the feed up and out over the back wall
  const [low, high]: [Vec3, Vec3] = [[0, 0.62, -5.35], [0, 2.46, -7.02]];
  const run = Math.hypot(high[1] - low[1], high[2] - low[2]);
  const [sy, sz] = [(high[1] - low[1]) / run, (high[2] - low[2]) / run];
  const plate = (s: number): Geo => put(prism([[4.85, 1.42], [5.35, 0.4], [7.05, 2.3], [7.05, 3.0], [6.6, 3.0]], 0.05, 'machine'), s * 0.98, 0, 0, 0, Math.PI / 2);
  k.add('loading-hopper', join(plate(1), plate(-1), bar([0, 1.4, -4.86], [0, 0.42, -5.36], 1.96, 0.05, 'machine'), bar([0, 0.5, -5.4], [0, 2.32, -7.05], 1.9, 0.05, 'steelDark'), put(box(2.06, 0.08, 0.1, 'safety'), 0, 1.4, -4.86), put(box(1.96, 0.05, 0.05, 'safety'), 0, 3.0, -6.62),
    ...[-1, 1].map((s) => join(put(box(0.12, 2.2, 0.12, 'galvanised'), s * 1.06, 0.1, -6.55), put(box(0.12, 0.8, 0.12, 'galvanised'), s * 1.06, 0.1, -5.3), rod([s * 1.0, high[1] - 0.05, high[2] + 0.08], [s * 1.12, high[1] - 0.05, high[2] + 0.08], 0.14, 'steelDark')))));
  k.label('loading-hopper', [0.95, 1.46, -4.9]);
  k.explode('loading-hopper', [0, 2.2, 1.2], 0.15);
  const slats = k.add('loading-hopper', box(1.8, 0.07, 0.05, 'galvanised'), { role: 'moving', count: 9 }) as THREE.InstancedMesh;
  const feed = new Pieces(k, 'loading-hopper', some(90), { role: 'moving' });

  // Wheel loader
  const cart = new THREE.Group();
  k.part('wheel-loader').add(cart);
  const on = (to: THREE.Object3D, at: Vec3 = [0, 0, 0]) => ({ to, at, role: 'moving' as const });
  k.add('wheel-loader', loaderBody(), on(cart));
  const wheels = [-0.75, 0.75].map((x) => k.add('wheel-loader', axle(0.5, 0.38, 1.3, 'safety'), on(cart, [x, 0.5, 0])));
  const arms = new THREE.Group();
  arms.position.set(0.62, 1.32, 0);
  cart.add(arms);
  k.add('wheel-loader', loaderArms(), on(arms));
  const scoop = new THREE.Group();
  scoop.position.set(LOADER_ARM[0], LOADER_ARM[1], 0);
  arms.add(scoop);
  k.add('wheel-loader', loaderBucket(), on(scoop));
  const cargo = k.add('wheel-loader', heap(0.85, 1.8, 0.5, 'white', 4), { ...on(scoop, [0.42, -0.24, 0]), count: 1 }) as THREE.InstancedMesh;
  k.label('wheel-loader', [0, 2.2, 0], cart);

  const posts = [-X + 0.25, -2.15, 2.15, 6.4, X - 0.25];
  k.add('roof', join(...posts.map((x) => join(repeat(box(0.22, 5.5, 0.22, 'galvanised'), [[x, 0, Z - 0.3], [x, 0, -Z + 0.45]]), bar([x, 5.5, -Z + 0.3], [x, 5.5, Z - 0.3], 0.14, 0.2, 'galvanised'), bar([x, 5.5, -Z + 0.3], [x, 6.8, 0], 0.12, 0.16, 'galvanised'), bar([x, 5.5, Z - 0.3], [x, 6.8, 0], 0.12, 0.16, 'galvanised'))),
    // Eaves beams from post to post; the name board hangs on the front one
    ...[-1, 1].map((s) => bar([0.25 - X, 5.36, s * (Z - 0.3)], [X - 0.25, 5.36, s * (Z - 0.3)], 0.12, 0.22, 'galvanised')),
    put(sign(ctx.item.tag ?? '', 0.42, 'white'), -7, 5.06, Z - 0.13), put(box(2.8, 0.62, 0.06, 'machineDark'), -7, 4.96, Z - 0.18)));
  const roof = gableRoof(24.4, 14.4, 1.3, 'roof');
  for (const g of [roof.south, roof.north, roof.gables]) k.add('roof', put(g, 0, 5.6), { shell: true });
  k.explode('roof', [0, 5.5, 0]);
  let [travel, rolled, scooped] = [0, 0, -1];
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05,
    shapes: [{ kind: 'box', x: 0, y: 6.3, z: 0, hx: 12.2, hy: 0.7, hz: 7.2 }, { kind: 'box', x: 0, y: 1.35, z: -2, hx: 12, hy: 1.35, hz: 5 }],
    update: (f) => {
      const h = haulage(f.sim, f.time);
      const part = shares(f.sim.controls);
      heaps.forEach(({ m, size, usual }, i) => { m.scale.y = size(clamp((part[i]! / usual) ** 0.6, 0.02, 1.45), f.dt); });
      fresh.forEach((m, i) => { const s = h.fresh[i]!; m.visible = s > 0.01; m.scale.set(0.5 + 0.5 * s, s, 0.5 + 0.5 * s); m.position.z = 2.6 + 1.9 * s; });
      feed.recipe(f.sim.controls);
      travel += f.dt * f.speed * 0.35;
      for (let i = 0; i < 9; i++) { const t = ((i + travel * 3) % 9) / 9 * run; const [y, z] = [low[1] + sy * t, low[2] + sz * t]; slats.instanceMatrix.array.set([1, 0, 0, 0, 0, -sz, sy, 0, 0, -sy, -sz, 0, 0, y, z, 1], i * 16); }
      slats.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < feed.n; i++) {
        const t = ((chance(i, 1) + travel * 0.333) % 1) * run;
        const deep = 0.05 + 0.42 * chance(i, 2) * clamp(1.6 - t / run);
        const turn = (chance(i, 4) - 0.5) * 2.4;
        feed.set(i, 1.5 * (chance(i, 3) - 0.5), low[1] + sy * t - sz * deep, low[2] + sz * t + sy * deep, 1.5, 0.34, Math.cos(turn), Math.sin(turn) * sy, Math.sin(turn) * sz);
      }
      feed.done();
      const l = h.loader;
      l.path.sample(l.s, q0);
      const way = h.backwards ? -1 : 1;
      cart.position.set(q0.x - bx, 0.05 + 0.07 * clamp(7.6 - (q0.z - bz)), q0.z - bz);
      cart.rotation.y = Math.atan2(-q0.dz * way, q0.dx * way);
      for (const w of wheels) w.rotation.z -= (l.rolled - rolled) * way / 0.5;
      rolled = l.rolled;
      arms.rotation.z = 1.35 * h.lift;
      scoop.rotation.z = -arms.rotation.z + 0.4 * clamp(h.bucket * 2) * (1 - h.dump) - 1.05 * h.dump;
      if (h.scoop !== scooped) { scooped = h.scoop; cargo.setColorAt(0, colourOf(FEED_PAINTS[h.scoop])); cargo.instanceColor!.needsUpdate = true; }
      cargo.instanceMatrix.array[0] = cargo.instanceMatrix.array[5] = cargo.instanceMatrix.array[10] = Math.max(0.001, h.bucket);
      cargo.instanceMatrix.needsUpdate = true;
    },
  });
};
