/** Feed section: weighbridge to feed pump. Simple but true-size machines; part keys match the explanation text. */
import type { Vec3 } from '../../data/equipment';
import { around, bar, box, cabinet, casing, coneRoof, cyl, deck, disc, flatTank, frame, funnel, gableRoof, gearbox, heap, join, ladder, mix, motor, plinth, post, prism, put, repeat, revolve, rod, saddle, screwPump, sightGlass, tube, wallRing } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';
import { tractor, trailer } from './vehicles';

export const weighbridge: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('deck', join(put(box(13.4, 0.12, 3.1, 'steel'), 0, 0.28), put(box(13.4, 0.24, 0.14, 'steelDark'), 0, 0.05, 1.45), put(box(13.4, 0.24, 0.14, 'steelDark'), 0, 0.05, -1.45),
    ...[-1, 1].map((s) => put(box(13.4, 0.1, 0.12, 'safety'), 0, 0.4, s * 1.5)), repeat(box(0.04, 0.012, 2.8, 'steelDark'), Array.from({ length: 9 }, (_, i): Vec3 => [-5.6 + i * 1.4, 0.4, 0]))), { explode: [0, 1.6, 0] });
  k.add('load-cells', repeat(join(cyl(0.12, 0.05, 'concreteDark'), put(cyl(0.07, 0.16, 'machine'), 0, 0.05)), [-6, -2, 2, 6].flatMap((x): Vec3[] => [[x, 0, 1.3], [x, 0, -1.3]])));
  const ramp = (s: number) => put(prism([[0, 0], [2.3, 0], [0, 0.4]], 3.1, 'concrete'), s * 6.7, 0, 0, 0, s > 0 ? 0 : Math.PI, 0);
  k.add('ramps', join(ramp(1), ramp(-1)));
  k.add('display', join(put(post(1.7, 0.04), 3, 0, -1.68), put(casing(1.1, 0.5, 0.14, 'machineDark', 0.02), 3, 1.65, -1.66), put(box(0.86, 0.26, 0.02, 'lampOff'), 3, 1.77, -1.585)));
  return k.finish({ labelAnchor: [5.5, 1.2, 0], shapes: [{ kind: 'box', x: 0, y: 0.2, z: 0, hx: 9, hy: 0.2, hz: 1.75 }, { kind: 'box', x: 3, y: 1.1, z: -1.66, hx: 0.55, hy: 1.1, hz: 0.12 }] });
};

export const feedTractor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('tractor', put(tractor(), -2.7));
  k.add('trailer', put(trailer(), 1.95));
  k.add('load', put(heap(4.5, 1.9, 0.75, 'grass', 2), 1.95, 1.85));
  k.add('tipping-ram', rod([0.6, 0.75, 0], [1.5, 1.05, 0], 0.07, 'stainless'));
  return k.finish({ labelAnchor: [0, 3.4, 0] });
};

