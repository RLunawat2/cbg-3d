/** Dispatch section: dryer, analyser, high-pressure compressor, cascade, filling. Part keys match src/data/content/explain/dispatch.ts. */
import type * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { axialFan, box, cabinet, casing, cyl, disc, dishedVessel, finnedCylinder, frame, gauge, gaugeBoard, join, knob, lamp, louvre, motor, plinth, put, repeat, revolve, rod, skid, skirt, tube } from '../parts';
import type { Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';
import { cylinderRack, cylinderTruck } from './vehicles';

const CBG = MEDIA.biomethane.colour as Paint;

export const gasDryer: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('frame', join(plinth(2.5, 0.08, 1.7), put(skid(2.3, 1.4, 0.14), 0, 0.08)));
  ['tower-1', 'tower-2'].forEach((key, i) => {
    const x = i ? 0.5 : -0.5;
    k.add(key, join(put(dishedVessel(0.32, 2.3, 'vessel'), x, 0.5, 0.25), put(skirt(0.29, 0.45, 'machineDark'), x, 0.22, 0.25), ...[0.9, 2.3].map((y) => put(revolve([[0.32, 0], [0.345, 0], [0.345, 0.05], [0.32, 0.05]], 'vesselBand'), x, y, 0.25))), { shell: true });
    k.add('bead-bed', put(cyl(0.29, 1.3, 'beads'), x, 0.9, 0.25), { role: 'inside' });
  });
  k.lead('gas-pipes', 'in', [[-0.95, 1, 0], [-0.95, 1, -0.3], [-0.95, 0.42, -0.3], [0.5, 0.42, -0.3]], CBG);
  k.lead('gas-pipes', 'out', [[0.95, 1, 0], [0.95, 1, -0.3], [0.95, 2.95, -0.3], [-0.5, 2.95, -0.3]], CBG);
  k.add('switching-valves', join(...[-0.5, 0.5].flatMap((x) => ([[0.42, 0.6], [2.95, 2.75]] as const).map(([y, to]) => join(rod([x, y, -0.3], [x, y, 0.25], 0.035, CBG), rod([x, y, 0.25], [x, to, 0.25], 0.035, CBG), put(cyl(0.07, 0.12, 'machine'), x, y - 0.03, -0.05), put(cyl(0.08, 0.05, 'steelDark'), x, y + 0.1, -0.05))))));
  k.add('dust-filter', put(cyl(0.09, 0.4, 'stainless'), 0.95, 1.5, -0.3));
  k.add('heater', put(casing(0.4, 0.8, 0.3, 'claddingDark', 0.02), 0, 0.22, -0.5));
  k.add('moisture-meter', join(put(cyl(0.05, 0.2, 'machine'), 0.95, 2.2, -0.18), put(knob(0.08, 'machine'), 0.95, 2.42, -0.18)));
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.4 });
};

export const gasAnalyser: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('cabinet', join(plinth(1.1, 0.08, 0.8), put(box(0.86, 0.3, 0.55, 'steelDark'), 0, 0.08)));
  k.add('cabinet', put(casing(0.94, 1.45, 0.64, 'cladding', 0.03), 0, 0.38), { shell: true });
  k.add('display', join(put(box(0.5, 0.32, 0.03, 'window'), -0.12, 1.35, 0.32), put(box(0.42, 0.03, 0.01, 'white'), -0.12, 1.56, 0.337), put(box(0.3, 0.03, 0.01, 'white'), -0.18, 1.48, 0.337)));
  const ok = k.add('display', put(lamp(0.05, 'lampGreen'), 0.32, 1.52, 0.32), { role: 'moving' });
  const bad = k.add('display', put(lamp(0.05, 'lampRed'), 0.32, 1.52, 0.321), { role: 'moving' });
  bad.visible = false;
  k.add('sample-tube', tube([[-0.4, 1.0, 0], [-0.2, 1.0, 0.1], [-0.2, 1.4, 0.1], [0.2, 1.4, 0.1], [0.2, 1.0, 0.1], [0.4, 1, 0]], 0.02, 'stainless'), { role: 'inside' });
  k.add('sample-filter', put(cyl(0.05, 0.15, 'stainless'), -0.3, 1.1, 0.12), { role: 'inside' });
  k.add('infrared-cell', put(casing(0.34, 0.16, 0.18, 'machine', 0.02), 0, 1.45, -0.05), { role: 'inside' });
  k.add('chemical-cells', repeat(cyl(0.05, 0.1, 'safety'), [[-0.12, 0.8, 0.1], [0, 0.8, 0.1], [0.12, 0.8, 0.1]]), { role: 'inside' });
  k.add('test-gas-bottle', put(cyl(0.07, 0.75, 'fire'), 0.56, 0.08, 0.2));
  k.lead('gas-pipes', 'in', [[0, 1, 0]], CBG);
  k.lead('gas-pipes', 'out', [[0.2, 1, 0]], CBG);
  k.lead('gas-pipes', 'offspec', [[0, 1.75, 0]], CBG);
  return k.finish({ cutFacing: Math.PI / 2, labelAnchor: [0, 2.3, 0], update: (f) => { bad.visible = f.sim.state.offSpec; ok.visible = !bad.visible; } });
};

