/** Digestion section: boiler, pumps, blower, gas holder. The digesters and what is in them are in digester.ts. */
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { MAT, blower, boltCircle, box, casing, cyl, disc, domeProfile, follower, impeller, isHigh, join, lyingVessel, mix, motor, plinth, put, repeat, revolve, rod, saddle, skid, tube, wallRing } from '../parts';
import type { Geo, Paint } from '../parts';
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

/** Round housing with a clear front, lying along +x: ring, back plate and pane, so the wheel inside can be seen turning. */
const clearHousing = (k: Kit, key: string, R: number, w: number, set: (g: Geo) => Geo): void => {
  k.add(key, set(join(put(wallRing(R, w, R * 0.09, 'machine'), 0, -w / 2), put(cyl(R, 0.02, 'machineDark'), 0, -w / 2), put(boltCircle(R * 0.95, w / 2, 8, 0.008), 0, 0), put(wallRing(R * 1.05, 0.02, R * 0.16, 'machine'), 0, w / 2 - 0.02))));
  k.add(key, set(put(cyl(R * 0.92, 0.01, 'white'), 0, w / 2 - 0.015)), { material: MAT.glass });
};

/** Centrifugal pump: water enters in the middle of the wheel at +x and is thrown out through the top. */
export const smallPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [l, h, w] = ctx.item.size;
  const axis = h * 0.5;
  const R = Math.min(axis - 0.1, w * 0.38);
  const x = l * 0.26;
  const deep = R * 0.62;
  const m = motor(R * 0.7, l * 0.4, axis - 0.1);
  k.add('base', join(skid(l * 0.96, w * 0.8, 0.1), put(box(R * 0.4, axis - R * 0.8 - 0.1, R * 1.2, 'machineDark'), x, 0.1)));
  k.add('motor', put(m.body, -l * 0.04, axis), { explode: [-0.5, 0, 0] });
  const housing = ctx.item.parentId === 'boiler' ? 'pump-housing' : 'casing';
  clearHousing(k, housing, R, deep, (g) => put(g, x, axis, 0, 0, 0, -Math.PI / 2));
  // Suction in the middle of the pane, discharge up from the rim
  k.add(housing, join(rod([x + deep / 2 - 0.02, axis, 0], [l * 0.5, axis, 0], 0.042, 'machine'), rod([x, axis + R * 0.9, 0], [x, axis + R + 0.05, 0], 0.045, 'machine')));
  k.add('shaft-seal', join(put(disc(0.05, 0.03, 'brass'), x - deep / 2 - 0.035, axis), put(disc(0.035, 0.02, 'safety'), x - deep / 2 - 0.055, axis)));
  const wheel = k.add('impeller', join(put(m.shaft, -(x + l * 0.04)), impeller(R * 0.8, deep * 0.6).rotateY(Math.PI / 2)), { role: 'moving', at: [x, axis, 0] });
  return k.finish({ update: (f) => { wheel.rotation.x += f.dt * f.speed * SPIN.fast; } });
};

/** Small air blower with a flap in its outlet that only opens while air is pushed through. */
export const airDosingBlower: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [axis, R, z] = [0.52, 0.27, 0.16];
  k.add('base', join(plinth(1.3, 0.06, 1.1), put(skid(1.1, 0.9, 0.1), 0, 0.06), put(box(0.24, 0.16, 0.2, 'machineDark'), -0.1, 0.14, z)));
  clearHousing(k, 'blower-housing', R, 0.2, (g) => put(g, -0.1, axis, z, Math.PI / 2));
  k.add('motor', put(motor(0.14, 0.34, axis - 0.16).body, -0.1, axis, z - 0.14, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.6] });
  const wheel = k.add('impeller', impeller(R * 0.8, 0.12), { role: 'moving', at: [-0.1, axis, z] });
  k.add('blower-housing', rod([-0.1, 0.7, z], [0.18, 0.7, z], 0.04, 'machine'));
  k.lead('outlet', 'out', [[0.5, 0.7, 0], [0.5, 0.7, z], [0.38, 0.7, z]], MEDIA.air.colour as Paint);
  // Clear piece of pipe with the flap inside
  k.add('non-return-flap', join(...[0.18, 0.36].map((x) => put(disc(0.075, 0.02, 'steelDark'), x, 0.7, z)), rod([0.23, 0.745, z - 0.05], [0.23, 0.745, z + 0.05], 0.008, 'steelDark', 6)));
  k.add('non-return-flap', rod([0.2, 0.7, z], [0.36, 0.7, z], 0.056, 'white'), { material: MAT.glass });
  const flap = k.add('non-return-flap', put(disc(0.044, 0.01, 'safety'), 0, -0.046), { role: 'moving', at: [0.23, 0.745, z] });
  // Filter beside the wheel: air goes in at its middle
  k.add('air-filter', join(rod([-0.1, axis, z + 0.1], [-0.1, axis, z + 0.24], 0.04, 'steel'), put(cyl(0.11, 0.2, 'claddingDark'), -0.1, axis, z + 0.24, Math.PI / 2), ...[0.27, 0.32, 0.37, 0.42].map((q) => put(cyl(0.12, 0.012, 'steelDark'), -0.1, axis, z + q, Math.PI / 2))));
  const open = follower(3);
  return k.finish({ update: (f) => { wheel.rotation.z -= f.dt * f.speed * SPIN.fast; flap.rotation.z = 1.25 * open(f.speed > 0.01 ? 1 : 0, f.dt); } });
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