export const feedBunker: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [X, Z] = [12, 7];
  k.add('floor', box(24, 0.12, 14, 'concrete'));
  k.add('bay-walls', join(put(box(24, 2.6, 0.3, 'concrete'), 0, 0.1, -Z + 0.15), ...[-X + 0.15, -4, 4, X - 0.15].map((x) => put(box(0.3, 2.6, 13.4, 'concrete'), x, 0.1, -0.15)),
    put(box(24.05, 0.12, 0.36, 'safety'), 0, 2.6, -Z + 0.15)));
  const heaps = [['napier-heap', 'grass', -7.9, 2.3, 1], ['dung-heap', 'dung', 0, 1.7, 2], ['press-mud-heap', 'pressMud', 7.9, 1.9, 3]] as const;
  for (const [key, paint, x, h, n] of heaps) k.add(key, put(heap(7.2, key === 'dung-heap' ? 7.2 : 9.4, h, paint, n), x, 0.12, key === 'dung-heap' ? -1.4 : -1.9));
  // Hopper over the feeder that carries material out through the back wall
  k.add('loading-hopper', join(put(funnel(1.0, 0.9, 2.6, 1.5, 1.3, 'machine'), 0, 2.0, -6.15), put(box(1.1, 0.12, 1.5, 'machineDark'), 0, 1.95, -6.15), repeat(box(0.12, 2, 0.12, 'galvanised'), [[-1, 0.1, -5.6], [1, 0.1, -5.6]])));
  k.add('wheel-loader', put(loader(), 5.6, 0.12, 4.4, 0, -2.2));
  const cols: Vec3[] = [-X + 0.25, -4, 4, X - 0.25].flatMap((x): Vec3[] => [[x, 0, Z - 0.3], [x, 0, -Z + 0.45]]);
  k.add('roof', join(repeat(box(0.24, 5.55, 0.24, 'galvanised'), cols), ...[-X + 0.25, -4, 4, X - 0.25].flatMap((x) => [bar([x, 5.5, -Z + 0.3], [x, 5.5, Z - 0.3], 0.14, 0.2, 'galvanised'), bar([x, 5.5, -Z + 0.3], [x, 6.8, 0], 0.12, 0.16, 'galvanised'), bar([x, 5.5, Z - 0.3], [x, 6.8, 0], 0.12, 0.16, 'galvanised')])));
  const roof = gableRoof(24.4, 14.4, 1.3, 'roof');
  for (const g of [roof.south, roof.north, roof.gables]) k.add('roof', put(g, 0, 5.6), { shell: true });
  k.explode('roof', [0, 5, 0]);
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05,
    shapes: [{ kind: 'box', x: 0, y: 6.3, z: 0, hx: 12.2, hy: 0.7, hz: 7.2 }, { kind: 'box', x: 0, y: 1.35, z: -1, hx: 12, hy: 1.35, hz: 6 }, { kind: 'box', x: 0, y: 2.8, z: -6.8, hx: 12, hy: 2.8, hz: 0.2 }],
  });
};
/** Small wheel loader facing +x */
const loader = () => join(
  put(casing(1.5, 0.7, 1.1, 'safety', 0.08), -0.75, 0.55), put(casing(0.95, 1.3, 1.0, 'claddingDark', 0.06), 0.15, 0.6), put(box(0.97, 0.6, 1.02, 'window'), 0.15, 1.2), put(box(1.05, 0.06, 1.1, 'safety'), 0.15, 1.9),
  ...[-0.8, 0.75].flatMap((x) => [-0.62, 0.62].map((z) => put(cyl(0.5, 0.36, 'rubber'), x, 0.5, z - 0.18, Math.PI / 2))),
  bar([0.6, 0.95, 0.4], [1.7, 0.45, 0.4], 0.08, 0.16, 'safety'), bar([0.6, 0.95, -0.4], [1.7, 0.45, -0.4], 0.08, 0.16, 'safety'),
  put(prism([[0, 0], [0.75, 0], [0.75, 0.05], [0.08, 0.12], [0.02, 0.75], [-0.08, 0.7]], 1.9, 'steelDark'), 1.65, 0.05));

