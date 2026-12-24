/** Valves, meters and other items that sit on a pipe, and spring safety valves. */
import * as THREE from 'three';
import { MEDIA } from '../../data/media';
import { aim, alongX, boltCircle, box, breakaway, casing, chance, cyl, disc, drop, faces, flange, flangeThickness, flowMeter, follower, gauge, handwheel, hoop, isHigh, join, lamp, MAT, mix, pipeRadius, pipeTap, put, reliefValve, revolve, rod, shade, sheet, transmitter, tube, valveHalf, wallRing } from '../parts';
import type { Geo, Paint } from '../parts';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import type { ReadingKey } from '../../sim/readings';
import { tankSensor } from './fitted';
import { Kit } from './kit';
import type { BuildContext, MachineBuilder } from './types';

/** Kit whose frame is turned so that x runs along the pipe (the way the flow goes) and the origin is on the pipe axis. */
export function onPipe(ctx: BuildContext): { k: Kit; dn: number } {
  const k = new Kit(ctx);
  const frame = new THREE.Group();
  const x = new THREE.Vector3(...(ctx.on?.dir ?? [1, 0, 0])).normalize();
  const y = Math.abs(x.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
  frame.position.y = ctx.item.size[1] / 2;
  k.group.add(frame);
  k.root = frame;
  return { k, dn: ctx.on?.dn ?? 100 };
}
/** Items drawn with a clear body: the pipe leaves a gap there. */
export const hasClearBody = (i: { readonly id: string; readonly type: string }): boolean => i.type === 'valve-shutdown' || i.type === 'valve-control' || i.id === 'v-upgrading-inlet' || i.id === 'ft-raw-gas';
/** Valve body that can be looked into: solid flanges and a clear middle. Returns the radius of the middle. */
function clearBody(k: Kit, dn: number): number {
  const [r, h] = [pipeRadius(dn), valveHalf(dn)];
  const fat = Math.max(r * 1.5, 0.045);
  const t = flangeThickness(dn);
  k.add('body', join(put(flange(dn), h - t), put(flange(dn), -h, 0, 0, 0, Math.PI), ...[-1, 1].map((s) => put(alongX(wallRing(fat * 1.02, 0.012, fat * 0.12, 'steelDark')), s * h * 0.42 - 0.006)), put(cyl(fat * 0.4, 0.05, 'steelDark'), 0, fat * 0.92)));
  k.add('body', alongX(revolve([[r, -h + t], [r * 1.05, -h * 0.75], [fat, -h * 0.4], [fat, h * 0.4], [r * 1.05, h * 0.75], [r, h - t]], 'steel', { crease: 1.2 })), { material: MAT.glass });
  return fat;
}
/** Coil spring along +x from 0 to 1, radius r; stretch it with scale.x */
const spring = (r: number, turns: number): Geo => { const n = turns * (isHigh() ? 12 : 7); return tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * turns * Math.PI * 2; return [i / n, r * Math.cos(a), r * Math.sin(a)] as const; }), r * 0.17, 'stainless', { seg: 5 }); };

