/** Things fitted to tanks: valves that protect a soft roof, and sensors that reach through a wall or roof. */
import * as THREE from 'three';
import { getItem } from '../../data/equipment';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { MAT, aim, ball, boltCircle, box, casing, cyl, follower, gauge, hoop, join, lay, mix, polar, put, revolve, rod, sheet, transmitter, tube } from '../parts';
import type { Geo, Paint } from '../parts';
import { bagHeight } from './digestion';
import { Kit } from './kit';
import { puffs } from './stream';
import type { MachineBuilder } from './types';

type Outline = ReadonlyArray<readonly [number, number]>;
const slab = (x0: number, y0: number, x1: number, y1: number, paint: Paint): Geo => sheet([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], paint);

/** Two weighted discs in one body: the big one lifts to let gas out under the rain cap, the small one lifts to let air in from below. */
export const breather: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const s = ctx.item.size[1] / 1.2; // drawn for a valve 1.2 m high
  const scaled = (g: Geo): Geo => g.scale(s, s, s);
  const add = (key: string, g: Geo, o: Parameters<Kit['add']>[2] = {}) => k.add(key, scaled(g), o);
  const cut = mix('machine', 'white', 0.55);
  // Body: neck, chamber and the plate that carries the big seat
  const wall: Outline = [[0.15, 0.05], [0.15, 0.3], [0.3, 0.38], [0.3, 0.64], [0.17, 0.64], [0.17, 0.61], [0.27, 0.61], [0.27, 0.4], [0.12, 0.32], [0.12, 0.05]];
  const side: Outline = [[0.17, 0.3], [0.17, 0.64], [0, 0.64], [0, 0.61], [0.145, 0.61], [0.145, 0.36], [0.1, 0.36], [0.1, 0.3], [0.17, 0.3]];
  const [ax, ay] = [0.62, 0.5]; // axis of the air inlet, and height of the duct to it
  add('housing', join(
    revolve([...wall, wall[0]!], 'machine'), put(revolve(side, 'machine'), ax),
    put(revolve([[0.09, 0], [0.09, 0.19]], 'machine'), 0.28, ay, 0, 0, 0, -Math.PI / 2), put(hoop(0.3, 0.016, 'machineDark'), 0, 0.6),
  ), { shell: true });
  const [right, left] = k.edges('housing');
  add('housing', join(
    sheet([[0.15, 0.05], [0.15, 0.3], [0.3, 0.38], [0.3, 0.41], [0.27, 0.41], [0.27, 0.4], [0.12, 0.32], [0.12, 0.05]], cut), sheet([[0.27, 0.59], [0.3, 0.59], [0.3, 0.64], [0.17, 0.64], [0.17, 0.61], [0.27, 0.61]], cut),
    slab(0.3, 0.585, 0.46, 0.605, cut), slab(0.3, 0.395, 0.46, 0.415, cut), slab(ax - 0.17, 0.3, ax - 0.145, 0.4, cut), slab(ax - 0.17, 0.6, ax + 0.17, 0.64, cut), slab(ax + 0.145, 0.3, ax + 0.17, 0.6, cut),
    slab(ax - 0.145, 0.3, ax - 0.1, 0.36, cut), slab(ax + 0.1, 0.3, ax + 0.145, 0.36, cut),
  ), { role: 'inside', material: MAT.shell, to: right });
  add('housing', sheet(wall, cut), { role: 'inside', material: MAT.shell, to: left });
  add('roof-flange', join(cyl(0.29, 0.05, 'steel'), put(cyl(0.2, 0.28, 'steel'), 0, -0.27), boltCircle(0.23, 0.05, 8, 0.02)));
  const seat = (r: number, y: number, x = 0): Geo => put(revolve([[r, 0], [r + 0.035, 0], [r + 0.025, 0.028], [r + 0.008, 0.028], [r, 0]], 'brass'), x, y);
  add('seats', join(seat(0.165, 0.64), seat(0.095, 0.36, ax)));
  // Seen from outside through the open ring under the cap
  const plate = (r: number): Geo => join(cyl(r, 0.02, 'stainless'), put(cyl(r * 0.45, 0.03, 'stainless', r * 0.2), 0, 0.02));
  const disc = add('pressure-disc', join(plate(0.215), rod([0, -0.24, 0], [0, 0.26, 0], 0.014, 'stainless', 8)), { role: 'moving', at: [0, 0.669 * s, 0] });
  const weights = add('disc-weights', join(...[0, 1, 2].map((i) => put(cyl(0.15 - i * 0.012, 0.036, i % 2 ? 'steelDark' : 'castIron'), 0, 0.05 + i * 0.041))), { role: 'moving', at: [0, 0.669 * s, 0] });
  const inlet = add('vacuum-disc', join(plate(0.13), put(cyl(0.08, 0.035, 'castIron'), 0, 0.045), rod([0, -0.1, 0], [0, 0.17, 0], 0.011, 'stainless', 8)), { role: 'inside', at: [ax * s, 0.389 * s, 0] });
  add('housing', put(join(...[0, 1, 2].map((i) => rod([-0.1, 0, 0], [0.1, 0, 0], 0.006, 'steelDark', 5).rotateY((i * Math.PI) / 3))), ax, 0.31));
  add('vent-outlet', join(...[0, 1, 2, 3].map((i) => put(box(0.03, 0.33, 0.03, 'machineDark'), 0.28 * Math.cos(0.785 + i * 1.571), 0.64, 0.28 * Math.sin(0.785 + i * 1.571))), put(hoop(0.28, 0.015, 'machineDark'), 0, 0.95), put(box(0.54, 0.02, 0.03, 'machineDark'), 0, 0.93)));
  add('rain-cap', join(put(revolve([[0.4, 0], [0.42, 0], [0.42, 0.035], [0.12, 0.17], [0, 0.18]], 'safety', { crease: 0.5 }), 0, 0.97), put(revolve([[0, 0.17], [0.12, 0.16], [0.4, 0.03]], 'safety'), 0, 0.965)));
  if (ctx.item.id === 'pvrv-holder') k.add('connecting-pipe', join(rod([0, 0.12, 0], [1.3, 0.12, -1.7], 0.1, 'steel'), put(box(0.14, 0.5, 0.14, 'galvanised'), 0, -0.5), put(box(0.5, 0.1, 0.5, 'plinth'), 0, -0.5)));
  for (const [key, up] of [['rain-cap', 1.15], ['vent-outlet', 0.85], ['disc-weights', 0.62], ['pressure-disc', 0.38], ['seats', 0.16]] as const) k.explode(key, [0, up * s, 0]);
  k.explode('vacuum-disc', [0.55 * s, 0, 0]);
  // Fixed to the discs themselves, so the names lift with them
  k.label('pressure-disc', [0.08 * s, 0.011 * s, 0.2 * s], disc); k.label('disc-weights', [-0.05 * s, 0.111 * s, 0.14 * s], weights); k.label('vacuum-disc', [0, 0.011 * s, 0.13 * s], inlet);
  for (const [key, x, y, z] of [['housing', -0.29, 0.5, 0], ['seats', -0.12, 0.655, 0.15], ['vent-outlet', 0.21, 0.85, 0.21], ['rain-cap', 0.1, 1.05, 0.3], ['roof-flange', 0.2, 0.04, 0.2]] as const) k.label(key, [x * s, y * s, z * s]);

  const vent = puffs(k, 'vent-outlet', [0, 0.9 * s, 0], { count: 22, paint: mix(MEDIA['raw-biogas'].colour as Paint, 'white', 0.35), from: 0.36 * s, out: 0.9 * s, rise: 3.4 * s, size: [0.08 * s, 0.26 * s] });
  const [lift, suck] = [follower(2), follower(2)];
  return k.finish({
    // Nearly half is cut away, along the line through both discs
    cutFacing: 1.52, cutAngle: 3.04, shapes: [{ kind: 'box', x: 0.19 * s, y: 0.58 * s, z: 0, hx: 0.61 * s, hy: 0.58 * s, hz: 0.42 * s }], labelAnchor: [0, 1.55 * s, 0], dispose: () => vent.material.dispose(),
    update: (f) => {
      const { state } = f.sim;
      const pressure = ctx.item.id === 'pvrv-holder' ? state.holderPressure : ctx.item.id === 'pvrv-primary' ? state.d1.pressure : state.d2.pressure;
      const up = lift(f.open, f.dt);
      disc.position.y = weights.position.y = (0.669 + 0.075 * up) * s;
      inlet.position.y = (0.389 + 0.05 * suck(pressure < -2.9 ? 1 : 0, f.dt)) * s;
      vent.update(f.open, f);
    },
  });
};