export const cottonPretreatment: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('soaking-tank', plinth(10, 0.12, 5));
  k.add('hopper', join(put(funnel(0.7, 0.7, 1.9, 1.7, 0.9, 'machine'), -3.7, 2.2), put(frame(1.7, 2.2, 1.6), -3.7, 0.12)), { explode: [0, 1.4, 0] });
  k.add('magnet', put(cyl(0.16, 0.9, 'warnRed'), -3.7, 2.05, -0.45, Math.PI / 2), { explode: [0, 0.7, 0] });
  k.add('hammer-mill', put(casing(1.2, 1.0, 1.0, 'machineDark'), -3.7, 0.95), { shell: true });
  const rotor = k.add('hammer-mill', join(put(cyl(0.12, 0.9, 'stainless'), 0, 0, -0.45, Math.PI / 2), ...[0, 1, 2, 3, 4, 5].map((i) => put(box(0.62, 0.07, 0.06, 'steel'), 0, 0, -0.36 + i * 0.14, 0, 0, i * 1.05))), { role: 'inside', at: [-3.7, 1.45, 0] });
  const m = motor(0.22, 0.62, 0.3);
  k.add('mill-motor', join(put(m.body, 0, 0, 0, 0, Math.PI / 2, 0), put(m.shaft, 0, 0, 0, 0, Math.PI / 2, 0)), { at: [-3.7, 1.42, 1.45], explode: [0, 0, 1] });
  k.add('mill-motor', put(box(0.9, 1.0, 0.8, 'galvanised'), -3.7, 0.12, 1.75));
  k.add('soaking-tank', join(put(flatTank(1.35, 2.5, 'stainless', { band: 'steel' }), -0.2, 0.12), put(cyl(1.28, 0.03, 'slurryTop'), -0.2, 2.1)), { shell: true });
  k.add('hammer-mill', tube([[-3.1, 1.3, 0], [-2.4, 1.9, 0], [-1.35, 2.75, 0], [-0.9, 2.6, 0]], 0.16, 'galvanised'));
  const mix2 = motor(0.17, 0.5, 0.2);
  k.add('stirrer', join(put(bar([-1.4, 0, 0], [1.4, 0, 0], 0.3, 0.12, 'galvanised'), -0.2, 2.72), put(mix2.body, -0.2, 2.95, 0, 0, 0, -Math.PI / 2)), { explode: [0, 1.2, 0] });
  const stir = k.add('stirrer', join(rod([0, 0.3, 0], [0, 2.5, 0], 0.04, 'stainless'), put(box(1.7, 0.22, 0.05, 'stainless'), 0, 0.4), put(box(0.05, 0.22, 1.7, 'stainless'), 0, 1.2)), { role: 'inside', at: [-0.2, 0.12, 0] });
  k.add('chemical-tank', join(put(cyl(0.5, 1.4, 'water'), 2.1, 0.12, -1.7), put(cyl(0.2, 0.1, 'steelDark'), 2.1, 1.52, -1.7), tube([[1.6, 0.35, -1.7], [1.2, 0.35, -1.7], [1.2, 2.75, -1.7], [0.4, 2.75, -0.6], [0.4, 2.5, -0.6]], 0.03, 'water')));
  k.add('lift-screw', join(bar([1.1, 0.55, 0], [4.55, 2.5, 0], 0.46, 0.46, 'galvanised'), put(box(0.7, 0.6, 0.5, 'galvanised'), 4.65, 2.2), put(frame(0.8, 1.9, 0.7), 4.2, 0.12), put(motor(0.14, 0.42).body, 1.05, 0.5, 0, 0, 0, 0.5)));
  return k.finish({ cutFacing: 0.9, update: (f) => { rotor.rotation.z -= f.dt * f.speed * SPIN.fast; stir.rotation.y += f.dt * f.speed * SPIN.slow; } });
};

export const shredder: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('housing', join(plinth(4, 0.1, 3), put(frame(2.2, 0.72, 1.9, 'machineDark', 0.16), -0.2, 0.1)));
  k.add('housing', put(casing(2.1, 1.0, 1.8, 'machine', 0.06), -0.2, 0.8), { shell: true });
  k.add('hopper', put(funnel(1.8, 1.6, 2.5, 2.4, 1.3, 'machine'), -0.1, 1.8), { shell: true, explode: [0, 1.2, 0] });
  k.add('hopper', put(repeat(box(2.56, 0.07, 0.07, 'safety'), [[-0.1, 0, 1.2], [-0.1, 0, -1.2]]), 0, 3.08), { explode: [0, 1.2, 0] });
  k.add('hopper', put(box(0.95, 0.5, 0.55, 'machine'), 0, 2.2, 1.28), { explode: [0, 1.2, 0] });
  const shaft = (z: number) => {
    const s = k.add('cutter-shafts', rod([-1.05, 0, 0], [1.0, 0, 0], 0.11, 'stainless'), { role: 'inside', at: [-0.2, 1.35, z], explode: [0, 0, z * 2] });
    const d = k.add('cutter-discs', join(...Array.from({ length: 9 }, (_, i) => put(revolve([[0, 0], [0.4, 0], [0.4, 0.09], [0, 0.09]], 'steelDark', { seg: 7 }), -0.9 + i * 0.2 + (z > 0 ? 0.1 : 0), 0, 0, 0, 0, -Math.PI / 2))), { role: 'inside', at: [-0.2, 1.35, z], explode: [0, 0, z * 2] });
    return [s, d];
  };
  const [front, back] = [shaft(0.38), shaft(-0.38)];
  k.add('side-combs', join(...[-1, 1].map((s) => repeat(box(0.05, 0.1, 0.28, 'steel'), Array.from({ length: 9 }, (_, i): Vec3 => [-1.0 + i * 0.2, 1.3, s * 0.74])))), { role: 'inside' });
  k.add('gearbox', put(gearbox(0.36, 0.7, 1.1), -1.68, 1.35), { explode: [-0.7, 0, 0] });
  k.add('motor', join(put(motor(0.24, 0.42, 0.28).body, -1.6, 1.98, 0), put(box(0.5, 0.06, 0.6, 'machineDark'), -1.7, 1.68)), { explode: [-1.2, 0.4, 0] });
  k.add('outlet', join(put(box(1.15, 0.62, 0.9, 'galvanised'), 1.42, 0.7), bar([0.5, 0.75, 0], [1.0, 0.95, 0], 0.9, 0.3, 'galvanised')), { explode: [0.8, 0, 0] });
  k.add('motor', put(cabinet(0.34, 0.5, 0.3, 'cladding'), 1.83, 0.1, 0.9));
  return k.finish({ cutFacing: 0.95, update: (f) => { const a = f.dt * f.speed * SPIN.medium; for (const o of front) o!.rotation.x += a; for (const o of back) o!.rotation.x -= a; } });
};

