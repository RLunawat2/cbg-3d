/** Valves, meters and other items that sit on a pipe, and spring safety valves. */
import * as THREE from 'three';
import { MEDIA } from '../../data/media';
import { MAT, ballValve, box, boltCircle, breakaway, casing, chance, checkValve, controlValve, cyl, drop, faces, flange, flangeThickness, flowMeter, follower, gateValve, isHigh, join, mix, pipeRadius, pipeTap, put, reliefValve, revolve, rod, shade, sheet, shutdownValve, transmitter } from '../parts';
import type { Geo, Paint, ValveParts } from '../parts';
import { tankSensor } from './fitted';
import { Kit } from './kit';
import type { BuildContext, MachineBuilder } from './types';

/** Kit whose frame is turned so that x runs along the pipe (the way the flow goes) and the origin is on the pipe axis. */
function onPipe(ctx: BuildContext): { k: Kit; dn: number } {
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
const VALVES: Record<string, (dn: number) => ValveParts> = {
  'valve-control': controlValve, 'valve-check': checkValve, 'valve-shutdown': shutdownValve,
};

export const valve: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const gas = !['slurry', 'digestate', 'recycle-liquid'].includes(ctx.on?.connection.medium ?? '');
  const make = ctx.item.id === 'v-upgrading-inlet' ? shutdownValve : (VALVES[ctx.item.type] ?? (gas ? ballValve : gateValve));
  const v = make(dn);
  k.add('body', v.body);
  if (v.drive.getAttribute('position').count) { k.add('actuator', v.drive); k.explode('actuator', [0, 0.25, 0]); }
  const m = k.add('handwheel', v.moving, { role: 'moving' });
  k.explode('handwheel', [0, 0.4, 0]);
  k.alias('actuator', 'closing-spring', 'diaphragm', 'setting-spring');
  k.alias('handwheel', 'lever', 'position-indicator', 'position-pointer', 'position-switch', 'rising-stem', 'stem', 'chain-wheel', 'hinge');
  let now = 1;
  v.pose(m, now);
  return k.finish({ labelAnchor: [0, ctx.item.size[1] + 0.25, 0], update: (f) => { now += (f.open - now) * Math.min(1, f.dt * 3); v.pose(m, now); } });
};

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

/** Meter or probe on a pipe; the ones on tanks are in fitted.ts */
export const instrument: MachineBuilder = (ctx) => {
  if (!ctx.on) return tankSensor(ctx);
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