/** Temperature or pH sensor through a tank wall. */
const wallSensor: MachineBuilder = (ctx) => {
  const { item } = ctx;
  const k = new Kit(ctx);
  const tank = getItem(item.parentId!);
  const [dx, dz] = [item.position[0] - tank.position[0], item.position[2] - tank.position[2]];
  const r = Math.hypot(dx, dz);
  const off = tank.size[0] / 2 - r;
  // Inner frame: x points outward and is 0 at the outer face of the wall
  const frame = new THREE.Group();
  frame.rotation.y = -Math.atan2(dz, dx);
  frame.position.set((off * dx) / r, item.size[1] / 2, (off * dz) / r);
  k.group.add(frame);
  k.root = frame;
  const collar = join(rod([-0.8, 0, 0], [0.03, 0, 0], 0.085, 'galvanised'), rod([0.02, 0, 0], [0.06, 0, 0], 0.17, 'steelDark'), put(boltCircle(0.13, 0, 6, 0.016), 0.06, 0, 0, 0, 0, -Math.PI / 2));
  if (item.id.startsWith('ph-')) {
    k.add('retractable-holder', join(collar, rod([0.06, 0, 0], [0.2, 0, 0], 0.075, 'machine'), put(ball(0.1, 'machine', 14), 0.16), rod([0.16, 0, 0], [0.16, 0.2, 0], 0.014, 'stainless', 6), put(box(0.2, 0.025, 0.035, 'safety'), 0.08, 0.19),
      rod([0.24, 0, 0], [0.56, 0, 0], 0.06, 'steel'), ...[0.3, 0.54].map((x) => rod([x, 0, 0], [x + 0.03, 0, 0], 0.09, 'steelDark')), rod([-1.2, 0, 0], [-0.75, 0, 0], 0.055, 'stainless')));
    k.add('probe-body', join(rod([-1.55, 0, 0], [0.74, 0, 0], 0.032, 'safety'), rod([0.7, 0, 0], [0.76, 0, 0], 0.06, 'steelDark')));
    k.add('glass-tip', join(put(ball(0.05, 'water', 14), -1.6), ...[0, 1, 2].map((i) => { const a = i * 2.09; return rod([-1.56, 0.055 * Math.cos(a), 0.055 * Math.sin(a)], [-1.7, 0.045 * Math.cos(a), 0.045 * Math.sin(a)], 0.008, 'stainless', 5); })), { role: 'inside' });
    k.add('transmitter', join(put(casing(0.24, 0.3, 0.12, 'machine', 0.02), 0.34, 0.26, 0), put(box(0.16, 0.1, 0.01, 'white'), 0.34, 0.41, 0.063), rod([0.34, 0.06, 0], [0.34, 0.28, 0], 0.02, 'steel', 6), tube([[0.76, 0, 0], [0.84, 0.04, 0], [0.82, 0.2, 0], [0.5, 0.33, 0], [0.45, 0.33, 0]], 0.014, 'rubber', { seg: 6 })));
    k.label('glass-tip', [-1.62, 0.05, 0]); k.label('probe-body', [-1.4, 0.03, 0]); k.label('retractable-holder', [0.12, 0.06, 0]); k.label('transmitter', [0.34, 0.56, 0]);
  } else {
    // The end in the slurry is drawn see-through, so the sensor rod inside can be seen
    k.add('pocket', join(collar, rod([-1.05, 0, 0], [-0.75, 0, 0], 0.06, 'stainless'), rod([0.05, 0, 0], [0.2, 0, 0], 0.05, 'stainless')));
    k.add('pocket', join(rod([-1.85, 0, 0], [-1.05, 0, 0], 0.06, 'stainless'), put(ball(0.06, 'stainless', 12), -1.85)), { role: 'inside', material: MAT.glass });
    k.add('sensor-rod', join(rod([-1.7, 0, 0], [0.3, 0, 0], 0.02, 'steelDark', 8), rod([-1.84, 0, 0], [-1.62, 0, 0], 0.028, 'brass', 8)), { role: 'inside' });
    k.add('connection-head', put(transmitter(0.36), 0.28, -0.03));
    k.label('pocket', [-1.15, 0.06, 0]); k.label('sensor-rod', [-1.72, 0.03, 0]); k.label('connection-head', [0.28, 0.34, 0]);
  }
  return k.finish({ through: true, labelAnchor: [0, 0.8, 0] });
};

