/** Safety and utilities: flare, buildings, panels, fire water, detectors, stop buttons. Part keys match src/data/content/explain/safety.ts. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { box, cabinet, casing, coneRoof, cyl, flatTank, join, ladder, lamp, louvre, motor, plinth, post, put, repeat, revolve, rod, sightGlass, skid } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

/** Enclosed flare: a tall open-topped shroud with the burner inside, so little of the flame shows. */
export const flare: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const h = ctx.item.size[1];
  k.add('base', join(put(box(2.4, 0.2, 2.4, 'plinth'), 0, 0), repeat(box(0.16, 1.4, 0.16, 'steelDark'), [[0.62, 0.2, 0.3], [-0.62, 0.2, 0.3], [0.62, 0.2, -0.3], [-0.62, 0.2, -0.3]])));
  k.add('shroud', put(revolve([[0.72, 0], [0.76, 0], [0.76, h - 1.6], [0.72, h - 1.6], [0.72, 0]], 'galvanised'), 0, 1.6), { shell: true });
  k.add('shroud', join(...[1.6, 3.7, 5.8, h - 0.1].map((y) => put(revolve([[0.76, 0], [0.8, 0], [0.8, 0.08], [0.76, 0.08]], 'steelDark'), 0, y))), { shell: true });
  k.add('lining', put(revolve([[0.72, 0], [0.66, 0], [0.66, h - 1.9], [0.72, h - 1.9]].reverse() as Array<[number, number]>, 'concreteDark'), 0, 1.65), { role: 'inside', shell: true });
  k.add('air-inlets', join(...Array.from({ length: 8 }, (_, i) => put(put(louvre(0.36, 0.34), 0, 0, 0.77), 0, 1.7, 0, 0, (i * Math.PI) / 4, 0))));
  k.lead('gas-pipe', 'in', [[0, 1.2, 0], [0, 2.4, 0]]);
  k.add('burner', join(put(cyl(0.4, 0.12, 'steelDark'), 0, 2.4), repeat(cyl(0.06, 0.25, 'steel'), [0, 1, 2, 3, 4, 5].map((i): Vec3 => [0.28 * Math.cos(i * 1.047), 2.5, 0.28 * Math.sin(i * 1.047)]))), { role: 'inside' });
  k.add('pilot', join(rod([0.95, 0.9, 0.2], [0.95, 2.5, 0.2], 0.02, 'brass'), rod([0.95, 2.5, 0.2], [0.35, 2.7, 0.1], 0.02, 'brass')));
  k.add('igniter', put(casing(0.3, 0.42, 0.2, 'claddingDark', 0.02), 1.02, 0.7, 0.25));
  k.add('flame-sensor', rod([0.7, 3.4, -0.3], [1.0, 3.5, -0.42], 0.05, 'safety'));
  const fire = [new THREE.MeshLambertMaterial({ name: 'flame', color: 0xd08a4a, emissive: 0x6b3a16, transparent: true, opacity: 0.72, depthWrite: false }), new THREE.MeshLambertMaterial({ name: 'flame-core', color: 0xe0b36a, emissive: 0x7a5420, transparent: true, opacity: 0.8, depthWrite: false })];
  const shape = (r: number) => revolve([[0, 0], [r * 0.7, 0.04], [r, 0.22], [r * 0.82, 0.5], [r * 0.4, 0.82], [0, 1]], 'flame', { crease: 1.6 });
  const flames = [k.add('flame', shape(0.5), { role: 'always', at: [0, 2.7, 0], material: fire[0]! }), k.add('flame', shape(0.28), { role: 'always', at: [0, 2.7, 0], material: fire[1]! })];
  let size = 0;
  return k.finish({
    cutFacing: 0.8, cutAngle: 1.9, labelAnchor: [0, h + 1.2, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.8, h }],
    dispose: () => fire.forEach((m) => m.dispose()),
    update: (f) => {
      // Pilot flame always; the main flame grows with the gas flow and rises slowly, without flicker
      size += (Math.min(1, Math.sqrt(f.sim.readings.flareFlow / 400)) - size) * Math.min(1, f.dt * 1.5);
      const sway = 1 + 0.04 * Math.sin(f.time * 1.3);
      flames.forEach((m, i) => { const s = i ? 0.6 : 1; m.scale.set(0.25 + size * 0.95, (0.5 + size * 6.6) * s * sway, 0.25 + size * 0.95); });
    },
  });
};

const walls = (w: number, h: number, d: number): THREE.BufferGeometry => join(
  put(box(w, h, 0.18, 'wall'), 0, 0, d / 2 - 0.09), put(box(w, h, 0.18, 'wall'), 0, 0, -d / 2 + 0.09), put(box(0.18, h, d - 0.3, 'wall'), w / 2 - 0.09), put(box(0.18, h, d - 0.3, 'wall'), -w / 2 + 0.09),
  put(box(w + 0.03, 0.35, d + 0.03, 'wallDark'), 0, 0));
