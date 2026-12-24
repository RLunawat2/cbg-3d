/** Digestate section: pumps, screw press, stores, loading point. Part keys match src/data/content/explain/digestate.ts. */
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { auger, bar, beam, box, casing, coneRoof, cyl, disc, funnel, gableRoof, gearbox, handrail, heap, join, ladder, motor, platform, plinth, put, repeat, revolve, rod, wallRing } from '../parts';
import type { Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

const LIQUID = MEDIA['recycle-liquid'].colour as Paint;
const DIGESTATE = MEDIA.digestate.colour as Paint;

/** Rotary lobe pump with the pipes running straight through along z and the drive to the east. */
export const digestatePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('base', join(plinth(1.1, 0.08, 1.3), put(box(1.0, 0.16, 0.7, 'steelDark'), 0, 0.08)));
  k.add('pump-housing', put(casing(0.36, 0.64, 0.66, 'machine', 0.08), -0.26, 0.24), { shell: true });
  k.lead('pump-housing', 'in', [[0, 0.6, 0.62]], DIGESTATE);
  k.lead('pump-housing', 'out', [[0, 0.6, -0.62]], DIGESTATE);
  k.add('pump-housing', join(...[-1, 1].map((s) => bar([0, 0.6, s * 0.66], [-0.22, 0.56, s * 0.28], 0.26, 0.26, 'machine'))));
  const lobe = () => join(...[0, 1, 2].map((i) => put(disc(0.075, 0.24, 'rubber'), -0.12, 0.09 * Math.cos(i * 2.09), 0.09 * Math.sin(i * 2.09))), put(disc(0.07, 0.24, 'steelDark'), -0.12));
  const rotors = [0.7, 0.42].map((y) => k.add('rotors', lobe(), { role: 'inside', at: [-0.26, y, 0], explode: [-0.7, 0, 0] }));
  k.add('gearbox', put(gearbox(0.2, 0.5, 0.42), -0.08, 0.56), { explode: [0.3, 0, 0] });
  k.add('motor', put(motor(0.18, 0.36, 0.3).body, 0.13, 0.56, 0, 0, Math.PI, 0), { explode: [0.8, 0, 0] });
  return k.finish({ cutFacing: Math.PI, cutAngle: 2.4, cutCentre: [-0.2, 0, 0], update: (f) => { const s = f.dt * f.speed * SPIN.medium; rotors[0]!.rotation.x += s; rotors[1]!.rotation.x -= s; } });
};

/** Screw press on a high steel frame, so the fibre can fall and the liquid can drain by itself. */
export const separator: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { in: inlet, solids, liquid } = ctx.item.ports;
  const y = solids!.pos[1] + 0.75; // axis of the press
  const floor = liquid!.pos[1] - 0.3;
  k.add('frame', join(plinth(3.2, 0.1, 2.6), put(platform(3.0, 2.4, floor, 'e'), 0, 0.05), put(ladder(floor), 1.62, 0.05, 0, 0, Math.PI / 2, 0), repeat(box(0.14, y - floor - 0.4, 0.7, 'machineDark'), [[-0.6, floor, 0], [0.75, floor, 0]]),
    ...[-1.1, 1.1].flatMap((z) => [bar([-1.4, 0.2, z], [1.4, floor * 0.5, z], 0.06, 0.06, 'galvanised'), bar([1.4, floor * 0.5, z], [-1.4, floor - 0.2, z], 0.06, 0.06, 'galvanised'), bar([-1.45, floor * 0.5, z], [1.45, floor * 0.5, z], 0.09, 0.09, 'galvanised')])));
  k.add('housing', join(put(disc(0.42, 1.9, 'machine'), -1.0, y), ...[-1.0, -0.4, 0.2, 0.86].map((x) => put(disc(0.46, 0.05, 'machineDark'), x, y))), { shell: true });
  k.add('sieve', put(revolve([[0.33, 0], [0.33, 1.3]], 'galvanised'), -0.9, y, 0, 0, 0, -Math.PI / 2), { role: 'inside' });
  const screw = k.add('screw', auger(1.8, 0.3, 5, 'stainless'), { role: 'inside', at: [-1.05, y, 0], explode: [-1.6, 0, 0] });
  k.add('outlet-plate', join(put(disc(0.36, 0.06, 'safety'), -1.12, y), ...[-0.42, 0.42].map((z) => rod([-1.0, y, z], [-1.3, y, z], 0.025, 'steel')), put(casing(0.52, 0.95, 0.95, 'galvanised', 0.03), -1.24, solids!.pos[1] - 0.3)));
  k.lead('inlet-box', 'in', [[0, inlet!.pos[1], 0.4]], DIGESTATE);
  k.add('inlet-box', join(put(casing(0.85, 0.95, 0.85, 'machine', 0.04), 0.2, inlet!.pos[1] - 0.6), put(funnel(0.55, 0.55, 0.8, 0.8, 0.3, 'machine'), 0.2, inlet!.pos[1] - 0.88)), { explode: [0, 1.2, 0] });
  k.add('gearbox', put(gearbox(0.26, 0.6, 0.6), 0.9, y), { explode: [0.6, 0, 0] });
  k.add('motor', put(motor(0.18, 0.42, 0.2).body, 1.1, y + 0.02, 0, 0, Math.PI, 0), { explode: [1.2, 0, 0] });
  const out = liquid!.pos[1];
  k.add('liquid-outlet', put(funnel(0.25, 0.4, 1.5, 0.75, 0.55, 'galvanised'), -0.1, out + 0.2));
  k.lead('liquid-outlet', 'liquid', [[-0.1, out, 0], [-0.1, out + 0.35, 0]], DIGESTATE);
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 2.6,
    shapes: [{ kind: 'box', x: 0, y: floor + 1.5, z: 0, hx: 1.5, hy: 1.6, hz: 1.2 }, { kind: 'box', x: 0, y: floor / 2, z: 0, hx: 1.4, hy: floor / 2, hz: 1.1 }],
    update: (f) => { screw.rotation.x += f.dt * f.speed * SPIN.slow * 1.5; },
  });
};