/** Level or pressure instrument standing on a tank roof, with what hangs below it. */
const roofSensor: MachineBuilder = (ctx) => {
  const { item } = ctx;
  const k = new Kit(ctx);
  const tank = getItem(item.parentId!);
  const [w, h] = item.size;
  const r = w > 0.35 ? 0.15 : 0.11;
  const top = h * 0.3;
  const nozzle = join(put(cyl(r, top + 0.3, 'steel'), 0, -0.3), put(cyl(r * 1.55, 0.04, 'steelDark'), 0, top), put(boltCircle(r * 1.3, top + 0.04, 6, 0.014)));
  let needle: THREE.Mesh | undefined;
  const slow = follower(2);
  if (item.id.startsWith('pt-')) {
    k.add('connecting-tube', join(nozzle, rod([0, -0.75, 0], [0, -0.25, 0], 0.03, 'stainless'), rod([0, top, 0], [0, top + 0.1, 0], 0.03, 'stainless')));
    k.add('sensing-disc', join(put(cyl(0.1, 0.018, 'brass'), 0, top + 0.115), ...[0.1, 0.133].map((y) => put(cyl(0.12, 0.015, 'stainless'), 0, top + y))));
    k.add('meter-body', join(put(transmitter(Math.max(0.24, h * 0.7), 'machine'), 0, top + 0.14), item.id !== 'pt-vpsa' && put(gauge(0.08, 0.02).body, 0.15, top + 0.2, 0.05)));
    if (item.id !== 'pt-vpsa') needle = k.add('meter-body', gauge(0.08, 0.02).needle, { role: 'moving', at: [0.15, top + 0.2, 0.05] });
    k.alias('connecting-tube', 'dome-mount', 'mounting-flange', 'pressure-tap', 'roof-nozzle');
    k.alias('meter-body', 'sensor-head', 'display');
    if (item.id === 'pt-holder') {
      const [dx, dz] = [item.position[0] - tank.position[0], item.position[2] - tank.position[2]];
      const l = Math.hypot(dx, dz);
      k.add('stand', join(put(box(0.08, 0.6, 0.08, 'galvanised'), 0, -0.6), put(box(0.35, 0.08, 0.35, 'plinth'), 0, -0.6), rod([0, 0.05, 0], [(-dx / l) * 0.9, 0.05, (-dz / l) * 0.9], 0.025, 'steel')));
    }
    k.label('connecting-tube', [0, -0.6, 0]); k.label('sensing-disc', [0.11, top + 0.125, 0]); k.label('meter-body', [0, top + 0.14 + Math.max(0.24, h * 0.7), 0]);
  } else {
    k.add('roof-nozzle', nozzle);
    k.add('sensor-head', put(transmitter(Math.max(0.24, h * 0.7), 'safety'), 0, top + 0.04));
    k.add('antenna', put(cyl(0.035, 0.32, 'stainless', 0.02), 0, -0.55), { role: 'inside' });
    k.add('antenna', put(revolve([[0.13, 0], [0.035, 0.24], [0.03, 0.24], [0.12, 0]], 'stainless'), 0, -0.78), { role: 'inside' });
    // Ends about 0.7 m above normal slurry, where foam first counts as high
    const probe = item.id === 'lt-primary' ? item.position[1] - 10.2 : 0;
    if (probe) {
      k.add('foam-probe', join(put(cyl(0.07, 0.14, 'steelDark'), 0.27, 0), put(cyl(0.05, 0.1, 'safety'), 0.27, 0.14), rod([0.27, -probe + 0.12, 0], [0.27, 0.05, 0], 0.016, 'stainless', 8), put(cyl(0.045, 0.16, 'brass'), 0.27, -probe)));
      k.label('foam-probe', [0.27, -probe + 0.12, 0]);
    }
    k.alias('roof-nozzle', 'mounting-flange', 'dome-mount');
    k.alias('sensor-head', 'meter-body', 'display');
    k.label('antenna', [0, -0.68, 0]); k.label('roof-nozzle', [-r, 0.08, 0]);
  }
  if (item.id !== 'lt-holder') return k.finish({
    through: tank.type === 'digester', labelAnchor: [0, h + 0.3, 0],
    // Dial from 0 to 40 mbar
    ...(needle ? { update: (f) => { needle!.rotation.z = 1.2 - 2.4 * Math.min(1, Math.max(0, slow(f.sim.readings[item.id === 'pt-holder' ? 'holderPressure' : 'primaryPressure'], f.dt) / 40)); } } : {}),
  });
  // Thin cable in clips down the outside of the dome, and sound pulses that run to the inner sheet and back
  const R = tank.size[0] / 2 + 0.02;
  const down = (a: number): Vec3 => polar(-0.9, R * Math.sin(a), R * Math.cos(a) - R);
  k.add('cable', join(tube([[0.05, h * 0.6, 0], ...Array.from({ length: 24 }, (_, i) => down(0.05 + i * 0.077))], 0.014, 'steelDark', { seg: 6 }), ...Array.from({ length: 22 }, (_, i) => aim(put(box(0.07, 0.022, 0.03, 'galvanised'), 0, -0.006), polar(-0.9, Math.sin(0.09 + i * 0.077), Math.cos(0.09 + i * 0.077)), down(0.09 + i * 0.077)))));
  k.label('cable', polar(-0.9, R * Math.sin(0.4), R * Math.cos(0.4) - R));
  const pulse = k.add('antenna', hoop(1, 0.12, mix('brass', 'white', 0.4), { seg: 20 }), { role: 'inside', count: 4 }) as THREE.InstancedMesh;
  let gone = 0;
  return k.finish({
    labelAnchor: [0, h + 0.3, 0],
    update: (f) => {
      if (!f.inside) return;
      const deep = Math.max(0.1, item.position[1] - 0.98 - bagHeight(f.sim.readings.holderLevel / 100) - 0.95);
      gone = (gone + (f.dt * 1.6) / (2 * deep)) % 1;
      for (let i = 0; i < 4; i++) { const u = (i / 4 + gone) % 1; const way = 1 - Math.abs(2 * u - 1); const w = (0.1 + 0.16 * way) * Math.min(1, deep); lay(pulse, i, 0, -0.85 - deep * way, 0, w, w, 0); }
      pulse.instanceMatrix.needsUpdate = true;
    },
  });
};

export const tankSensor: MachineBuilder = (ctx) => (/^(tt|ph)-/.test(ctx.item.id) ? wallSensor : roofSensor)(ctx);