/** Safety shutdown valve: air holds the ball open against a spring. Without the signal the spring turns it shut. */
export const shutdown: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, fat] = [pipeRadius(dn), clearBody(k, dn)];
  // Ball with a hole: two half shells round a tube, so the way through is really open
  const R = fat * 0.86;
  const hole = r * 0.82;
  const ballGeo = join(alongX(revolve([[hole, -Math.sqrt(R * R - hole * hole)], ...Array.from({ length: 9 }, (_, i): [number, number] => { const a = Math.asin(hole / R) + (i / 8) * (Math.PI - 2 * Math.asin(hole / R)); return [R * Math.sin(a), -R * Math.cos(a)]; }), [hole, Math.sqrt(R * R - hole * hole)], [hole, -Math.sqrt(R * R - hole * hole)]], 'brass', { crease: 0.6 })), rod([0, R * 0.9, 0], [0, fat + 0.09, 0], 0.012, 'stainless', 8));
  const turning = k.add('ball', ballGeo, { role: 'moving' });
  k.add('seat-rings', join(...[-1, 1].map((s) => put(alongX(wallRing(hole * 1.28, 0.014, hole * 0.26, 'rubber')), s * Math.sqrt(Math.max(0, R * R - hole * hole)) - 0.007))));
  // Drive: air piston on the left, spring in a clear can on the right
  const y = fat + 0.13;
  const q = 0.05 + dn * 0.00012;
  const l = 0.13 + dn * 0.0004;
  k.add('actuator', join(put(alongX(cyl(q, l, 'fire')), -l, y), put(alongX(cyl(q * 1.12, 0.02, 'steelDark')), -l - 0.02, y), put(alongX(cyl(q * 1.12, 0.02, 'steelDark')), -0.01, y), put(alongX(cyl(q * 1.12, 0.02, 'steelDark')), l, y), put(box(0.06, 0.05, q * 1.3, 'steelDark'), 0, fat + 0.035), rod([-l * 0.8, y + q, 0], [-l * 0.8, y + q + 0.05, 0], 0.008, 'brass', 6)));
  k.add('closing-spring', put(alongX(cyl(q * 0.98, l, 'white')), 0, y), { material: MAT.glass });
  const coil = k.add('closing-spring', spring(q * 0.72, 6), { role: 'moving', at: [l, y, 0] });
  coil.rotation.z = Math.PI;
  const piston = k.add('closing-spring', put(alongX(cyl(q * 0.88, 0.014, 'steel')), -0.007), { role: 'moving', at: [0, y, 0] });
  const top = y + q;
  k.add('position-indicator', put(cyl(0.032, 0.02, 'steelDark'), 0, top));
  const bar = k.add('position-indicator', join(put(cyl(0.02, 0.025, 'steelDark'), 0, 0), put(box(0.14, 0.014, 0.026, 'safety'), 0, 0.024)), { role: 'moving', at: [0, top + 0.015, 0] });
  k.add('position-switch', join(put(box(0.07, 0.07, 0.05, 'claddingDark'), 0.075, top)));
  const lamps = (['lampGreen', 'lampRed'] as const).map((p) => k.add('position-switch', put(lamp(0.014, p), 0.075, top + 0.036, 0.026), { role: 'moving' }));
  k.explode('actuator', [0, 0.25, 0]); k.explode('closing-spring', [0, 0.25, 0]); k.explode('position-indicator', [0, 0.45, 0]); k.explode('position-switch', [0, 0.45, 0]);
  const pose = (open: number): void => {
    turning.rotation.y = bar.rotation.y = (1 - open) * (Math.PI / 2);
    // Open: the piston has squeezed the spring together
    const x = l * (0.08 + 0.42 * open);
    piston.position.x = x;
    coil.scale.x = l - x;
    lamps[0]!.visible = open > 0.5; lamps[1]!.visible = open <= 0.5;
  };
  pose(1);
  const ease = follower(3);
  return k.finish({ labelAnchor: [0, ctx.item.size[1] + 0.25, 0], update: (f) => pose(ease(f.open, f.dt)) });
};

