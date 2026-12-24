/** Valves, meters and other items that sit on a pipe, and the sensors and relief valves that sit on machines. */
import * as THREE from 'three';
import { getItem } from '../../data/equipment';
import { ballValve, box, breakaway, checkValve, controlValve, cyl, flameArrestor, flowMeter, gateValve, gauge, join, pipeTap, pressureVacuumValve, put, reliefValve, rod, shutdownValve, transmitter } from '../parts';
import type { ValveParts } from '../parts';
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

export const arrestor: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  k.add('housing', flameArrestor(dn, 0.62));
  k.alias('housing', 'inspection-cover', 'drain-plug');
  k.add('temperature-sensor', put(transmitter(0.22), 0, 0.2));
  return k.finish({ labelAnchor: [0, 1, 0] });
};

export const instrument: MachineBuilder = (ctx) => {
  const { item } = ctx;
  if (ctx.on) {
    const { k, dn } = onPipe(ctx);
    const top = item.size[1] / 2;
    const m = item.id.startsWith('ft-') ? flowMeter(dn, 0.2, top) : pipeTap(dn, top, item.id.startsWith('at-') ? 'safety' : 'machine');
    k.add('body', m.body);
    k.add('display', m.head);
    k.explode('display', [0, 0.25, 0]);
    k.alias('body', 'meter-body', 'meter-tube', 'sample-tube', 'pressure-tap', 'coil-housing', 'bent-tubes');
    k.alias('display', 'sensor-head', 'sensor-cell');
    return k.finish({ labelAnchor: [0, item.size[1] + 0.2, 0] });
  }
  const k = new Kit(ctx);
  const [w, h] = item.size;
  const parent = getItem(item.parentId!);
  const [dx, dz] = [item.position[0] - parent.position[0], item.position[2] - parent.position[2]];
  const radius = Math.hypot(dx, dz);
  const R = parent.size[0] / 2;
  if (item.id.startsWith('tt-') || item.id.startsWith('ph-')) {
    // Through the tank wall: x of the inner frame points outward from the tank centre
    const frame = new THREE.Group();
    frame.rotation.y = -Math.atan2(dz, dx);
    frame.position.set(((R - radius) * dx) / radius, h / 2, ((R - radius) * dz) / radius);
    k.group.add(frame);
    k.root = frame;
    const ph = item.id.startsWith('ph-');
    k.add('pocket', join(rod([-0.45, 0, 0], [0.04, 0, 0], 0.09, 'steel'), rod([0.02, 0, 0], [0.07, 0, 0], 0.17, 'steelDark')));
    k.add('sensor-rod', rod([-1.5, 0, 0], [-0.4, 0, 0], 0.03, 'stainless'), { role: 'inside' });
    k.add('probe-body', rod([0.05, 0, 0], [ph ? 0.45 : 0.2, 0, 0], ph ? 0.06 : 0.04, ph ? 'safety' : 'steel'));
    k.add('connection-head', put(transmitter(0.3), ph ? 0.4 : 0.2, 0.02));
    k.alias('pocket', 'retractable-holder');
    k.alias('connection-head', 'transmitter');
    return k.finish({ labelAnchor: [0, 0.8, 0] });
  }
  const pressure = item.id.startsWith('pt-');
  const nozzle = w > 0.35 ? 0.15 : 0.11;
  k.add('roof-nozzle', join(put(cyl(nozzle, h * 0.3 + 0.25, 'steel'), 0, -0.25), put(cyl(nozzle * 1.5, 0.04, 'steelDark'), 0, h * 0.3)));
  k.add('sensor-head', put(transmitter(Math.max(0.24, h * 0.7), pressure ? 'machine' : 'safety'), 0, h * 0.3));
  if (pressure && item.id !== 'pt-vpsa') k.add('meter-body', put(gauge(0.08, 0.02).body, 0.12, h * 0.75, 0.05));
  if (item.id === 'pt-holder') k.add('stand', join(put(box(0.08, 0.6, 0.08, 'galvanised'), 0, -0.6), put(box(0.35, 0.08, 0.35, 'plinth'), 0, -0.6), rod([0, 0.05, 0], [(-dx / radius) * 0.9, 0.05, (-dz / radius) * 0.9], 0.025, 'steel')));
  if (!pressure) k.add('antenna', put(cyl(0.02, 0.5, 'stainless', 0.07), 0, -0.6), { role: 'inside' });
  k.alias('roof-nozzle', 'mounting-flange', 'dome-mount', 'connecting-tube', 'pressure-tap');
  k.alias('sensor-head', 'meter-body', 'display');
  return k.finish({ labelAnchor: [0, h + 0.3, 0] });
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

export const breather: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const h = ctx.item.size[1];
  const v = pressureVacuumValve(h);
  k.add('housing', v.body, { shell: true });
  k.add('roof-flange', put(cyl(0.26, 0.3, 'steel'), 0, -0.28));
  const disc = k.add('pressure-disc', join(put(cyl(0.2, 0.03, 'stainless'), 0, 0), put(cyl(0.09, 0.1, 'steelDark'), 0, 0.03)), { role: 'inside', at: [0, h * 0.63, 0] });
  const hood = k.add('rain-cap', v.hood, { role: 'moving' });
  k.explode('rain-cap', [0, 0.7, 0]);
  if (ctx.item.id === 'pvrv-holder') k.add('connecting-pipe', join(rod([0, 0.12, 0], [1.3, 0.12, -1.7], 0.1, 'steel'), put(box(0.14, 0.5, 0.14, 'galvanised'), 0, -0.5), put(box(0.5, 0.1, 0.5, 'plinth'), 0, -0.5)));
  k.alias('housing', 'vent-outlet');
  let now = 0;
  return k.finish({ cutFacing: 0.8, labelAnchor: [0, h + 0.5, 0], update: (f) => { now += (f.open - now) * Math.min(1, f.dt * 3); hood.position.y = now * 0.1; disc.position.y = h * 0.63 + now * 0.08; } });
};
