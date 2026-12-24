/** Digestion section: boiler, pumps, blower, gas holder. The digesters and what is in them are in digester.ts. */
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { blower, box, casing, centrifugalPump, cyl, disc, domeProfile, isHigh, join, lyingVessel, mix, plinth, put, repeat, revolve, rod, saddle, skid, tube, wallRing } from '../parts';
import type { Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

export const boiler: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [y, z] = [1.62, 0.55];
  k.add('base', join(plinth(6, 0.12, 4), put(skid(4.6, 2, 0.18), -0.5, 0.12, z), put(saddle(1.02, y - 0.3), -1.9, 0.3, z), put(saddle(1.02, y - 0.3), 0.9, 0.3, z)));
  k.add('shell', put(lyingVessel(1.05, 4.4, 'cladding'), -0.5, y, z), { shell: true });
  k.add('shell', join(...[-2, -0.5, 1].map((x) => put(revolve([[1.055, 0], [1.075, 0], [1.075, 0.06], [1.055, 0.06]], 'claddingDark'), x, y, z, 0, 0, -Math.PI / 2))), { shell: true });
  k.add('smoke-tubes', repeat(put(cyl(0.06, 3.4, 'fire'), 1.2, 0, 0, 0, 0, Math.PI / 2), Array.from({ length: 12 }, (_, i): Vec3 => { const a = (i * Math.PI) / 6; return [0, y + 0.7 * Math.cos(a), z + 0.7 * Math.sin(a)]; })), { role: 'inside' });
  k.add('fire-tube', put(cyl(0.38, 3.5, 'steelDark'), 1.3, y, z, 0, 0, Math.PI / 2), { role: 'inside' });
  k.add('burner', join(put(disc(0.42, 0.28, 'machineDark'), 1.72, y, z), put(casing(0.6, 0.62, 0.6, 'fire', 0.05), 2.2, y - 0.31, z), put(disc(0.16, 0.3, 'motor'), 2.45, y, z)), { explode: [1.4, 0, 0] });
  k.lead('fuel-train', 'fuel', [[2.25, 2.5, 0], [2.25, 1.75, 0], [2.25, 1.75, 0.3]]);
  k.add('chimney', join(put(cyl(0.2, 3.3, 'galvanised'), -2.2, 2.4, z), put(revolve([[0.34, 0], [0.34, 0.02], [0.05, 0.16], [0, 0.16]], 'steelDark'), -2.2, 5.85, z), repeat(rod([0, 0, 0], [0, 0.2, 0], 0.012, 'steel', 5), [[-2.02, 5.68, z], [-2.38, 5.68, z]]), put(cyl(0.28, 0.12, 'steelDark'), -2.2, 2.5, z)), { explode: [0, 2, 0] });
  // Flow and return headers along the north side feed the four pipes
  for (const name of ['supply1', 'return1', 'supply2', 'return2']) k.lead('headers', name, [[ctx.item.ports[name]!.pos[0], 1.2, -1.55], [ctx.item.ports[name]!.pos[0], name.startsWith('s') ? 1.5 : 0.8, -1.55]]);
  const [hot, cool]: [Paint, Paint] = [MEDIA['hot-water-supply'].colour as Paint, MEDIA['hot-water-return'].colour as Paint];
  k.add('headers', join(rod([-2.7, 1.55, -1.55], [2.7, 1.55, -1.55], 0.075, hot), rod([-2.7, 0.75, -1.55], [2.7, 0.75, -1.55], 0.075, cool), rod([-1.2, 1.55, -1.55], [-1.2, 1.7, -0.3], 0.07, hot), rod([-0.4, 0.75, -1.55], [-0.4, 1.1, -0.2], 0.07, cool), repeat(box(0.07, 1.5, 0.07, 'galvanised'), [[-2.65, 0.1, -1.55], [0.4, 0.1, -1.55], [2.65, 0.1, -1.55]])));
  k.add('control-box', put(casing(0.7, 1.1, 0.3, 'claddingDark', 0.02), -0.4, 0.3, z + 1.25));
  return k.finish({ cutFacing: 1.2, labelAnchor: [0, 3.6, 0], shapes: [{ kind: 'box', x: -0.4, y: 1.5, z: z + 0.1, hx: 2.8, hy: 1.4, hz: 1.2 }, { kind: 'cyl', x: -2.2, y: 2.4, z, r: 0.3, h: 3.6 }, { kind: 'box', x: 0, y: 1.1, z: -1.55, hx: 2.8, hy: 0.6, hz: 0.25 }] });
};

export const smallPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [l, h, d] = ctx.item.size;
  const p = centrifugalPump(l, d, h * 0.5);
  k.add('base', p.base);
  k.add('pump-housing', p.casing, { shell: true });
  k.add('pump-housing', put(cyl(0.05, h * 0.4, 'steel'), l * 0.26, h * 0.6));
  k.add('motor', p.motor, { explode: [-0.5, 0, 0] });
  k.parts.casing = k.part('pump-housing');
  const s = k.add('impeller', join(p.shaft, put(disc(h * 0.22, 0.05, 'stainless'), l * 0.27)), { role: 'moving', at: p.shaftAt });
  return k.finish({ update: (f) => { s.rotation.x += f.dt * f.speed * SPIN.fast; } });
};