export const feedConveyor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [a, b]: [Vec3, Vec3] = [[-5.55, 0.82, 0], [5.6, 5.3, 0]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tilt = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lift = (g: ReturnType<typeof box>) => put(g, a[0], a[1], 0, 0, 0, tilt);
  k.add('belt', lift(join(put(box(l, 0.03, 0.8, 'rubber'), l / 2, 0.2), put(box(l, 0.03, 0.8, 'rubber'), l / 2, -0.2))), { explode: [0, 0.8, 0] });
  k.add('side-walls', lift(join(...[-1, 1].map((s) => join(put(box(l, 0.42, 0.04, 'machine'), l / 2, 0.12, s * 0.5), put(box(l, 0.16, 0.08, 'galvanised'), l / 2, -0.06, s * 0.46))))), { explode: [0, 1.7, 0] });
  // The upper half is hooded against wind and rain
  k.add('side-walls', lift(put(revolve([[0.55, 0], [0.58, 0], [0.58, l * 0.52], [0.55, l * 0.52]], 'cladding', { from: -Math.PI / 2, sweep: Math.PI, seg: 10 }), l * 0.98, 0.5, 0, 0, 0, Math.PI / 2)), { shell: true, explode: [0, 2.6, 0] });
  const pitch = 0.9;
  const n = Math.floor(l / pitch) - 1;
  const cleats = k.add('cleats', join(repeat(box(0.05, 0.1, 0.74, 'steelDark'), Array.from({ length: n }, (_, i): Vec3 => [0.35 + i * pitch, 0.23, 0])), repeat(heap(0.62, 0.66, 0.2, 'grass', 4), Array.from({ length: n }, (_, i): Vec3 => [0.75 + i * pitch, 0.24, 0]))), { role: 'moving', at: a });
  cleats.rotation.z = tilt;
  const drum = (key: string, at: Vec3) => k.add(key, join(put(cyl(0.2, 0.86, 'steel'), 0, 0, -0.43, Math.PI / 2), put(box(0.3, 0.05, 0.88, 'steelDark'), 0, -0.025, 0)), { role: 'moving', at });
  const [tail, drive] = [drum('tail-drum', a), drum('drive-drum', b)];
  k.add('rollers', lift(repeat(put(cyl(0.06, 0.84, 'galvanised'), 0, 0, -0.42, Math.PI / 2), Array.from({ length: 8 }, (_, i): Vec3 => [0.9 + i * 1.4, 0.12, 0]))));
  k.add('motor', put(motor(0.17, 0.45).body, b[0], b[1], -0.52, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.8] });
  k.add('scraper', put(box(0.05, 0.3, 0.8, 'warnRed'), b[0] - 0.05, b[1] - 0.45, 0));
  k.add('pull-cord', lift(join(rod([0.2, 0.62, 0.56], [l * 0.46, 0.62, 0.56], 0.012, 'warnRed', 5), put(box(0.12, 0.18, 0.1, 'safety'), l * 0.24, 0.52, 0.56))));
  const leg = (x: number) => { const y = a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]) - 0.15; return join(bar([x, 0, 0.62], [x, y, 0.46], 0.12, 0.12, 'galvanised'), bar([x, 0, -0.62], [x, y, -0.46], 0.12, 0.12, 'galvanised'), bar([x, y * 0.5, 0.52], [x, y * 0.5, -0.52], 0.08, 0.08, 'galvanised'), repeat(box(0.4, 0.12, 0.4, 'plinth'), [[x, 0, 0.62], [x, 0, -0.62]])); };
  k.add('side-walls', join(leg(-4), leg(0.4), leg(4.4)));
  // Feed box at the bottom and head box at the top meet the two chutes
  k.add('side-walls', join(put(funnel(0.6, 0.6, 0.8, 0.8, 0.45, 'galvanised'), -5.6, 0.95), put(box(0.7, 0.75, 1.0, 'machine'), 5.65, 5.02)), { shell: true });
  let run = 0;
  const home = cleats.position.clone();
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 2.6, labelAnchor: [0, 4.4, 0],
    shapes: Array.from({ length: 6 }, (_, i) => { const x = -5 + i * 2; return { kind: 'box', x, y: a[1] + ((x - a[0]) * (b[1] - a[1])) / l + 0.2, z: 0, hx: 1, hy: 0.75, hz: 0.6 } as const; }),
    update: (f) => {
      const step = f.dt * f.speed * 0.9;
      run = (run + step) % pitch;
      cleats.position.set(home.x + run * Math.cos(tilt), home.y + run * Math.sin(tilt), cleats.position.z);
      tail.rotation.z -= step / 0.2; drive.rotation.z -= step / 0.2;
    },
  });
};

