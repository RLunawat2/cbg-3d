/** Upgrading section: feed compressor, VPSA, vacuum pump, buffer tank. Part keys match src/data/content/explain/upgrading.ts. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { auger, box, casing, colourOf, controlValve, cyl, disc, dishedVessel, finnedCylinder, frame, gauge, join, ladder, legs, louvre, lyingVessel, manhole, motor, plinth, put, repeat, revolve, rod, saddle, skid, tube } from '../parts';
import type { Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

const paint = (m: keyof typeof MEDIA): Paint => MEDIA[m].colour as Paint;

export const feedCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('base-frame', join(plinth(4.1, 0.08, 2.6), put(skid(3.9, 2.4, 0.2), 0, 0.08)));
  k.add('motor', put(motor(0.36, 1.05, 0.5).body, -0.05, 0.86, -0.35), { explode: [-0.4, 0, -1.2] });
  const c = k.add('coupling', join(put(disc(0.17, 0.12, 'steelDark'), 0.02), put(disc(0.17, 0.12, 'steelDark'), 0.2), put(box(0.3, 0.05, 0.36, 'safety'), 0.17, -0.02)), { role: 'moving', at: [-0.05, 0.86, -0.35] });
  k.add('casing', join(put(casing(0.95, 0.72, 0.78, 'machine', 0.12), 0.83, 0.5, -0.35), put(box(0.8, 0.24, 0.6, 'machineDark'), 0.83, 0.28, -0.35)), { shell: true });
  const screws = [0.16, -0.16].map((z) => k.add('screws', auger(0.8, 0.2, 2.5, 'stainless'), { role: 'inside', at: [0.44, 0.86, -0.35 + z], explode: [1.1, 0, z] }));
  k.add('suction-filter', join(put(cyl(0.3, 0.75, 'vessel'), -1.35, 0.72, 0), put(cyl(0.34, 0.06, 'steel'), -1.35, 1.45, 0), put(revolve([[0.3, 0], [0.12, -0.2]].reverse() as Array<[number, number]>, 'vessel'), -1.35, 0.72, 0), put(legs(0.24, 0.5, 3, 'steelDark', 0.05), -1.35, 0.26, 0)));
  k.lead('suction-filter', 'in', [[-1.6, 1, 0]]);
  k.add('suction-filter', tube([[-1.35, 1.5, 0], [-1.35, 1.75, 0], [-1.2, 1.88, -0.1], [0.55, 1.88, -0.35], [0.72, 1.75, -0.35], [0.75, 1.2, -0.35]], 0.08, paint('clean-biogas')));
  k.add('oil-separator', join(put(dishedVessel(0.3, 1.5, 'vessel'), -0.6, 0.5, 0.75), put(legs(0.24, 0.45, 3, 'steelDark', 0.05), -0.6, 0.26, 0.75), tube([[0.85, 0.5, -0.1], [0.85, 0.45, 0.4], [0.7, 0.6, 0.7], [-0.3, 0.75, 0.75]], 0.06, 'steel')));
  k.add('aftercooler', join(put(frame(1.5, 0.7, 0.8, 'steelDark', 0.05), 1.0, 0.28, 0.72), put(casing(1.4, 0.7, 0.62, 'cladding', 0.02), 1.0, 0.92, 0.72), put(louvre(1.3, 0.58), 1.0, 0.98, 1.04), tube([[-0.6, 1.95, 0.75], [-0.6, 2.02, 0.75], [0.2, 2.02, 0.75], [0.5, 1.9, 0.75], [0.5, 1.6, 0.75]], 0.05, paint('clean-biogas'))));
  k.lead('aftercooler', 'out', [[1, 1.2, 0.95]]);
  // Small stand that carries the safety valve
  k.add('oil-separator', join(rod([-0.6, 2.0, 0.75], [-0.6, 2.16, 0.0], 0.05, 'steel'), put(cyl(0.09, 0.04, 'steel'), -0.6, 2.16)));
  k.add('base-frame', put(casing(0.5, 1.2, 0.3, 'claddingDark', 0.02), 1.6, 0.28, -0.98));
  return k.finish({ cutFacing: -Math.PI / 2 + 0.35, cutAngle: 2.6, cutCentre: [0.9, 0, -0.3], update: (f) => { const s = f.dt * f.speed * SPIN.fast; c.rotation.x += s; screws[0]!.rotation.x += s; screws[1]!.rotation.x -= s; } });
};

const STEP_PAINT = { adsorption: paint('biomethane'), depressurise: 'safety', vacuum: paint('off-gas'), repressurise: 'water' } as const satisfies Record<string, Paint>;

export const vpsaVessel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const r = 0.46;
  k.add('support-legs', join(cyl(0.62, 0.08, 'plinth'), legs(0.36, 0.75, 4, 'galvanised', 0.07)));
  k.add('shell', put(dishedVessel(r, 3.25, 'vessel'), 0, 0.36), { shell: true });
  k.add('shell', join(...[0.95, 2.95].map((y) => put(revolve([[r, 0], [r + 0.025, 0], [r + 0.025, 0.05], [r, 0.05]], 'vesselBand'), 0, y)), manhole(0.15, [r * 0.72, 2.4, r * 0.62], [0.75, 0, 0.66])), { shell: true });
  k.add('bed', put(cyl(r - 0.03, 2, 'beads'), 0, 0.95), { role: 'inside' });
  k.add('support-grid', put(cyl(r - 0.02, 0.05, 'steel'), 0, 0.89), { role: 'inside' });
  k.add('top-screen', put(cyl(r - 0.02, 0.04, 'steel'), 0, 2.96), { role: 'inside' });
  k.lead('bottom-nozzle', 'bottom', [[0, 0.5, 0.2]]);
  k.lead('top-nozzle', 'top', [[0, 3.4, 0.15]]);
  const g = gauge(0.09, 0.05);
  k.add('pressure-gauge', put(g.body, 0, 2.0, r + 0.03));
  const needle = k.add('pressure-gauge', g.needle, { role: 'moving', at: [0, 2.0, r + 0.03] });
  // Coloured ring: which step of the cycle this vessel is in
  const ringPaint = new THREE.MeshLambertMaterial({ name: 'step' });
  k.add('step-ring', revolve([[r, 0], [r + 0.04, 0.02], [r + 0.04, 0.24], [r, 0.26]], 'white'), { role: 'always', at: [0, 2.6, 0], material: ringPaint });
  const target = new THREE.Color().copy(colourOf('lampOff'));
  ringPaint.color.copy(target);
  return k.finish({
    cutFacing: 0.6, labelAnchor: [0, 4.0, 0], dispose: () => ringPaint.dispose(),
    update: (f) => {
      const v = f.sim.vessels.find((q) => q.id === ctx.item.id);
      if (!v) return;
      target.copy(colourOf(v.isolated ? 'lampOff' : STEP_PAINT[v.step]));
      ringPaint.color.lerp(target, Math.min(1, f.dt * 3));
      needle.rotation.z = 2 - (Math.min(8, v.pressure) / 8) * 4;
    },
  });
};

export const vpsaValveSkid: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const xs = [['a', 3.75], ['b', 1.25], ['c', -1.25], ['d', -3.75]] as const;
  k.add('frame', join(plinth(9.6, 0.08, 1.5), repeat(box(0.1, 3.72, 0.1, 'galvanised'), [-4.65, -2.5, 0, 2.5, 4.65].flatMap((x): Vec3[] => [[x, 0.08, 0.6], [x, 0.08, -0.62]])),
    ...[0.6, -0.62].flatMap((z) => [0.14, 2.0, 3.72].map((y) => put(box(9.4, 0.1, 0.1, 'galvanised'), 0, y, z))), ...[-4.65, -2.5, 0, 2.5, 4.65].map((x) => put(box(0.1, 0.1, 1.2, 'galvanised'), x, 3.72, 0))));
  const pipeAt = (y: number, z: number, r: number, p: Paint) => rod([-4.45, y, z], [4.45, y, z], r, p);
  k.add('feed-header', pipeAt(1.2, 0, 0.055, paint('clean-biogas')), { shell: true });
  k.add('vacuum-header', pipeAt(0.8, 0, 0.1, paint('off-gas')), { shell: true });
  k.add('product-header', pipeAt(3.2, 0, 0.045, paint('biomethane')), { shell: true });
  k.lead('feed-header', 'feed', [[4.4, 1.2, 0]], paint('clean-biogas'));
  k.lead('vacuum-header', 'vacuum', [[-4.4, 0.8, 0]], paint('off-gas'));
  k.lead('product-header', 'product', [[-4.4, 3.2, 0]], paint('biomethane'));
  k.lead('actuators', 'air', [[4.55, 2.4, 0.4], [4.55, 2.4, 0.5], [-4.4, 2.4, 0.5]], paint('air'));
  const posed: Array<{ o: THREE.Mesh; pose: (o: THREE.Object3D, open: number) => void; bed: number; which: 'feed' | 'product' | 'vacuum' | 'blowdown' | 'repressurise'; now: number; y: number }> = [];
  xs.forEach(([bed, x], i) => {
    k.lead('vessel-pipes', `${bed}Bottom`, [[x, 0.5, 0.3], [x, 1.2, 0.3]]);
    k.lead('vessel-pipes', `${bed}Top`, [[x, 3.4, 0.05], [x, 3.2, 0.05]]);
    const valve = (key: string, which: (typeof posed)[number]['which'], vx: number, y: number, z: number) => {
      const v = controlValve(50, 'machine', which === 'vacuum' ? paint('off-gas') : which === 'product' ? paint('biomethane') : which === 'feed' ? paint('clean-biogas') : 'steel');
      const turn = (g: ReturnType<typeof box>) => put(g, 0, 0, 0, 0, Math.PI / 2, 0);
      k.add(key, put(turn(v.body), vx, y, z));
      k.add(key, put(turn(v.drive), vx, y, z));
      const o = k.add('position-switches', turn(v.moving), { role: 'moving', at: [vx, y, z] });
      posed.push({ o, pose: v.pose, bed: i, which, now: 0, y });
    };
    valve('feed-valves', 'feed', x + 0.3, 1.2, 0.27);
    valve('vacuum-valves', 'vacuum', x - 0.35, 0.8, 0.3);
    valve('product-valves', 'product', x + 0.3, 3.2, 0.25);
    valve('let-down-valves', 'blowdown', x - 0.85, 0.8, 0.3);
    valve('build-up-valves', 'repressurise', x - 0.4, 3.2, 0.25);
    k.add('vessel-pipes', join(rod([x - 0.9, 0.95, 0.42], [x + 0.35, 0.95, 0.42], 0.05, 'steel'), rod([x + 0.3, 0.95, 0.42], [x + 0.3, 1.2, 0.36], 0.04, 'steel')));
  });
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 2.8, labelAnchor: [0, 4.6, 0],
    // An open frame: only the header rows and the posts are solid to the pointer
    shapes: [{ kind: 'box', x: 0, y: 1.05, z: 0.1, hx: 4.7, hy: 0.5, hz: 0.4 }, { kind: 'box', x: 0, y: 3.35, z: 0.1, hx: 4.7, hy: 0.4, hz: 0.35 }, ...[-4.65, -2.5, 0, 2.5, 4.65].map((x) => ({ kind: 'box', x, y: 1.9, z: 0.6, hx: 0.08, hy: 1.9, hz: 0.08 }) as const)],
    update: (f) => { for (const p of posed) { p.now += ((f.sim.vessels[p.bed]?.valves[p.which] ? 1 : 0) - p.now) * Math.min(1, f.dt * 5); p.pose(p.o, p.now); p.o.position.y += p.y; } },
  });
};

export const vacuumPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('casing', join(plinth(3.1, 0.08, 1.9), put(skid(2.8, 1.6, 0.18), 0, 0.08)));
  k.add('casing', join(put(casing(1.15, 0.95, 0.7, 'machine', 0.16), 0.25, 0.42, 0.3), ...[0.08, 0.3, 0.52].map((z) => put(casing(1.2, 1.0, 0.04, 'machineDark', 0.16), 0.25, 0.4, z)), put(box(0.9, 0.2, 0.6, 'machineDark'), 0.25, 0.26, 0.3)), { shell: true });
  k.lead('inlet-nozzle', 'in', [[1.05, 0.8, 0], [1.05, 0.8, 0.3], [0.7, 0.8, 0.3]], paint('off-gas'));
  k.add('outlet-silencer', join(put(cyl(0.3, 0.95, 'claddingDark'), -0.85, 0.26, 0.3), put(revolve([[0.3, 0], [0.12, 0.16], [0, 0.16]], 'claddingDark'), -0.85, 1.21, 0.3), rod([-0.3, 1.0, 0.3], [-0.6, 1.0, 0.3], 0.08, 'steel')), { explode: [-0.6, 0, 0.4] });
  k.lead('outlet-silencer', 'out', [[-1.15, 1, 0], [-1.0, 1, 0.2]], paint('off-gas'));
  const claw = () => put(revolve([[0, -0.28], [0.2, -0.28], [0.2, 0.28], [0, 0.28]], 'stainless', { seg: 5 }), 0, 0, 0, Math.PI / 2);
  const rotors = [-0.18, 0.2].map((x) => k.add('claw-rotors', claw(), { role: 'inside', at: [0.25 + x, 0.88, 0.3] }));
  k.add('timing-gears', join(...[-0.18, 0.2].map((x) => put(cyl(0.18, 0.05, 'brass'), 0.25 + x, 0.88, 0.66, Math.PI / 2))), { role: 'inside' });
  k.add('shaft-seals', put(cyl(0.1, 0.05, 'brass'), 0.45, 0.88, -0.08, Math.PI / 2), { role: 'inside' });
  k.add('motor', put(motor(0.28, 0.62, 0.6).body, 0.43, 0.86, -0.16, 0, -Math.PI / 2, 0), { explode: [0, 0, -1] });
  const c = k.add('coupling', join(put(cyl(0.12, 0.12, 'steelDark'), 0, 0, -0.06, Math.PI / 2), put(box(0.22, 0.05, 0.05, 'safety'), 0, -0.025)), { role: 'moving', at: [0.43, 0.86, -0.1] });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.8, cutCentre: [0.25, 0, 0.3], update: (f) => { const s = f.dt * f.speed * SPIN.medium; rotors[0]!.rotation.z += s; rotors[1]!.rotation.z -= s; c.rotation.z += s; } });
};

export const offgasStack: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('stack-pipe', join(put(box(1.0, 0.3, 1.0, 'plinth'), 0, 0), put(revolve([[0.3, 0], [0.3, 0.05], [0.17, 0.08], [0.17, 8.4]], 'galvanised'), 0, 0.3), ...[2.6, 5.4].map((y) => put(revolve([[0.17, 0], [0.24, 0], [0.24, 0.05], [0.17, 0.05]], 'steel'), 0, y)), ...[0, 1, 2].map((i) => { const a = (i * 2 * Math.PI) / 3 + 0.5; return rod([0.17 * Math.cos(a), 6.0, 0.17 * Math.sin(a)], [1.5 * Math.cos(a), 0.05, 1.5 * Math.sin(a)], 0.012, 'steelDark', 5); })));
  k.add('outlet', join(put(revolve([[0.17, 0], [0.24, 0.12], [0.24, 0.3], [0.2, 0.3], [0.13, 0.05]], paint('off-gas')), 0, 8.7), ...[0, 1, 2].map((i) => rod([0.2 * Math.cos(i * 2.09), 8.95, 0.2 * Math.sin(i * 2.09)], [0.2 * Math.cos(i * 2.09), 9.2, 0.2 * Math.sin(i * 2.09)], 0.012, 'steel', 5)), put(revolve([[0.34, 0], [0, 0.14]], 'steelDark'), 0, 9.2)));
  k.lead('stack-pipe', 'in', [[0, 1, 0]]);
  k.add('base-drain', join(rod([0, 0.42, 0], [0, 0.42, 0.42], 0.03, 'steel'), put(box(0.1, 0.03, 0.03, 'safety'), 0, 0.46, 0.38)));
  return k.finish({ labelAnchor: [0, 9.8, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.3, h: 9.3 }] });
};

export const bufferTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const r = 0.72;
  k.add('support-legs', join(put(box(1.8, 0.1, 1.8, 'plinth'), 0, 0), legs(0.55, 1.0, 4, 'galvanised', 0.1)));
  k.add('shell', put(dishedVessel(r, 3.95, 'vessel'), 0, 0.5), { shell: true });
  k.add('shell', join(...[1.0, 3.9].map((y) => put(revolve([[r, 0], [r + 0.03, 0], [r + 0.03, 0.06], [r, 0.06]], 'vesselBand'), 0, y)), put(revolve([[r, 0], [r + 0.012, 0], [r + 0.012, 0.35], [r, 0.35]], paint('biomethane')), 0, 2.5)), { shell: true });
  k.add('shell', put(ladder(3.9, 'safety', false), 0, 0.1, r + 0.16).rotateY(Math.PI + 0.3));
  k.lead('inlet-nozzle', 'in', [[0.5, 3.2, 0]]);
  k.lead('outlet-nozzle', 'out', [[-0.5, 1, 0]]);
  k.add('manhole', manhole(0.24, [0.3, 1.7, r * 0.9], [0.4, 0, 0.92]));
  const g = gauge(0.1, 0.06);
  k.add('pressure-gauge', put(g.body, -0.25, 2.2, r));
  const needle = k.add('pressure-gauge', g.needle, { role: 'moving', at: [-0.25, 2.2, r] });
  k.add('drain', join(rod([0, 0.3, 0], [0, 0.55, 0], 0.03, 'steel'), put(box(0.12, 0.03, 0.03, 'safety'), 0, 0.34)));
  return k.finish({ cutFacing: 0.9, labelAnchor: [0, 5.3, 0], update: (f) => { needle.rotation.z = 2 - (Math.min(8, f.sim.readings.bufferPressure) / 8) * 4; } });
};

export const instrumentAirCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('air-receiver', join(plinth(1.5, 0.06, 1), put(lyingVessel(0.26, 1.3, paint('air')), 0, 0.46), put(saddle(0.26, 0.4), -0.4, 0.06), put(saddle(0.26, 0.4), 0.4, 0.06), put(box(1.05, 0.03, 0.42, 'steelDark'), 0, 0.72)));
  k.add('motor', put(motor(0.14, 0.36, 0.15).body, -0.08, 0.9, 0), { explode: [-0.5, 0.3, 0] });
  k.add('compressor-head', join(put(casing(0.24, 0.24, 0.26, 'machineDark', 0.03), 0.28, 0.75), put(finnedCylinder(0.1, 0.36, 'machine'), 0.28, 0.98)), { explode: [0.2, 0.6, 0] });
  k.add('air-dryer', put(casing(0.22, 0.5, 0.26, 'claddingDark', 0.02), 0.62, 0.76));
  const w = k.add('belt-wheel', join(put(revolve([[0.16, -0.03], [0.2, -0.03], [0.2, 0.03], [0.16, 0.03], [0.16, -0.03]], 'steelDark'), 0, 0, 0, Math.PI / 2), ...[0, 1, 2].map((i) => put(box(0.34, 0.03, 0.02, 'steel'), 0, 0, 0, 0, 0, (i * Math.PI) / 3))), { role: 'moving', at: [0.28, 0.92, 0.24] });
  k.lead('air-receiver', 'out', [[-0.5, 0.8, 0], [-0.5, 0.62, 0]]);
  return k.finish({ update: (f) => { w.rotation.z -= f.dt * f.speed * SPIN.fast; } });
};