/** Control valve: a plug moves in its seat and makes the opening wider or narrower. The drive on top is a motor, an air-driven disc, or a spring regulator. */
const control: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const { id } = ctx.item;
  const drive = /^(tcv|v-recycle)/.test(id) ? 'motor' : id === 'pcv-fill' ? 'regulator' : 'air';
  const turns = id === 'v-recycle'; // a smooth quarter-turn plug, which catches no fibre
  const fat = clearBody(k, dn);
  const [w, travel] = [fat * 0.62, fat * 0.55];
  const neck = fat + 0.05;
  if (!turns) k.add('body', join(put(wallRing(fat * 0.95, 0.012, fat * 0.95 - w * 0.86, 'brass'), 0, -0.006), put(box(0.012, fat * 0.85, w * 1.9, 'steel'), -fat * 0.62, 0), put(box(0.012, fat * 0.85, w * 1.9, 'steel'), fat * 0.62, -fat * 0.85)));
  const plug = k.add('plug', turns ? join(put(revolve([[0, -w], [w, -w], [w, w], [0, w]], 'stainless', { from: 0, sweep: Math.PI }), 0, 0), rod([0, w, 0], [0, neck + 0.02, 0], 0.012, 'stainless', 8)) : revolve([[0, -travel * 0.7], [w * 0.5, -travel * 0.45], [w * 0.82, 0], [w * 0.98, 0.012], [w * 0.98, 0.035], [0, 0.04]], 'stainless', { crease: 0.6 }), { role: 'moving' });
  const pointer = drive === 'air' ? 'position-indicator' : 'position-pointer';
  const stem = turns ? null : k.add('stem', join(rod([0, 0.03, 0], [0, neck + 0.15, 0], 0.009, 'stainless', 8)), { role: 'moving' });
  // Yoke with a scale; the red pointer rides on the stem
  k.add('body', join(...[-0.04, 0.04].map((x) => put(box(0.016, 0.15, 0.022, 'steel'), x, neck)), put(box(0.026, 0.1, 0.006, 'white'), 0.04, neck + 0.03, 0.014)));
  const mark = k.add(pointer, turns ? put(box(0.1, 0.012, 0.018, 'warnRed'), 0.02, 0) : put(box(0.055, 0.01, 0.012, 'warnRed'), 0.03, 0, 0.022), { role: 'moving', at: [0, neck + 0.05, 0] });
  const y = neck + 0.15;
  let sheetAt: THREE.Mesh | null = null;
  let coil: THREE.Mesh | null = null;
  if (drive === 'motor') k.add('actuator', join(put(casing(0.15, 0.12, 0.13, 'machine', 0.02), 0, y), put(alongX(cyl(0.045, 0.13, 'motor')), 0.07, y + 0.06), put(alongX(cyl(0.05, 0.012, 'motor')), 0.2, y + 0.06), put(handwheel(0.05, 'warnRed'), 0, y + 0.125), put(box(0.08, 0.05, 0.004, 'white'), 0, y + 0.035, 0.066)));
  else if (drive === 'air') {
    const R = Math.min(0.18, 0.09 + dn * 0.0006);
    k.add('actuator', revolve([[0.03, 0], [R * 0.92, 0.03], [R, 0.045], [R, 0.065], [R * 0.92, 0.08], [R * 0.35, 0.12], [0, 0.125]], 'tankBand', { crease: 0.9 }).translate(0, y, 0));
    k.add('actuator', join(rod([R * 0.5, y + 0.1, 0], [R * 0.5, y + 0.15, 0], 0.008, 'brass', 6), put(casing(0.06, 0.08, 0.05, 'claddingDark', 0.01), -0.075, neck + 0.04)));
  } else {
    k.add('diaphragm', join(put(wallRing(0.075, 0.016, 0.02, 'steelDark'), 0, y), put(boltCircle(0.066, y + 0.016, 8, 0.006), 0, 0)));
    sheetAt = k.add('diaphragm', revolve([[0.056, 0], [0.03, 0.006], [0, 0.006]].reverse().map(([a, b]) => [a!, b!] as const).reverse(), 'rubber'), { role: 'moving', at: [0, y + 0.006, 0] });
    k.add('setting-spring', put(cyl(0.05, 0.13, 'white', 0.042), 0, y + 0.016), { material: MAT.glass });
    k.add('setting-spring', join(put(cyl(0.046, 0.016, 'steelDark'), 0, y + 0.145), rod([0, y + 0.16, 0], [0, y + 0.21, 0], 0.01, 'steel', 6), put(box(0.07, 0.01, 0.012, 'steel'), 0, y + 0.2)));
    coil = k.add('setting-spring', spring(0.026, 5).rotateZ(Math.PI / 2), { role: 'moving', at: [0, y + 0.018, 0] });
  }
  for (const key of ['actuator', 'diaphragm', 'setting-spring']) if (k.parts[key]) k.explode(key, [0, 0.25, 0]);
  const pose = (open: number): void => {
    if (turns) { plug.rotation.y = mark.rotation.y = Math.PI / 2 + open * (Math.PI / 2); return; }
    const up = open * travel;
    plug.position.y = 0.004 + up;
    stem!.position.y = up;
    mark.position.y = neck + 0.03 + open * 0.08;
    if (sheetAt) sheetAt.position.y = y + 0.004 + open * 0.01;
    if (coil) { coil.position.y = y + 0.014 + open * 0.01; coil.scale.y = 0.128 - open * 0.01; }
  };
  pose(0.5);
  const ease = follower(3);
  return k.finish({ labelAnchor: [0, ctx.item.size[1] + 0.25, 0], update: (f) => pose(ease(f.open, f.dt)) });
};

/** The other valves are in lineValves.ts */
export const valve: MachineBuilder = (ctx) => (ctx.item.type === 'valve-shutdown' ? shutdown : control)(ctx);