export const stoneMetalTrap: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('housing', join(frame(2.3, 3.4, 2.3, 'galvanised', 0.16), put(box(2.5, 0.08, 2.5, 'plinth'), 0, 0)));
  k.add('housing', put(casing(2.2, 2.6, 2.2, 'machine', 0.05), 0, 3.4), { shell: true });
  k.add('housing', put(ladder(3.4), -0.6, 0, -1.2, 0, Math.PI, 0));
  k.add('magnet', put(cyl(0.3, 1.9, 'warnRed'), -0.5, 5.3, -0.95, Math.PI / 2), { role: 'inside', explode: [0, 1.8, 0] });
  const drum = k.add('paddle-drum', join(put(cyl(0.22, 1.9, 'stainless'), 0, 0, -0.95, Math.PI / 2), ...[0, 1, 2, 3].map((i) => put(box(0.55, 0.05, 1.8, 'steel'), 0.35 * Math.cos((i * Math.PI) / 2), 0.35 * Math.sin((i * Math.PI) / 2), 0, 0, 0, (i * Math.PI) / 2))), { role: 'inside', at: [0.35, 4.55, 0] });
  k.add('drum-motor', put(motor(0.17, 0.4).body, 0.35, 4.55, -1.1, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.9] });
  k.add('drop-gap', put(box(0.4, 0.04, 1.9, 'safety'), -0.75, 4.1), { role: 'inside' });
  k.add('reject-shaft', join(put(funnel(0.5, 0.5, 2.0, 2.0, 1.1, 'galvanised'), 0, 2.3), put(box(0.5, 0.95, 0.5, 'galvanised'), 0, 1.4), bar([0, 1.6, 0], [0, 1.6, 1.25], 0.44, 0.44, 'galvanised')));
  k.add('housing', put(box(0.35, 0.75, 0.85, 'galvanised'), -1.12, 5.05));
  k.add('outlet-chute', put(box(0.5, 0.7, 0.8, 'galvanised'), 1.0, 4.25), { explode: [0.8, 0, 0] });
  k.add('inspection-door', join(put(box(0.9, 1.0, 0.05, 'claddingDark'), 0, 4.3, 1.12), put(box(0.05, 0.2, 0.06, 'steelDark'), 0.34, 4.7, 1.16)), { explode: [0, 0, 1] });
  return k.finish({ cutFacing: 0.8, update: (f) => { drum.rotation.z -= f.dt * f.speed * SPIN.slow * 1.6; } });
};