export const hpCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('crankcase', join(plinth(8.1, 0.1, 3.1), put(skid(7.9, 2.9, 0.2), 0, 0.1)));
  // Weather roof on posts; the safety valve stands on its frame
  k.add('canopy', join(repeat(box(0.12, 2.4, 0.12, 'galvanised'), [-3.85, -1.2, 1.15].flatMap((x): Vec3[] => [[x, 0.3, 1.35], [x, 0.3, -1.35]])), ...[1.35, -1.35].map((z) => put(box(5.1, 0.12, 0.12, 'galvanised'), -1.35, 2.62, z)), ...[-3.85, -2, -1.2, 1.15].map((x) => put(box(0.1, 0.1, 2.8, 'galvanised'), x, 2.64, 0))));
  k.add('canopy', put(box(3.0, 0.05, 3.0, 'roof'), -0.25, 2.75), { shell: true, explode: [0, 1.6, 0] });
  k.add('motor', put(motor(0.46, 1.25, 0.66).body, -1.95, 1.0, 0), { explode: [-1.2, 0, 0] });
  const wheel = k.add('flywheel', join(put(disc(0.52, 0.14, 'steelDark'), 0), put(disc(0.2, 0.2, 'steel'), -0.03), ...[0, 1, 2, 3].map((i) => put(box(0.02, 0.34, 0.08, 'safety'), 0.145, 0.12).rotateX((i * Math.PI) / 2))), { role: 'moving', at: [-1.75, 1.0, 0] });
  k.add('crankcase', join(put(casing(1.9, 0.85, 0.85, 'machine', 0.08), -0.45, 0.6), put(box(1.7, 0.32, 0.7, 'machineDark'), -0.45, 0.3)), { shell: true });
  const shaft = k.add('crankshaft', join(rod([-1.6, 0, 0], [0.45, 0, 0], 0.07, 'stainless'), ...[0, 1, 2, 3].map((i) => put(box(0.1, 0.34, 0.12, 'steel'), -1.2 + i * 0.5, 0.0).rotateX((i * Math.PI) / 2))), { role: 'inside', at: [0, 1.0, 0] });
  // Four stages, each smaller than the one before
  const radii = [0.34, 0.27, 0.2, 0.15];
  const pistons: THREE.Mesh[] = [];
  const rods: THREE.Mesh[] = [];
  radii.forEach((r, i) => {
    const [x, s] = [-1.2 + i * 0.5, i % 2 ? -1 : 1];
    k.add('cylinders', put(finnedCylinder(r, 0.62, i % 2 ? 'cladding' : 'machine'), x, 1.0, s * 0.42, (s * Math.PI) / 2), { shell: true, explode: [0, 0, s * 0.7] });
    pistons.push(k.add('pistons', put(cyl(r * 0.72, 0.14, 'stainless'), 0, -0.07, 0).rotateX(Math.PI / 2), { role: 'inside', at: [x, 1.0, s * 0.7] }));
    rods.push(k.add('connecting-rods', rod([0, 0, 0], [0, 0, -s * 0.5], 0.035, 'steel'), { role: 'inside', at: [x, 1.0, s * 0.7] }));
    k.add('cylinder-valves', put(cyl(r * 0.35, 0.1, 'brass'), x, 1.0 + r * 0.95, s * 0.72));
  });
  k.lead('gas-pipes', 'in', [[-3.4, 1, 0]], CBG);
  k.add('gas-pipes', join(put(dishedVessel(0.26, 1.7, 'vessel'), -3.4, 0.55, 0), put(cyl(0.2, 0.3, 'steelDark'), -3.4, 0.3, 0), tube([[-3.4, 2.2, 0], [-3.4, 2.4, 0], [-3.3, 2.5, 0.1], [-3.2, 2.5, 0.95], [-3.1, 2.5, 1.05], [-1.3, 2.5, 1.05], [-1.2, 2.4, 1.0], [-1.2, 1.4, 0.8]], 0.05, CBG)));
  k.add('gas-pipes', join(...[0, 1, 2].map((i) => { const s = i % 2 ? -1 : 1; const x = -1.2 + i * 0.5; return tube([[x, 0.75, s * 0.85], [x, 0.45, s * 1.0], [x + 0.1, 0.42, s * 1.1], [1.0, 0.42, s * 1.1], [1.5, 0.6, s * 0.9]], 0.032 - i * 0.004, CBG); })));
  k.lead('gas-pipes', 'out', [[0, 1, 1.2], [1.4, 1, 1.2]], CBG);
  k.add('gauge-panel', join(put(cabinet(0.75, 1.2, 0.3, 'claddingDark'), -2.6, 0.3, 1.15), put(gaugeBoard(0.6, 0.26), -2.6, 1.55, 1.2)));
  let turn = 0;
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 2.8, cutCentre: [-0.45, 0, 0.1],
    shapes: [{ kind: 'box', x: -1.35, y: 1.4, z: 0, hx: 2.65, hy: 1.4, hz: 1.45 }],
    update: (f) => { turn += f.dt * f.speed * SPIN.medium; wheel.rotation.x = turn; shaft.rotation.x = turn; radii.forEach((_, i) => { const s = i % 2 ? -1 : 1; const z = s * (0.72 + 0.13 * Math.sin(turn + i * 1.57)); pistons[i]!.position.z = z; rods[i]!.position.z = z; }); },
  });
};