const windowAt = (x: number, y: number, z: number, w: number, h: number, turn = 0) => put(join(box(w + 0.12, h + 0.12, 0.05, 'trim'), put(box(w, h, 0.03, 'window'), 0, 0.06, 0.025), put(box(0.05, h, 0.05, 'trim'), 0, 0.06, 0.02)), x, y, z, 0, turn, 0);
const door = (x: number, z: number, turn = 0) => put(join(box(1.1, 2.2, 0.06, 'trim'), put(box(0.96, 2.1, 0.05, 'door'), 0, 0, 0.02), put(box(0.05, 0.05, 0.08, 'stainless'), 0.36, 1.05, 0.05)), x, 0.05, z, 0, turn, 0);

export const controlRoom: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [w, h, d] = ctx.item.size;
  k.add('building', box(w + 0.6, 0.1, d + 0.6, 'plinth'));
  k.add('building', put(walls(w, h - 0.35, d), 0, 0.05), { shell: true });
  k.add('building', join(put(box(w + 0.7, 0.16, d + 0.7, 'roof'), 0, h - 0.3), put(box(w + 0.5, 0.08, d + 0.5, 'claddingDark'), 0, h - 0.14)), { shell: true, explode: [0, 3, 0] });
  // Wide windows look north over the plant
  k.add('building', join(...[-3, 0.2, 3.2].map((x) => windowAt(x, 1.0, -d / 2, 2.4, 1.3, Math.PI)), windowAt(-w / 2, 1.0, 0.6, 1.8, 1.2, -Math.PI / 2), windowAt(1.6, 1.0, d / 2, 2.4, 1.2), door(-3.2, d / 2), door(w / 2, -1.6, Math.PI / 2)), { shell: true });
  k.add('building', join(put(casing(1.1, 0.7, 0.5, 'cladding', 0.03), 3.4, h - 0.06, 1), rod([-4, h - 0.06, -2], [-4, h + 1.6, -2], 0.03, 'steel')));
  k.add('operator-desk', join(put(box(6.4, 0.06, 0.8, 'timber'), 0.4, 0.8, -1.8), repeat(box(0.06, 0.8, 0.7, 'steelDark'), [[-2.7, 0.05, -1.8], [0.4, 0.05, -1.8], [3.5, 0.05, -1.8]]), ...[-1.4, 2].map((x) => join(put(box(0.5, 0.08, 0.5, 'motor'), x, 0.5, -0.9), put(box(0.5, 0.6, 0.07, 'motor'), x, 0.58, -0.66), put(cyl(0.05, 0.45, 'steelDark'), x, 0.05, -0.9)))), { role: 'inside' });
  k.add('screens', join(...[-2, -0.4, 1.2, 2.8].map((x) => join(put(box(1.2, 0.7, 0.05, 'steelDark'), x, 1.0, -1.98), put(box(1.1, 0.6, 0.02, 'window'), x, 1.05, -1.95), ...[0, 1, 2].map((i) => put(box(0.8 - i * 0.2, 0.04, 0.01, i === 1 ? 'lampGreen' : 'white'), x - 0.1 + i * 0.03, 1.2 + i * 0.13, -1.935))))), { role: 'inside' });
  k.add('alarm-list', put(box(1.6, 0.9, 0.05, 'claddingDark'), -4.86, 1.4, -1.6, 0, Math.PI / 2, 0), { role: 'inside' });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.6, cutCentre: [0, 0, -0.4], labelAnchor: [0, h + 0.8, 0] });
};

