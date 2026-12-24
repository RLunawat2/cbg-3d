/** Valves, meters and other items that sit on a pipe, and spring safety valves. */
import * as THREE from 'three';
import { ballValve, breakaway, checkValve, controlValve, flameArrestor, flowMeter, gateValve, join, pipeTap, put, reliefValve, rod, shutdownValve, transmitter } from '../parts';
import type { ValveParts } from '../parts';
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

export const arrestor: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  k.add('housing', flameArrestor(dn, 0.62));
  k.alias('housing', 'inspection-cover', 'drain-plug');
  k.add('temperature-sensor', put(transmitter(0.22), 0, 0.2));
  return k.finish({ labelAnchor: [0, 1, 0] });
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