export const rejectBin: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('bin-body', join(funnel(1.5, 1.2, 2, 1.4, 1.25, 'safety'), box(1.5, 0.08, 1.2, 'steelDark'), ...[-1, 1].map((s) => put(box(2.06, 0.08, 0.08, 'steelDark'), 0, 1.2, s * 0.7)), put(box(0.55, 0.5, 0.6, 'galvanised'), 0, 1.35, -0.45), ...[-0.2, 0.2].map((x) => put(box(0.06, 0.2, 0.06, 'steelDark'), x, 1.2, -0.66))));
  k.add('rejects', put(heap(1.7, 1.2, 0.35, 'concreteDark', 5), 0, 0.8));
  k.add('lifting-lugs', repeat(put(cyl(0.05, 0.16, 'steelDark'), 0, 0, 0, 0, 0, Math.PI / 2), [[-0.92, 0.8, 0.35], [-0.92, 0.8, -0.35], [1.08, 0.8, 0.35], [1.08, 0.8, -0.35]]));
  return k.finish();
};

export const processWaterTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const wall = mix('water', 'cladding', 0.55);
  k.add('tank-wall', join(flatTank(1.95, 5.95, wall, { rings: 4, band: mix(wall, 'steelDark', 0.4) }), put(cyl(2.05, 0.1, 'plinth'), 0, 0)));
  k.add('lid', put(coneRoof(1.95, 0.4, mix(wall, 'steelDark', 0.2)), 0, 5.95), { explode: [0, 1.4, 0] });
  k.add('level-gauge', put(sightGlass(1.95, 0.6, 5.5), 0, 0, 0, 0, -Math.PI / 2 + 0.6));
  k.add('tank-wall', put(ladder(5.95), 0, 0, 2.12).rotateY(2.4));
  k.nozzles('outlet-pipe', 0.3);
  return k.finish();
};

export const mixingTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2;
  k.add('wall', join(wallRing(R, 4.9, 0.25, 'concrete'), put(revolve([[R, 0], [R + 0.06, 0], [R + 0.06, 0.14], [R - 0.25, 0.14]], 'tankBand'), 0, 4.8), ...[1.3, 2.6, 3.9].map((y) => put(revolve([[R, 0], [R + 0.03, 0.02], [R + 0.03, 0.08], [R, 0.1]], 'tankBand'), 0, y))), { shell: true });
  k.add('wall', cyl(R + 0.15, 0.1, 'plinth'));
  // Half cover with a walkway; the rest is left open so the slurry can be seen
  k.add('cover', put(revolve([[0, 0], [R - 0.05, 0], [R - 0.05, 0.05], [0, 0.05]], 'tank', { from: Math.PI * 0.95, sweep: Math.PI * 0.62, seg: 18 }), 0, 4.93), { shell: true, explode: [0, 1.6, 0] });
  k.add('cover', join(deck(2 * R + 0.2, 1.0, 5.0), put(box(0.9, 0.05, 1.2, 'steel'), 2, 4.95, 1.05), ...[-0.48, 0.48].map((z) => join(rod([-R, 6.0, z], [R, 6.0, z], 0.02, 'safety', 6), repeat(rod([0, 5, 0], [0, 6, 0], 0.02, 'safety', 6), Array.from({ length: 6 }, (_, i): Vec3 => [-R + (i * 2 * R) / 5, 0, z])))), put(ladder(5, 'safety'), 0, 0, R + 0.12).rotateY(0.6)));
  k.add('inspection-hatch', join(put(box(0.9, 0.08, 0.9, 'steelDark'), -1.6, 4.98, -1.7), put(box(0.3, 0.05, 0.05, 'safety'), -1.6, 5.06, -1.7)), { explode: [0, 2.2, 0] });
  // The open surface is always drawn; the cut faces only when the tank is open
  const surface = k.add('slurry', cyl(R - 0.27, 0.05, 'slurryTop', R - 0.27, around(R)), { role: 'always', shell: true, at: [0, 4.4, 0] });
  const slurry = k.liquid('slurry', R - 0.28, 'slurryTop', 0.1);
  k.add('feed-inlet', put(box(0.7, 0.7, 0.7, 'galvanised'), -R + 0.1, 4.3));
  k.add('feed-inlet', put(box(0.55, 0.55, 0.6, 'galvanised'), 0, 4.35, R - 0.1));
  k.lead('recycle-inlet', 'recycle', [[0, 4.6, -R + 0.5], [0, 4.2, -R + 0.5]]);
  k.lead('water-inlet', 'water', [[-2, 3.6, -2.5]]);
  k.lead('outlet', 'out', [[R - 0.6, 0.6, 0]]);
  return k.finish({
    cutFacing: 0.75, cutAngle: 1.9, labelAnchor: [0, 6.8, 0],
    shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: 5 }],
    update: (f) => { const y = Math.max(0.15, (f.sim.readings.mixingLevel / 100) * 5); surface.position.y = y; slurry(y); },
  });
};