export const electricalPanel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [w, h, d] = ctx.item.size;
  k.add('building', box(w + 0.6, 0.1, d + 0.6, 'plinth'));
  k.add('building', put(walls(w, h - 0.3, d), 0, 0.05), { shell: true });
  k.add('building', put(box(w + 0.6, 0.18, d + 0.6, 'roof'), 0, h - 0.25), { shell: true, explode: [0, 3, 0] });
  k.add('ventilation', join(...[-2.6, 2.6].map((x) => put(louvre(1.3, 0.9), x, 1.9, d / 2 + 0.01)), put(louvre(1.6, 0.9), w / 2 + 0.01, 1.9, 0.9, 0, Math.PI / 2, 0)));
  k.add('building', join(door(-0.55, d / 2), door(0.58, d / 2), put(box(0.36, 0.36, 0.03, 'safety'), 1.5, 1.4, d / 2 + 0.02)), { shell: true });
  const row = [-3, -1.8, -0.6, 0.6, 1.8, 3];
  k.add('motor-starters', join(...row.slice(2).map((x) => put(cabinet(1.15, 2.2, 0.7, 'cladding'), x, 0.1, -1.7))), { role: 'inside' });
  k.add('main-breaker', put(cabinet(1.15, 2.2, 0.7, 'fire'), row[0]!, 0.1, -1.7), { role: 'inside' });
  k.add('feeder-breakers', put(cabinet(1.15, 2.2, 0.7, 'machine'), row[1]!, 0.1, -1.7), { role: 'inside' });
  k.add('busbars', join(...[0, 1, 2].map((i) => put(box(7, 0.05, 0.08, 'brass'), 0, 2.4 + i * 0.12, -1.7))), { role: 'inside' });
  k.add('cables', join(put(box(7, 0.08, 0.5, 'steelDark'), 0, 2.85, -1.7)), { role: 'inside' });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.7, cutCentre: [0, 0, -0.4], labelAnchor: [0, h + 0.6, 0] });
};

/** Wall cabinet inside the control room. */
export const esdPanel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('cabinet', put(casing(1.6, 1.9, 0.5, 'cladding', 0.03), 0, 0.1), { shell: true });
  k.add('stop-button', join(put(cyl(0.16, 0.03, 'safety'), 0, 1.15, 0.25, Math.PI / 2), put(cyl(0.09, 0.09, 'fire'), 0, 1.15, 0.27, Math.PI / 2)), { explode: [0, 0, 0.5] });
  k.add('indicator-lamps', join(...[-0.5, -0.25, 0, 0.25, 0.5].map((x) => put(lamp(0.045, 'lampGreen'), x, 1.65, 0.25))));
  k.add('reset-key', put(cyl(0.05, 0.05, 'brass'), 0.4, 1.15, 0.25, Math.PI / 2));
  k.add('siren', put(cyl(0.12, 0.2, 'warnRed'), 0.55, 2.0));
  k.add('logic-unit', put(box(0.9, 0.35, 0.2, 'machineDark'), 0, 1.35), { role: 'inside' });
  k.add('relays', put(box(0.9, 0.12, 0.2, 'safety'), 0, 0.95), { role: 'inside' });
  k.add('battery', put(box(0.7, 0.3, 0.25, 'steelDark'), 0, 0.25), { role: 'inside' });
  return k.finish({ enclosed: true, cutFacing: Math.PI / 2, labelAnchor: [0, 2.5, 0] });
};

export const fireWaterTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2 - 0.05;
  k.add('shell', join(cyl(R + 0.2, 0.1, 'plinth'), put(flatTank(R, 4.3, 'cladding', { rings: 3, band: 'claddingDark' }), 0, 0.1), put(revolve([[R, 0], [R + 0.02, 0], [R + 0.02, 0.6], [R, 0.6]], 'fire'), 0, 2.7)));
  k.add('shell', put(coneRoof(R, 0.45, 'claddingDark'), 0, 4.4));
  k.add('roof-vent', put(cyl(0.18, 0.35, 'steelDark'), 1.2, 4.7, 0.6));
  k.add('shell', put(ladder(4.4), 0, 0, R + 0.16).rotateY(-0.6));
  k.add('level-gauge', put(sightGlass(R, 0.5, 4), 0, 0, 0, 0, -1.2));
  k.lead('outlet-nozzle', 'out', [[R - 0.4, 0.6, 0]]);
  return k.finish({ labelAnchor: [0, 5.4, 0] });
};

export const firePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('base', join(plinth(3.2, 0.1, 2.2), put(skid(1.6, 1.7, 0.14), 0, 0.1, -0.1)));
  k.add('casing', join(put(revolve([[0, -0.24], [0.24, -0.24], [0.36, -0.12], [0.36, 0.12], [0.24, 0.24], [0, 0.24]], 'fire', { crease: 0.9 }), 0, 0.62, 0.05, Math.PI / 2), put(box(0.5, 0.25, 0.4, 'fire'), 0, 0.2, 0.05)), { shell: true });
  const w = k.add('impeller', join(put(cyl(0.25, 0.06, 'brass'), 0, 0, -0.03, Math.PI / 2), ...[0, 1, 2].map((i) => put(box(0.46, 0.03, 0.14, 'brass'), 0, -0.015).rotateZ((i * Math.PI) / 3))), { role: 'inside', at: [0, 0.62, 0.05] });
  k.lead('suction-pipe', 'in', [[-0.25, 0.6, 0]]);
  k.lead('outlet-pipe', 'out', [[0.25, 0.6, 0]]);
  k.add('non-return-valve', join(put(cyl(0.16, 0.24, 'fire'), 0.85, 0.6), put(cyl(0.18, 0.03, 'steel'), 0.85, 0.84)));
  k.add('motor', put(motor(0.27, 0.62, 0.42).body, 0, 0.62, -0.38, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.7] });
  k.add('coupling', put(cyl(0.1, 0.16, 'steelDark'), 0, 0.62, -0.38, Math.PI / 2));
  k.add('control-box', put(cabinet(0.7, 1.3, 0.3, 'fire'), 1.05, 0.1, -0.75));
  k.add('pressure-switch', put(casing(0.1, 0.14, 0.1, 'machine', 0.01), 0.55, 0.78));
  // Open shelter
  k.add('shelter', join(repeat(box(0.08, 2.2, 0.08, 'galvanised'), [[1.42, 0.1, 0.92], [-1.42, 0.1, 0.92], [1.42, 0.1, -0.92], [-1.42, 0.1, -0.92]]), put(box(3.1, 0.07, 2.2, 'roof'), 0, 2.32)), { shell: true, explode: [0, 1.4, 0] });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.8, labelAnchor: [0, 2.8, 0], update: (f) => { w.rotation.z += f.dt * f.speed * SPIN.fast; } });
};