export const solidsStore: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('push-walls', join(box(14, 0.1, 10, 'concrete'), put(box(14, 2.4, 0.3, 'concrete'), 0, 0.1, -4.85), ...[-1, 1].map((s) => put(box(0.3, 2.4, 9.8, 'concrete'), s * 6.85, 0.1, -0.1)), put(box(14.04, 0.1, 0.34, 'safety'), 0, 2.45, -4.85)));
  const cols: Vec3[] = [-6.8, 0, 6.8].flatMap((x): Vec3[] => [[x, 0, 4.75], [x, 0, -4.75]]);
  k.add('roof', join(repeat(box(0.2, 4.0, 0.2, 'galvanised'), cols), ...[-6.8, 0, 6.8].flatMap((x) => [beam([x, 3.95, -4.8], [x, 3.95, 4.8]), bar([x, 4, -4.8], [x, 4.9, 0], 0.1, 0.12, 'galvanised'), bar([x, 4, 4.8], [x, 4.9, 0], 0.1, 0.12, 'galvanised')])));
  const roof = gableRoof(14.4, 10.5, 0.9, 'roof');
  for (const g of [roof.south, roof.north, roof.gables]) k.add('roof', put(g, 0, 4.05), { shell: true });
  k.explode('roof', [0, 4, 0]);
  k.add('floor-drain', put(box(13, 0.03, 0.3, 'steelDark'), 0, 0.1, 4.6));
  const pile = k.add('fibre-heap', heap(11.5, 7.6, 1, 'fibre', 6), { role: 'always', at: [0.9, 0.1, -0.7] });
  k.add('inlet-chute', join(put(casing(0.7, 0.6, 0.7, 'galvanised', 0.03), 6.6, 3.15, 2), bar([6.4, 3.2, 2], [5.4, 2.6, 1.6], 0.5, 0.35, 'galvanised')));
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05,
    shapes: [{ kind: 'box', x: 0, y: 4.5, z: 0, hx: 7.2, hy: 0.5, hz: 5.2 }, { kind: 'box', x: 0, y: 1.2, z: -0.5, hx: 7, hy: 1.2, hz: 4.5 }],
    update: (f) => { pile.scale.y = 0.35 + 2.4 * Math.min(1, f.sim.readings.solidsStoreLevel / 100); },
  });
};