export const mixingAgitator: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const top = 4.5;
  k.add('bridge', put(box(1.0, 0.08, 0.95, 'steelDark'), 0, top));
  k.add('gearbox', join(put(casing(0.5, 0.42, 0.5, 'machineDark', 0.04), 0, top + 0.08), put(cyl(0.32, 0.05, 'steel'), 0, top + 0.06)), { explode: [0, 0.8, 0] });
  k.add('motor', put(motor(0.19, 0.72, 0.19).body, 0, top + 0.5, 0, 0, 0, -Math.PI / 2), { explode: [0, 1.6, 0] });
  const blades = (w: number) => join(put(cyl(0.12, 0.2, 'steel'), 0, -0.1), ...[0, 1, 2, 3].map((i) => put(bar([0.1, 0, 0], [w, 0, 0], 0.24, 0.025, 'stainless').rotateX(0.6), 0, 0, 0, 0, (i * Math.PI) / 2, 0)));
  const turning = [
    k.add('shaft', rod([0, 0.35, 0], [0, top, 0], 0.05, 'stainless'), { role: 'moving' }),
    k.add('upper-blades', blades(0.75), { role: 'moving', at: [0, 2.6, 0] }),
    k.add('lower-blades', blades(0.88), { role: 'moving', at: [0, 0.6, 0] }),
  ];
  return k.finish({ shapes: [{ kind: 'box', x: 0, y: top + 0.65, z: 0, hx: 0.4, hy: 0.65, hz: 0.4 }], update: (f) => { for (const o of turning) o.rotation.y += f.dt * f.speed * SPIN.medium * 0.6; } });
};

export const feedPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const p = screwPump(2.2, 1, 0.6);
  // The drive sits above the pump so that both pipes can run straight in and out
  k.add('base', p.base);
  k.add('inlet-housing', join(put(cyl(0.24, 0.42, 'machine').translate(0, -0.21, 0), -0.55, 0.6, 0, 0, 0, Math.PI / 2), put(box(0.3, 0.3, 0.3, 'machine'), -0.55, 0.12)), { shell: true });
  k.nozzles('inlet-housing', { in: 0.4, out: 0 });
  k.add('stator', put(disc(0.17, 0.95, 'steelDark'), -0.3, 0.6), { shell: true, explode: [0, 0, 0.7] });
  k.add('stator', join(put(saddle(0.17, 0.48), -0.1, 0.12), put(saddle(0.17, 0.48), 0.45, 0.12)));
  k.add('outlet-flange', join(put(disc(0.2, 0.04, 'steel'), 0.63, 0.6), put(disc(0.12, 0.42, 'machine'), 0.65, 0.6)));
  k.nozzles('outlet-flange', { in: 0, out: 0.3 });
  const rotor = k.add('rotor', put(p.rotor, 0, 0), { role: 'inside', at: [-0.3, 0.6, 0], explode: [0, 0, 1.4] });
  const joint = k.add('joint-shaft', rod([-0.72, 0, 0], [-0.3, 0, 0], 0.05, 'stainless'), { role: 'inside', at: [0, 0.6, 0] });
  k.add('shaft-seal', put(disc(0.09, 0.06, 'brass'), -0.74, 0.6), { role: 'inside' });
  k.add('gearbox', join(put(casing(0.16, 0.62, 0.34, 'safety', 0.03), -0.42, 0.42, -0.02), put(box(0.9, 0.04, 0.36, 'machineDark'), 0.02, 0.8)), { explode: [0, 0.5, 0] });
  k.add('motor', put(motor(0.14, 0.52, 0.16).body, 0.2, 0.98, 0), { explode: [0, 0.8, 0] });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.9, update: (f) => { rotor.rotation.x += f.dt * f.speed * SPIN.medium; joint.rotation.x = rotor.rotation.x; } });
};