export const hpIntercoolers: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('headers', frame(2.3, 1.75, 2.4, 'steelDark', 0.09));
  k.add('fins', join(...[-1, 1].map((s) => put(louvre(2.05, 1.15, 'galvanised'), 0, 0.45, s * 1.12, 0, s > 0 ? 0 : Math.PI, 0))));
  k.add('tube-bundles', join(...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => rod([-1.05, 0.55 + i * 0.27, s * 0.98], [1.05, 0.55 + i * 0.27, s * 0.98], 0.05, CBG)))));
  k.add('headers', join(...[-1, 1].flatMap((s) => [-1.08, 1.08].map((x) => put(box(0.12, 1.1, 0.16, 'machine'), x, 0.45, s * 1.0)))));
  k.add('fan-guard', put(box(2.3, 0.35, 2.4, 'claddingDark'), 0, 1.7), { shell: true, explode: [0, 1, 0] });
  const fan = axialFan(0.95);
  k.add('fan-guard', put(fan.ring, 0, 2.12), { explode: [0, 1, 0] });
  const b = k.add('fan', fan.blades, { role: 'moving', at: [0, 2.12, 0] });
  k.add('fan-motor', join(put(cyl(0.2, 0.4, 'motor'), 0, 1.45), put(box(2.1, 0.06, 0.12, 'steelDark'), 0, 1.42)));
  k.add('temperature-sensors', repeat(cyl(0.04, 0.14, 'safety'), [[-1.08, 1.55, 1.0], [1.08, 1.55, 1.0]]));
  return k.finish({ cutFacing: Math.PI / 2, labelAnchor: [0, 2.6, 0], update: (f) => { b.rotation.y += f.dt * f.speed * SPIN.fast * 0.7; } });
};