export const breakawayCoupling: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  k.add('fixed-half', breakaway(dn));
  k.alias('fixed-half', 'truck-half', 'shear-pins');
  return k.finish();
};

/** End of the metal pack, facing along x: flat strips rolled up with folded ones between them, so only narrow passages are left. Drawn much wider than real. */
function crimped(R: number, x: number): Geo {
  const rings = Math.max(3, Math.round(R / (isHigh() ? 0.042 : 0.08)));
  const gap = R / rings;
  const strip = (a: readonly [number, number], b: readonly [number, number]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [u, v] = [(-(b[1] - a[1]) / l) * 0.003, ((b[0] - a[0]) / l) * 0.003];
    return [[x, a[0] - u, a[1] - v], [x, b[0] - u, b[1] - v], [x, b[0] + u, b[1] + v], [x, a[0] + u, a[1] + v]] as const;
  };
  const at = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;
  return faces(Array.from({ length: rings }, (_, j) => {
    const [r0, r1] = [j * gap, (j + 1) * gap];
    const n = 2 * Math.max(3, Math.round((Math.PI * (r0 + r1)) / gap / 1.7));
    return Array.from({ length: n }, (_, i) => { const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]; return [strip(at(r1, a), at(r1, b)), strip(at(i % 2 ? r0 : r1, a), at(i % 2 ? r1 : r0, b))]; }).flat();
  }).flat(), 'stainless', true);
}
export const arrestor: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const { id } = ctx.item;
  const [r, h, e, t] = [pipeRadius(dn), 0.31, 0.09, 0.016];
  const R = Math.min(h * 0.95, r * 2.6 + 0.06);
  // Half is cut off towards the south; flat pieces lie on that face, a little apart
  const s = new THREE.Vector3(0, 0, 1).applyQuaternion(k.root.quaternion).z < 0 ? -1 : 1;
  const flat = (key: string, g: Geo, off: number, more = {}) => k.add(key, put(g, 0, 0, s * (0.012 + off)), { role: 'inside', material: MAT.shell, ...more });
  const paint = mix('machine', 'steel', 0.4);
  for (const side of [-1, 1]) {
    const explode = [side * 0.34, 0, 0] as const;
    const line = [[e, R], [e + 0.035, R], [h * 0.8, r + 0.004], [h, r + 0.004]] as const;
    const turned = (g: Geo): Geo => put(g, 0, 0, 0, 0, side < 0 ? Math.PI : 0, 0);
    k.add('housing', turned(join(put(revolve(line.map(([x, q]) => [q, x] as const).reverse(), paint), 0, 0, 0, 0, 0, -Math.PI / 2), put(flange(dn), h - flangeThickness(dn)),
      put(revolve([[R - 0.002, e], [R * 1.13, e], [R * 1.13, e + 0.022], [R - 0.002, e + 0.022]], 'steelDark'), 0, 0, 0, 0, 0, -Math.PI / 2))), { shell: true, explode });
    flat('housing', join(...[-1, 1].map((v) => sheet([...line, ...[...line].reverse().map(([x, q]) => [x, q - t] as const)].map(([x, q]) => [side * x, v * q] as const), mix(paint, 'white', 0.55)))), 0, { explode });
  }
  k.add('housing', join(...Array.from({ length: isHigh() ? 6 : 4 }, (_, i) => { const a = ((i + 0.5) * Math.PI * 2) / (isHigh() ? 6 : 4); return rod([-e - 0.04, R * 1.07 * Math.cos(a), R * 1.07 * Math.sin(a)], [e + 0.04, R * 1.07 * Math.cos(a), R * 1.07 * Math.sin(a)], 0.008, 'galvanised', 6); })), { shell: true });
  k.label('housing', [-e - 0.05, R * 0.96, 0], k.part('housing').children[0]);

  // The pack: a roll of strips in a ring, and on the cut face the narrow passages from end to end. Their metal takes the heat, shown warm on the side of the flame
  const q = R - 0.012;
  const lanes = isHigh() ? 13 : 7;
  const lane = (2 * q) / lanes;
  const heat = (x: number): number => Math.min(1, Math.max(0, (x + e * 0.3) / (e * 1.2))) ** 1.5;
  k.add('arrestor-element', put(cyl(R, 2 * e, 'steelDark'), -e, 0, 0, 0, 0, -Math.PI / 2), { shell: true });
  k.add('arrestor-element', join(crimped(q, e + 0.003), crimped(q, -e - 0.003)), { role: 'inside', shell: true });
  flat('arrestor-element', shade(join(...Array.from({ length: lanes + 1 }, (_, i) => put(box(2 * e, 0.007, 0.008, 'white'), 0, -q + i * lane - 0.0035))), 'galvanised', '#b9714a', heat), 0.004);
  flat('arrestor-element', sheet([[-e, -q], [e, -q], [e, q], [-e, q]], mix('steelDark', 'rubber', 0.4)), 0);
  k.label('arrestor-element', [-e * 0.6, q * 0.55, s * 0.03]);

  // Drawn to explain, never moving: a flame that came back from the burner would reach the pack, enter the passages and die there
  const tongue = (g: Geo) => shade(g, 'flameCore', 'flame', (x) => Math.min(1, Math.max(0, 1 - (x - e) / (h * 0.6))));
  flat('flame-stop', tongue(join(sheet([[e + 0.004, -q * 0.86], [h * 0.66, -r * 0.75], [h * 0.92, 0], [h * 0.66, r * 0.75], [e + 0.004, q * 0.86]], 'white'),
    ...Array.from({ length: lanes - 2 }, (_, i) => { const y = -q + (i + 1.5) * lane; return sheet([[e + 0.004, y - lane * 0.36], [e + 0.004, y + lane * 0.36], [e * (0.25 + 0.3 * chance(i, 3)), y]], 'white'); }))), 0.006);
  k.label('flame-stop', [h * 0.6, 0, s * 0.03]);

  if (id === 'fa-flare') k.label('temperature-sensor', [e + 0.06, R + 0.2, 0], k.add('temperature-sensor', join(rod([e + 0.06, R * 0.72, 0], [e + 0.06, R + 0.05, 0], 0.016, 'steel', 8), put(transmitter(0.2), e + 0.06, R + 0.04)), { explode: [0.34, 0.2, 0] }));
  if (id === 'fa-boiler') k.label('inspection-cover', [0, R + 0.07, 0], k.add('inspection-cover', join(put(casing(e * 1.5, 0.045, R * 1.1, 'steelDark', 0.008), 0, R - 0.012), put(box(e * 1.7, 0.012, R * 1.25, 'steel'), 0, R + 0.03), put(boltCircle(e * 0.62, R + 0.04, 4, 0.008), 0, 0, 0, 0, Math.PI / 4), rod([-0.03, R + 0.07, 0], [0.03, R + 0.07, 0], 0.007, 'safety', 6), ...[-0.03, 0.03].map((x) => rod([x, R + 0.04, 0], [x, R + 0.07, 0], 0.007, 'safety', 6))), { explode: [0, 0.22, 0] }));
  if (id === 'fa-gas-main') k.label('drain-plug', [-e - 0.06, -R - 0.03, s * 0.03], k.add('drain-plug', join(rod([-e - 0.06, -R + 0.03, 0], [-e - 0.06, -R - 0.03, 0], 0.022, 'steel', 8), rod([-e - 0.06, -R - 0.03, 0], [-e - 0.06, -R - 0.055, 0], 0.034, 'brass', 6)), { explode: [-0.34, -0.03, 0] }));

  // Gas spreads out in the wide housing and squeezes through the passages
  const { connection } = ctx.on!;
  const gas = k.swarm('arrestor-element', drop(mix(MEDIA[connection.medium].colour as Paint, 'white', 0.4)), 40, 0.0085, (u, i, at) => {
    const x = -h + 2 * h * u;
    const wide = Math.min(1, Math.max(0, (h * 0.8 - Math.abs(x)) / (h * 0.8 - e)));
    at[0] = x; at[1] = (-q + (Math.floor(chance(i, 1) * lanes) + 0.5) * lane) * (r * 0.75 / q + (1 - (r * 0.75) / q) * wide); at[2] = s * 0.028;
  });
  const flow = follower(1.5);
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.08, labelAnchor: [0, 1, 0],
    update: (f) => { const g = flow(f.sim.flows[connection.flowKey].fraction, f.dt); if (f.inside) gas(f.dt * (0.04 + 0.18 * g), g > 0.0005 ? 1 : 0); },
  });
};