export const airDosingBlower: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const b = blower(1.2, 1, 0.5, 0.34, 'machine');
  k.add('base', b.base);
  k.add('blower-housing', b.casing, { shell: true });
  k.add('motor', b.motor, { explode: [0, 0, -0.6] });
  const w = k.add('impeller', b.impeller, { role: 'inside', at: b.impellerAt });
  k.lead('outlet', 'out', [[0.15, 0.7, 0], [0.15, 0.7, 0.16]]);
  k.add('air-filter', join(put(cyl(0.13, 0.26, 'claddingDark'), -0.32, 0.74, 0.16), put(cyl(0.16, 0.03, 'steelDark'), -0.32, 1.0, 0.16), rod([-0.32, 0.5, 0.16], [-0.32, 0.76, 0.16], 0.04, 'steel')));
  return k.finish({ cutFacing: Math.PI / 2, update: (f) => { w.rotation.z -= f.dt * f.speed * SPIN.fast; } });
};

export const gasHolder: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2;
  const cy = 4.2; // centre of the ball: its top is just under the level meter
  k.add('base-ring', join(wallRing(R, 0.95, 1.1, 'concrete'), cyl(R + 0.35, 0.1, 'plinth'), put(revolve([[R - 0.95, 0], [R - 0.55, 0], [R - 0.55, 0.12], [R - 0.95, 0.12]], 'steelDark'), 0, 0.95)));
  const lower = Math.sqrt(R * R - (cy - 0.6) ** 2) - 0.05;
  const ballFrom = (r: number, y0: number, steps: number): Array<[number, number]> => { const a0 = Math.acos((y0 - cy) / r); return Array.from({ length: steps + 1 }, (_, i) => { const a = a0 * (1 - i / steps); return [r * Math.sin(a), cy + r * Math.cos(a)]; }); };
  k.add('outer-membrane', revolve(ballFrom(R - 0.02, 0.6, isHigh() ? 28 : 14), mix('membraneInner', 'white', 0.55), { crease: 1.2, seg: isHigh() ? 72 : 36 }), { shell: true, explode: [0, 9, 0] });
  // Weld seams show the curve of the fabric
  if (isHigh()) k.add('outer-membrane', join(...Array.from({ length: 16 }, (_, i) => put(tube(ballFrom(R - 0.01, 0.6, 28).map(([r, y]): Vec3 => [r, y, 0]), 0.03, mix('membraneInner', 'tankBand', 0.35), { seg: 4, open: true }), 0, 0, 0, 0, (i * Math.PI) / 8))), { shell: true, explode: [0, 9, 0] });
  // Inner bag: rises and falls with the gas stored
  const bag = k.add('inner-membrane', revolve(domeProfile(lower - 0.3, 1, 0, 14), 'membraneInner', { crease: 1.4 }), { role: 'inside', at: [0, 0.65, 0] });
  k.add('floor-membrane', put(cyl(lower, 0.06, 'concreteDark'), 0, 0.55), { role: 'inside' });
  k.nozzles('gas-pipes', 1.2);
  const blow = blower(1.5, 1.2, 0.6, 0.42);
  k.add('support-fan', put(join(blow.base, blow.casing, blow.motor, rod([0.2, 0.75, 0.2], [2.0, 1.4, 0.2], 0.12, 'galvanised'), box(2.2, 0.08, 1.8, 'plinth')), -8.0, 0, 6.6, 0, 0.75, 0));
  // Level board on the south-west side: the pointer follows the bag
  const board = k.part('level-board');
  board.rotation.y = -Math.PI / 2 - 0.55;
  k.add('level-board', join(rod([-0.35, 0, 0], [-0.35, 5.6, 0], 0.07, 'galvanised'), rod([0.35, 0, 0], [0.35, 5.6, 0], 0.07, 'galvanised'), put(box(1.0, 4.6, 0.06, 'white'), 0, 1.0), ...Array.from({ length: 11 }, (_, i) => put(box(i % 5 ? 0.3 : 0.6, 0.05, 0.02, 'steelDark'), i % 5 ? -0.3 : -0.15, 1.18 + i * 0.42, 0.045))), { at: [0, 0, R + 0.9] });
  const pointer = k.add('level-board', join(put(box(0.95, 0.14, 0.05, 'warnRed'), 0, -0.07), put(box(0.2, 0.3, 0.06, 'warnRed'), 0.4, -0.15)), { role: 'always', at: [0, 3, R + 0.96] });
  return k.finish({
    cutFacing: 1.15, cutAngle: 1.9, labelAnchor: [0, cy + R + 1.2, 0],
    shapes: [{ kind: 'ball', x: 0, y: cy, z: 0, r: R, minY: 0.6 }, { kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: 0.95 }],
    update: (f) => { const l = f.sim.readings.holderLevel / 100; bag.scale.y = 0.4 + l * (cy + R - 2); pointer.position.y = 1.2 + l * 4.2; },
  });
};