export const hydrant: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('barrel', join(put(box(0.9, 0.08, 0.9, 'plinth'), 0, 0), revolve([[0.2, 0.06], [0.2, 0.14], [0.11, 0.16], [0.11, 0.86], [0.15, 0.9], [0.15, 0.98], [0.06, 1.08], [0, 1.09]], 'fire', { crease: 0.8 })));
  k.add('hose-outlets', join(...[-1, 1].map((s) => join(rod([0, 0.72, 0], [s * 0.2, 0.72, 0], 0.055, 'fire'), rod([s * 0.2, 0.72, 0], [s * 0.26, 0.72, 0], 0.07, 'brass')))));
  k.add('valve-wheel', put(cyl(0.09, 0.04, 'safety'), 0, 1.1));
  if (ctx.item.id === 'hydrant-dispatch') k.add('impact-posts', repeat(cyl(0.06, 0.9, 'safety'), [[0.6, 0, 0.5], [-0.6, 0, 0.5]]));
  return k.finish({ labelAnchor: [0, 1.6, 0] });
};

export const gasDetector: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const h = ctx.item.size[1];
  k.add('post', join(put(box(0.45, 0.06, 0.45, 'plinth'), 0, 0), put(post(h - 0.1, 0.035), 0, 0.04)));
  k.add('sensor-head', join(put(casing(0.2, 0.2, 0.14, 'safety', 0.03), 0, h - 0.5, 0.09), put(cyl(0.05, 0.08, 'stainless'), 0, h - 0.58, 0.09)));
  k.add('rain-shield', put(box(0.3, 0.02, 0.26, 'steel'), 0, h - 0.27, 0.09));
  k.add('junction-box', put(casing(0.16, 0.2, 0.1, 'claddingDark', 0.01), 0, 1.2, 0.07));
  k.add('cable', rod([0.05, 0.1, 0.02], [0.05, h - 0.5, 0.05], 0.012, 'steelDark', 5));
  k.alias('sensor-head', 'mesh', 'horn');
  const low = k.add('warning-lamp', put(cyl(0.05, 0.1, 'lampGreen'), 0, h - 0.06), { role: 'moving' });
  const high = k.add('warning-lamp', put(cyl(0.065, 0.13, 'lampRed'), 0, h - 0.07), { role: 'moving' });
  high.visible = false;
  return k.finish({ labelAnchor: [0, h + 0.3, 0], update: (f) => { high.visible = (f.sim.state.lel[ctx.item.id] ?? 0) >= 20; low.visible = !high.visible; } });
};

export const stopButton: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('post', join(put(box(0.4, 0.06, 0.4, 'plinth'), 0, 0), put(post(1.1, 0.035), 0, 0.04)));
  k.add('button', join(put(casing(0.26, 0.3, 0.14, 'safety', 0.02), 0, 1.0, 0.05), put(cyl(0.05, 0.04, 'steelDark'), 0, 1.15, 0.12, Math.PI / 2), put(cyl(0.075, 0.035, 'fire'), 0, 1.15, 0.155, Math.PI / 2)));
  k.add('cover', put(box(0.32, 0.03, 0.26, 'steel'), 0, 1.33, 0.08));
  k.add('sign', put(box(0.3, 0.2, 0.02, 'fire'), 0, 1.4));
  k.add('status-lamp', put(cyl(0.03, 0.06, 'lampGreen'), 0.12, 1.3, 0.02));
  k.alias('sign', 'picture-sign');
  return k.finish({ labelAnchor: [0, 1.9, 0] });
};