export const liquidTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2;
  k.add('floor', cyl(R + 0.3, 0.12, 'plinth'));
  k.add('wall', join(wallRing(R, 5.6, 0.25, 'concrete'), ...[1.4, 2.8, 4.2, 5.5].map((y) => put(revolve([[R, 0], [R + 0.05, 0.02], [R + 0.05, 0.12], [R, 0.14]], 'tankBand'), 0, y))), { shell: true });
  k.add('cover', put(coneRoof(R - 0.05, 0.75, 'membrane'), 0, 5.62), { shell: true, explode: [0, 4, 0] });
  k.add('vent', join(put(cyl(0.12, 0.5, 'galvanised'), 2.5, 6.1, 1.5), put(cyl(0.22, 0.08, 'steelDark', 0.05), 2.5, 6.6, 1.5)), { explode: [0, 4, 0] });
  k.add('floor', put(cyl(R - 0.25, 0.04, 'concreteDark'), 0, 0.12), { role: 'inside' });
  const liquid = k.liquid('liquid', R - 0.27, LIQUID, 0.16);
  k.add('ladder', join(put(ladder(5.6), 0, 0, R + 0.18), put(handrail([[-0.8, 5.65, 0], [0.8, 5.65, 0]]), 0, 0, R - 0.2)).rotateY(-0.75));
  k.lead('inlet-pipe', 'in', [[-R + 0.8, 2.6, 0]]);
  k.lead('recycle-outlet', 'recycle', [[-R + 0.8, 0.6, 0]]);
  k.lead('export-outlet', 'out', [[R - 0.8, 0.6, 0]]);
  k.lead('inlet-pipe', 'condensate', [[-4, 0.6, 6.2]]);
  return k.finish({ cutFacing: 0.7, cutAngle: 1.8, labelAnchor: [0, 7.2, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: 6 }], update: (f) => { liquid(0.2 + (Math.min(100, f.sim.readings.liquidTankLevel) / 100) * 5.2); } });
};

/** Upright in-line pump: straight pipe through the middle, motor on top. */
export const recyclePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('base', join(plinth(1.0, 0.1, 0.9), put(box(0.34, 0.26, 0.34, 'machineDark'), 0, 0.1)));
  k.add('pump-housing', put(revolve([[0, -0.17], [0.22, -0.17], [0.3, -0.08], [0.3, 0.08], [0.2, 0.19], [0, 0.19]], 'machine', { crease: 0.9 }), 0, 0.55), { shell: true });
  k.lead('pump-housing', 'in', [[0.2, 0.6, 0]], LIQUID);
  k.lead('pump-housing', 'out', [[-0.2, 0.6, 0]], LIQUID);
  const w = k.add('impeller', join(cyl(0.2, 0.04, 'stainless'), ...[0, 1, 2, 3, 4].map((i) => put(box(0.17, 0.07, 0.015, 'stainless'), 0.1, 0.03).rotateY(i * 1.257))), { role: 'inside', at: [0, 0.5, 0] });
  k.add('shaft-seal', put(cyl(0.07, 0.08, 'brass'), 0, 0.72), { role: 'inside' });
  k.add('motor', join(put(motor(0.16, 0.42, 0.16).body, 0, 0.92, 0, 0, 0, -Math.PI / 2), repeat(box(0.04, 0.22, 0.04, 'machineDark'), [[0.12, 0.72, 0], [-0.12, 0.72, 0], [0, 0.72, 0.12], [0, 0.72, -0.12]])), { explode: [0, 0.8, 0] });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.6, labelAnchor: [0, 1.7, 0], update: (f) => { w.rotation.y += f.dt * f.speed * SPIN.fast; } });
};

export const digestateLoading: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('standpipe', join(plinth(1.6, 0.1, 1.4), repeat(cyl(0.07, 0.9, 'safety'), [[0.4, 0.05, 0.6], [0.4, 0.05, -0.6]])));
  k.lead('standpipe', 'in', [[0, 0.6, 0], [0, 2.7, 0], [0.9, 2.7, 0], [0.9, 1.9, 0]], DIGESTATE);
  k.add('loading-valve', join(put(cyl(0.12, 0.22, 'machineDark'), 0, 1.4), rod([0, 1.5, 0], [0, 1.5, 0.28], 0.02, 'steel'), put(revolve([[0.12, 0], [0.15, 0], [0.15, 0.025], [0.12, 0.025], [0.12, 0]], 'warnRed'), 0, 1.5, 0.27, Math.PI / 2)));
  k.add('hose-coupling', put(cyl(0.09, 0.2, 'brass'), 0.9, 1.72));
  k.add('drip-tray', join(put(box(0.8, 0.06, 0.8, 'steel'), 0.9), put(box(0.8, 0.08, 0.04, 'steelDark'), 0.9, 0.05, 0.4), put(box(0.8, 0.08, 0.04, 'steelDark'), 0.9, 0.05, -0.4)));
  return k.finish({ labelAnchor: [0, 3.3, 0], shapes: [{ kind: 'box', x: 0.2, y: 1.45, z: 0, hx: 0.75, hy: 1.45, hz: 0.4 }] });
};