/** Sound meter: two sensors on the wall of a clear, empty piece of pipe send clicks to each other at a slant. */
const soundMeter: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half, t] = [pipeRadius(dn), valveHalf(dn), flangeThickness(dn)];
  k.add('meter-body', join(put(flange(dn), half - t), put(flange(dn), -half, 0, 0, 0, Math.PI), ...[-1, 1].map((s) => put(alongX(wallRing(r * 1.1, 0.05, r * 0.14, 'machine')), s * half * 0.75 - 0.025))));
  k.add('meter-body', alongX(revolve([[r * 1.04, -half + t], [r * 1.04, half - t]], 'white')), { material: MAT.glass });
  // From the near wall upstream to the far wall downstream
  const [a, b]: [Vec3, Vec3] = [[-0.1, 0, r * 1.05], [0.1, 0, -r * 1.05]];
  const way = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const out = way.clone().normalize();
  const sensor = (p: Vec3, s: number): Geo => aim(join(cyl(0.032, 0.09, 'safety'), put(cyl(0.02, 0.05, 'steelDark'), 0, 0.09)), [out.x * s, 0, out.z * s], p);
  k.add('sound-sensors', join(sensor(a, -1), sensor(b, 1), tube([[a[0] - out.x * 0.13, 0, a[2] - out.z * 0.13], [a[0] - out.x * 0.17, 0.1, a[2] - out.z * 0.15], [-0.03, r + 0.12, 0.03], [0, r + 0.14, 0]], 0.008, 'rubber', { seg: 5 }), tube([[b[0] + out.x * 0.13, 0, b[2] + out.z * 0.13], [b[0] + out.x * 0.17, 0.1, b[2] + out.z * 0.15], [0.03, r + 0.12, -0.03], [0, r + 0.14, 0]], 0.008, 'rubber', { seg: 5 })));
  const clicks = [0, 1].map(() => k.add('sound-sensors', aim(hoop(0.026, 0.005, 'brass', { seg: 14 }), [out.x, 0, out.z]), { role: 'moving' }));
  k.add('display', put(transmitter(0.2, 'machine'), 0, r * 1.06));
  k.explode('display', [0, 0.25, 0]);
  let gone = 0;
  return k.finish({
    labelAnchor: [0, ctx.item.size[1] + 0.2, 0],
    update: (f) => {
      // With the flow a click needs a little less time than against it
      gone = (gone + f.dt * 0.45) % 1;
      const drift = 0.12 * Math.min(1.5, f.sim.flows[ctx.on!.connection.flowKey].fraction);
      clicks.forEach((m, i) => { const u = Math.min(1, gone * (i ? 1.12 - drift : 1.12 + drift)); m.position.set(...a).addScaledVector(way, i ? 1 - u : u); });
    },
  });
};
const TOP: Readonly<Record<string, readonly [key: ReadingKey, most: number]>> = { 'pt-cascade': ['cascadePressure', 300] };