export const cascade: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const rack = cylinderRack(4.8, 2.05, 1.7, 3, 5, 0.135, CBG);
  k.add('rack', join(plinth(5.2, 0.1, 2.1), put(rack.frame, 0, 0.1)));
  k.add('cylinders', put(rack.cylinders, 0, 0.1), { shell: true });
  k.add('rack', put(box(4.9, 0.05, 1.8, 'roof'), 0, 2.14), { shell: true, explode: [0, 1, 0] });
  const ys = [0.54, 1.16, 1.78];
  k.add('manifold', join(...ys.map((y) => rod([-2.46, y, -0.75], [-2.46, y, 0.75], 0.022, 'stainless')), rod([-2.46, 0.4, 0.75], [-2.46, 1.9, 0.75], 0.03, 'stainless')));
  k.add('cylinder-valves', repeat(cyl(0.03, 0.07, 'safety'), ys.flatMap((y) => [-0.6, -0.3, 0, 0.3, 0.6].map((z): Vec3 => [-2.4, y + 0.03, z]))));
  k.lead('manifold', 'in', [[0, 1, -0.88], [-2.46, 1, -0.88], [-2.46, 1, -0.7]], CBG);
  k.lead('shut-off-valve', 'out', [[0, 1, 0.88], [-2.46, 1, 0.88], [-2.46, 1, 0.7]], CBG);
  k.add('shut-off-valve', join(put(casing(0.12, 0.12, 0.12, 'machineDark', 0.01), -0.5, 0.94, 0.88), put(box(0.18, 0.015, 0.03, 'warnRed'), -0.45, 1.08, 0.88)));
  const g = gauge(0.13, 0.05);
  k.add('pressure-gauge', put(g.body, 1.6, 1.75, 0.95));
  const needle = k.add('pressure-gauge', g.needle, { role: 'moving', at: [1.6, 1.75, 0.95] });
  return k.finish({ cutFacing: Math.PI / 2, labelAnchor: [0, 2.7, 0], update: (f) => { needle.rotation.z = 2 - Math.min(1, f.sim.readings.cascadePressure / 300) * 4; } });
};

export const fillingPoint: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('crash-barrier', join(put(box(2.2, 0.14, 1.5, 'concrete'), 0, 0), ...[-0.95, 0.95].map((x) => join(put(cyl(0.07, 0.95, 'safety'), x, 0.14, 0.6), put(cyl(0.072, 0.14, 'steelDark'), x, 0.6, 0.6)))));
  k.add('cabinet', put(casing(0.95, 1.75, 0.55, CBG, 0.05), 0, 0.14, -0.1), { shell: true });
  k.add('cabinet', join(put(box(0.8, 0.55, 0.03, 'cladding'), 0, 1.2, 0.18), put(box(0.55, 0.2, 0.02, 'window'), 0, 1.45, 0.2)));
  const g = gauge(0.08, 0.02);
  k.add('pressure-gauge', put(g.body, 0.26, 1.29, 0.21));
  const needle = k.add('pressure-gauge', g.needle, { role: 'moving', at: [0.26, 1.29, 0.21] });
  k.add('shut-off-valve', join(put(cyl(0.05, 0.05, 'warnRed'), -0.25, 1.25, 0.2, Math.PI / 2), put(box(0.16, 0.03, 0.02, 'warnRed'), -0.25, 1.24, 0.26)));
  k.lead('cabinet', 'in', [[0, 1, -0.3]], CBG);
  k.lead('hose', 'hose', [[0, 1.2, 0.2]]);
  k.add('nozzle', put(cyl(0.045, 0.2, 'stainless'), 0.53, 1.0, 0.05));
  k.add('earthing-clamp', tube([[-0.48, 1.1, 0.1], [-0.58, 0.9, 0.12], [-0.6, 0.6, 0.12], [-0.52, 0.5, 0.12]], 0.012, 'safety', { seg: 5 }));
  k.add('vent-pipe', join(rod([0.35, 1.85, -0.2], [0.35, 2.9, -0.2], 0.025, 'stainless'), put(cyl(0.05, 0.04, 'steelDark'), 0.35, 2.9, -0.2)));
  return k.finish({ cutFacing: 0.7, labelAnchor: [0, 2.6, 0], update: (f) => { needle.rotation.z = 2 - Math.min(1, f.sim.readings.cascadePressure / 300) * 4; } });
};

export const cascadeTruck: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('cab', cylinderTruck());
  const rack = cylinderRack(4.6, 1.55, 2.0, 3, 7, 0.12, CBG);
  k.add('cylinder-rack', join(put(rack.frame, 1.0, 0.94), put(rack.cylinders, 1.0, 0.94)));
  k.lead('fill-connection', 'fill', [[0, 1.2, -0.95]]);
  k.add('fill-connection', put(casing(0.3, 0.35, 0.12, 'safety', 0.02), 0, 1.03, -1.06));
  k.add('warning-plates', join(put(box(0.03, 0.35, 0.35, 'safety'), 3.38, 1.6, 0.6), put(box(0.35, 0.35, 0.03, 'safety'), 2.4, 1.7, 1.12)));
  return k.finish({ labelAnchor: [0.5, 3.0, 0] });
};