/** Pressure meter on a side pipe: a small valve to take it off, the sensor head, and a dial. */
const pressureMeter: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const r = pipeRadius(dn);
  k.add('pressure-tap', join(alongX(revolve([[r * 1.12 + 0.004, -0.045], [r * 1.12 + 0.004, 0.045]], 'steel')), rod([0, r, 0], [0, r + 0.2, 0], 0.012, 'stainless', 8)));
  k.add('small-valve', join(put(box(0.045, 0.04, 0.036, 'brass'), 0, r + 0.05), rod([0, r + 0.07, 0.018], [0, r + 0.07, 0.04], 0.007, 'steel', 6), put(box(0.014, 0.075, 0.008, 'safety'), 0, r + 0.045, 0.042)));
  k.add('sensor-head', put(join(put(cyl(0.05, 0.03, 'stainless'), 0, 0), put(transmitter(0.17, 'machine'), 0, 0.03)), 0, r + 0.17));
  const dial = gauge(0.062, 0.02);
  k.add('display', put(dial.body, 0.095, r + 0.2, 0.02));
  k.add('display', rod([0, r + 0.12, 0], [0.095, r + 0.12, 0.02], 0.008, 'brass', 6));
  const needle = k.add('display', dial.needle, { role: 'moving', at: [0.095, r + 0.2, 0.02] });
  k.explode('sensor-head', [0, 0.25, 0]); k.explode('display', [0.2, 0.1, 0]);
  const slow = follower(2);
  const own = TOP[ctx.item.id];
  return k.finish({
    labelAnchor: [0, ctx.item.size[1] + 0.2, 0],
    update: (f) => { needle.rotation.z = 1.2 - 2.4 * Math.min(1, slow(own ? f.sim.readings[own[0]] / own[1] : f.sim.machines['biogas-blower']!.running ? d('blowerPressure') / 200 : 0, f.dt)); },
  });
};
/** H2S analyser: a thin tube leads a little gas past a sensor cell. The lamp changes when the carbon lets H2S through. */
const h2sMeter: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const r = pipeRadius(dn);
  const y = r + 0.16;
  k.add('sample-tube', join(alongX(revolve([[r * 1.12 + 0.004, -0.04], [r * 1.12 + 0.004, 0.04]], 'steel')), tube([[0, r, 0], [0, y - 0.03, 0], [-0.03, y, 0], [-0.13, y, 0], [-0.13, y + 0.12, 0], [-0.08, y + 0.12, 0]], 0.009, 'stainless', { seg: 7 })));
  k.add('display', join(put(casing(0.2, 0.26, 0.1, 'safety', 0.015), 0.03, y), put(box(0.05, y - r, 0.05, 'steel'), 0.05, r)));
  k.add('sensor-cell', join(put(disc(0.03, 0.05, 'brass'), -0.075, y + 0.12), put(disc(0.036, 0.01, 'steelDark'), -0.077, y + 0.12)));
  const dial = gauge(0.06, 0.01);
  k.add('display', put(dial.body, 0.03, y + 0.17, 0.062));
  const needle = k.add('display', dial.needle, { role: 'moving', at: [0.03, y + 0.17, 0.062] });
  const lamps = (['lampGreen', 'lampRed'] as const).map((p) => k.add('display', put(lamp(0.018, p), 0.03, y + 0.055, 0.052), { role: 'moving' }));
  k.explode('display', [0.15, 0.15, 0]);
  const slow = follower(2);
  return k.finish({
    labelAnchor: [0, ctx.item.size[1] + 0.2, 0],
    update: (f) => {
      const ppm = f.sim.readings.h2sCarbon;
      needle.rotation.z = 1.2 - 2.4 * Math.min(1, slow(ppm, f.dt) / (2 * d('carbonH2SAlarm')));
      const bad = ppm >= d('carbonH2SAlarm');
      lamps[0]!.visible = !bad; lamps[1]!.visible = bad;
    },
  });
};

/** Meter or probe on a pipe; the ones on tanks are in fitted.ts */
export const instrument: MachineBuilder = (ctx) => {
  if (!ctx.on) return tankSensor(ctx);
  if (ctx.item.id === 'ft-raw-gas') return soundMeter(ctx);
  if (ctx.item.id === 'at-h2s') return h2sMeter(ctx);
  if (ctx.item.id.startsWith('pt-')) return pressureMeter(ctx);
  const { item } = ctx;
  const { k, dn } = onPipe(ctx);
  const top = item.size[1] / 2;
  const m = item.id.startsWith('ft-') ? flowMeter(dn, 0.2, top) : pipeTap(dn, top, item.id.startsWith('at-') ? 'safety' : 'machine');
  k.add('body', m.body);
  k.add('display', m.head);
  k.explode('display', [0, 0.25, 0]);
  k.alias('body', 'meter-body', 'meter-tube', 'sample-tube', 'pressure-tap', 'coil-housing', 'bent-tubes');
  k.alias('display', 'sensor-head', 'sensor-cell');
  return k.finish({ labelAnchor: [0, item.size[1] + 0.2, 0] });
};

export const safetyValve: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('body', reliefValve(ctx.item.size[1]));
  const h = ctx.item.size[1];
  k.add('vent-outlet', join(rod([h * 0.3, h * 0.3, 0], [h * 0.42, h * 0.3, 0], h * 0.12, 'steel'), rod([h * 0.42, h * 0.24, 0], [h * 0.42, h * 1.5, 0], h * 0.11, 'steel')));
  k.alias('vent-outlet', 'vent-pipe', 'rain-cap');
  k.alias('body', 'seal-and-tag');
  return k.finish({ labelAnchor: [0, h + 0.35, 0] });
};
