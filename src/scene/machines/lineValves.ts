/** Valves worked by hand or by the flow itself, and magnetic flow meters. All sit in a pipe and can be opened along it. */
import * as THREE from 'three';
import { MEDIA } from '../../data/media';
import { MAT, alongX, bar, boltCircle, box, casing, chance, cyl, drop, flange, flangeThickness, handwheel, hoop, isHigh, join, mix, pipeRadius, place, prism, put, revolve, rod, sheet, shutdownValve, transmitter, tube, valveHalf } from '../parts';
import type { Geo, Paint } from '../parts';
import { markerStep } from '../flow';
import { onPipe } from './inline';
import type { Kit } from './kit';
import { clamp } from './pieces';
import type { FrameContext, Machine, MachineBuilder } from './types';

type Ring = ReadonlyArray<readonly [number, number]>;
const pale = (p: Paint): Paint => mix(p, 'white', 0.45);
/** Round piece along the pipe from the outline of its wall, [radius, x] with the outside listed in the flow direction, and that wall again on the cut */
function ring(k: Kit, key: string, wall: Ring, paint: Paint): void {
  k.add(key, alongX(revolve([...wall, wall[0]!], paint, { crease: 0.5 })), { shell: true });
  k.add(key, join(...[1, -1].map((s) => sheet(wall.map(([r, x]) => [x, r * s] as const), pale(paint)))), { role: 'inside', material: MAT.shell });
}
const ends = (dn: number, half: number): Geo => join(put(flange(dn), half - flangeThickness(dn)), put(flange(dn), -half, 0, 0, 0, Math.PI));

/** What flows through, on the cut plane: a tint and drifting bits. Returns the function that moves it. */
function stream(k: Kit, ctx: Parameters<MachineBuilder>[0], key: string, half: number, ri: number, dip = 0): (f: FrameContext) => void {
  const { connection } = ctx.on!;
  const colour = MEDIA[connection.medium].colour as Paint;
  k.add(key, sheet([[-half, -ri], [half, -ri], [half, ri], [-half, ri]], colour), { role: 'inside', material: MAT.glass, at: [0, 0, -0.002] });
  const n = isHigh() ? 26 : 13;
  const bits = k.add(key, drop(mix(colour, 'white', 0.5)), { role: 'inside', count: n }) as THREE.InstancedMesh;
  let gone = 0;
  return (f) => {
    if (!f.inside) return;
    gone += markerStep(f.sim.flows[connection.flowKey].fraction, f.dt) * 0.16;
    for (let i = 0; i < n; i++) {
      const x = -half + ((chance(i, 1) * 2 * half + gone) % (2 * half));
      const y = ri * (1.7 * (chance(i, 2) - 0.5) * (1 - 0.35 * dip) - 0.3 * dip);
      place(bits, i, x, y, 0.002, ri * 0.045 * clamp((half - Math.abs(x)) * 30), ri * 0.16, 1, 0, 0);
    }
    bits.instanceMatrix.needsUpdate = true;
  };
}
/** Opens towards the side of the pipe that shows the cut plane */
const facing = (ctx: Parameters<MachineBuilder>[0]): number => ((ctx.on?.dir[0] ?? 1) < 0 ? -1 : 1) * (Math.PI / 2);
function finish(k: Kit, ctx: Parameters<MachineBuilder>[0], top: number, move: (now: number, f: FrameContext) => void): Machine {
  let now = NaN;
  return k.finish({
    cutFacing: facing(ctx), cutAngle: 3.12, labelAnchor: [0, ctx.item.size[1] / 2 + top + 0.2, 0],
    update: (f) => { now = Number.isNaN(now) ? f.open : now + (f.open - now) * Math.min(1, f.dt * 3); move(now, f); },
  });
}

/** Slurry: a steel plate with a sharp edge slides across. It stands up between the yoke posts while the valve is open. */
const knifeGate: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half] = [pipeRadius(dn), valveHalf(dn)];
  const [ri, g] = [r * 0.88, 0.03];
  k.add('body', ends(dn, half), { shell: true });
  for (const s of [-1, 1]) ring(k, 'body', (s < 0 ? [[ri, -half], [r, -half], [r, -g], [r * 1.7, -g], [r * 1.7, -0.012], [ri, -0.012]] : [[ri, 0.012], [r * 1.7, 0.012], [r * 1.7, g], [r, g], [r, half], [ri, half]]) as Ring, 'machineDark');
  k.add('body', join(...[-1, 1].map((s) => put(box(g - 0.012, r * 1.5, r * 2.9, 'machineDark'), s * (g + 0.012) / 2, r * 0.75)), ...[-1, 1].map((s) => put(box(g * 2, r * 1.5, 0.02, 'machineDark'), 0, r * 0.75, s * r * 1.45))), { shell: true });
  const [neck, bridge] = [r * 2.25, r * 5.9];
  k.add('body', join(put(box(0.03 + g * 2, 0.03, r * 3.1, 'steelDark'), 0, neck), put(cyl(0.012, 0.025, 'steel', 0.012, 6), 0, neck + 0.03, -r * 0.8), put(box(0.06, 0.035, r * 3, 'machineDark'), 0, bridge)));
  // The near post goes with the cut, or it would hide the plate
  k.add('body', join(...[-1, 1].map((s) => put(box(0.035, bridge - neck, 0.03, 'machineDark'), 0, neck, s * r * 1.4))), { shell: true });
  const w = r * 1.1;
  const blade = Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (Math.PI * i) / 12; return [w * Math.cos(a), w * Math.sin(a)] as const; });
  const gate = k.add('gate', put(prism([...blade, [w, r * 3.2], [-w, r * 3.2]], 0.016, 'stainless'), 0, 0, 0, 0, Math.PI / 2), { role: 'moving' });
  k.label('gate', [0.01, r * 2.6, 0], gate);
  const stem = k.add('rising-stem', join(rod([0, r * 3.1, 0], [0, r * 6.4, 0], 0.013, 'brass', 8), put(box(0.05, 0.05, 0.06, 'steelDark'), 0, r * 3.1)), { role: 'moving' });
  k.label('rising-stem', [0, r * 6.4, 0], stem);
  const chain = ctx.item.id === 'v-transfer';
  const R = 0.09 + dn * 0.0004;
  const wheel = k.add(chain ? 'chain-wheel' : 'handwheel', chain ? put(join(handwheel(R, 'warnRed'), ...Array.from({ length: 10 }, (_, i) => put(box(0.03, 0.03, 0.02, 'steelDark'), R * Math.cos(i * 0.628), 0, R * Math.sin(i * 0.628)))), 0, 0, 0, Math.PI / 2) : handwheel(R, 'warnRed'), { role: 'moving', at: chain ? [0, bridge + 0.06, r * 1.4 + 0.14] : [0, bridge + 0.04, 0] });
  if (chain) {
    // High up on the rack: a loop of chain hangs down to where staff can reach it
    const low = 1.2 - ctx.item.position[1] - ctx.item.size[1] / 2;
    k.add('chain-wheel', join(put(casing(0.13, 0.12, r * 1.4 + 0.16, 'machineDark', 0.02), 0, bridge + 0.02, (r * 1.4) / 2), ...[-1, 1].map((s) => rod([s * R, bridge + 0.06, r * 1.4 + 0.15], [s * R, low, r * 1.4 + 0.15], 0.011, 'steel', 5)), rod([-R, low, r * 1.4 + 0.15], [R, low, r * 1.4 + 0.15], 0.011, 'steel', 5)));
    k.label('chain-wheel', [R, bridge + 0.06, r * 1.4 + 0.16]);
    k.add('flushing-point', join(rod([-half * 0.6, 0, 0], [-half * 0.6, r * 1.3, -r * 1.3], 0.03, 'steel', 8), rod([-half * 0.6, r * 1.3, -r * 1.3], [-half * 0.6, r * 1.45, -r * 1.45], 0.045, 'warnRed', 8)));
    k.label('flushing-point', [-half * 0.6, r * 1.45, -r * 1.45]);
  } else k.label('handwheel', [R, 0, 0], wheel);
  k.label('body', [half * 0.6, r, 0]); k.label('body', [0, r * 1.4, r * 1.46]);
  k.explode('gate', [0, r * 2.2, 0]); k.explode('rising-stem', [0, r * 4.6, 0]); k.explode(chain ? 'chain-wheel' : 'handwheel', [0, r * 5.4, 0]);
  const flow = stream(k, ctx, 'body', half, ri);
  return finish(k, ctx, bridge, (now, f) => {
    gate.position.y = stem.position.y = now * r * 2.3;
    wheel.rotation[chain ? 'z' : 'y'] = now * 9;
    flow(f);
  });
};

/** Gas from the digesters: a disc on an upright shaft, turned by a lever. */
const butterfly: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half] = [pipeRadius(dn), valveHalf(dn)];
  const ri = r * 0.9;
  k.add('body', ends(dn, half), { shell: true });
  ring(k, 'body', [[ri, -half], [r, -half], [r, -0.05], [r * 1.42, -0.04], [r * 1.42, 0.04], [r, 0.05], [r, half], [ri, half]], 'machineDark');
  const top = r * 1.42 + 0.1;
  k.add('body', join(put(cyl(0.035, top - r * 1.4, 'machineDark'), 0, r * 1.4), put(cyl(0.075, 0.014, 'steel'), 0, top)));
  k.label('body', [half * 0.6, r, 0]); k.label('body', [0.03, r * 1.4, 0]);
  const disc = k.add('disc', join(put(alongX(revolve([[0, -0.018], [ri * 0.6, -0.012], [ri * 0.97, -0.006], [ri * 0.97, 0.006], [ri * 0.6, 0.012], [0, 0.018]], 'brass', { crease: 1 })), 0, 0), rod([0, -r * 1.3, 0], [0, top, 0], 0.016, 'stainless', 8)), { role: 'moving' });
  k.label('disc', [0, 0, -ri * 0.5], disc); k.label('disc', [0, -ri * 0.4, 0.03], disc);
  const l = 0.2 + dn * 0.0007;
  const lever = k.add('lever', join(put(cyl(0.032, 0.035, 'steelDark'), 0, top + 0.012), put(box(l, 0.018, 0.034, 'safety'), l / 2, top + 0.03)), { role: 'moving' });
  k.label('lever', [l * 0.8, top + 0.05, 0], lever);
  if (ctx.item.id === 'v-gas-primary') {
    k.add('lock', join(put(box(0.05, 0.05, 0.022, 'warnRed'), 0.1, top - 0.055, 0.035), put(hoop(0.018, 0.005, 'steel'), 0.1, top - 0.004, 0.03, Math.PI / 2), put(box(0.05, 0.05, 0.008, 'steel'), 0.1, top - 0.005, 0.02)));
    k.explode('lock', [0.1, 0, 0.2]);
  }
  k.explode('lever', [0, 0.3, 0]); k.explode('disc', [0, 0, 0.45]);
  const flow = stream(k, ctx, 'body', half, ri);
  // Disc edge-on and lever along the pipe = open
  return finish(k, ctx, top, (now, f) => { disc.rotation.y = now * (Math.PI / 2); lever.rotation.y = (1 - now) * (Math.PI / 2); flow(f); });
};

/** Compressed gas: a ball with a hole, turned by an air drive that a spring closes. */
const ballWithDrive: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half] = [pipeRadius(dn), valveHalf(dn)];
  const [ri, R] = [r * 0.8, r * 1.4];
  const c = Math.sqrt(R * R - ri * ri);
  k.add('body', ends(dn, half), { shell: true });
  ring(k, 'body', [[ri, -half], [r, -half], [r, -c * 1.5], [R * 1.35, -c], [R * 1.35, c], [r, c * 1.5], [r, half], [ri, half], [ri, c * 1.25], [R * 1.06, c * 0.95], [R * 1.06, -c * 0.95], [ri, -c * 1.25]], 'steelDark');
  k.label('body', [half * 0.7, r, 0]);
  const arc = Array.from({ length: 11 }, (_, i) => { const x = -c + (2 * c * i) / 10; return [Math.sqrt(R * R - x * x), x] as const; });
  const ball = new THREE.Group();
  k.part('ball').add(ball);
  k.add('ball', alongX(revolve([...arc, arc[0]!], 'stainless', { crease: 0.9 })), { role: 'inside', shell: true, to: ball });
  // The cut goes through the middle of the ball, so its metal is shown on the cut plane in the open position
  const metal = k.add('ball', join(...[1, -1].map((s) => sheet(arc.map(([q, x]) => [x, q * s] as const), pale('stainless')))), { role: 'inside', material: MAT.shell });
  k.label('ball', [0, R * 0.85, 0.005]);
  k.add('seat-rings', join(...[-1, 1].map((s) => put(alongX(revolve([[ri, 0], [r * 1.12, 0], [r * 1.12, 0.012], [ri, 0.012], [ri, 0]], 'brass')), s * c * 1.03 - 0.006))), { role: 'inside' });
  k.label('seat-rings', [c * 1.05, r * 1.05, 0.02]);
  const drive = shutdownValve(dn);
  drive.body.dispose();
  k.add('actuator', join(drive.drive, rod([0, R, 0], [0, r * 1.45 + 0.1, 0], 0.028, 'steel')));
  k.label('actuator', [0.05, r * 1.45 + 0.09 + 2 * (0.055 + dn * 0.00022), 0]);
  const pointer = k.add('actuator', drive.moving, { role: 'moving' });
  k.explode('actuator', [0, 0.3, 0]); k.explode('ball', [0, 0, 0.35]); k.explode('seat-rings', [0, 0, 0.35]);
  const flow = stream(k, ctx, 'body', half, ri);
  return finish(k, ctx, 0.4, (now, f) => { ball.rotation.y = (1 - now) * (Math.PI / 2); metal.visible = now > 0.95; drive.pose(pointer, now); flow(f); });
};

export const isolationValve: MachineBuilder = (ctx) =>
  (ctx.item.id === 'v-upgrading-inlet' ? ballWithDrive : ['slurry', 'digestate'].includes(ctx.on?.connection.medium ?? '') ? knifeGate : butterfly)(ctx);

/** Raised arrow on the body: the only way through */
const arrow = (a: number): Geo => put(prism([[-a, -a * 0.3], [a * 0.2, -a * 0.3], [a * 0.2, -a * 0.75], [a, 0], [a * 0.2, a * 0.75], [a * 0.2, a * 0.3], [-a, a * 0.3]], 0.012, 'safety'), 0, 0, 0, -Math.PI / 2);

/** Hinged flap that the flow lifts and its own weight closes. */
const swingCheck: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half] = [pipeRadius(dn), valveHalf(dn)];
  const ri = r * 0.88;
  const [xs, py] = [-half * 0.42, r * 1.2]; // seat, and height of the hinge
  k.add('body', ends(dn, half), { shell: true });
  ring(k, 'body', [[ri, -half], [r, -half], [r, -half * 0.75], [r * 1.72, xs], [r * 1.72, half * 0.55], [r, half * 0.85], [r, half], [ri, half], [ri, half * 0.8], [r * 1.56, half * 0.48], [r * 1.56, xs + 0.012], [ri, xs + 0.004]], 'machineDark');
  k.label('body', [half * 0.75, r * 1.2, 0]); k.label('body', [half * 0.2, -r * 1.65, 0]);
  k.add('cleaning-cover', join(put(cyl(r * 1.15, r * 0.35, 'machineDark'), half * 0.06, r * 1.55), put(cyl(r * 1.4, 0.022, 'steel'), half * 0.06, r * 1.9), put(boltCircle(r * 1.22, r * 1.9 + 0.022, 8, 0.011), half * 0.06), put(arrow(r * 0.8), half * 0.06, r * 1.9 + 0.028)));
  k.label('cleaning-cover', [half * 0.06, r * 1.9 + 0.03, 0]);
  k.add('seat', alongX(revolve([[ri, xs], [ri * 1.24, xs], [ri * 1.24, xs + 0.014], [ri, xs + 0.014], [ri, xs]], 'brass')), { role: 'inside' });
  k.label('seat', [xs + 0.01, -ri * 1.15, 0.02]);
  k.add('hinge', rod([xs + 0.034, py, -r * 0.8], [xs + 0.034, py, r * 0.8], 0.013, 'stainless', 8), { role: 'inside' });
  k.label('hinge', [xs + 0.034, py, r * 0.8]);
  const flap = k.add('flap', join(put(alongX(cyl(ri * 1.17, 0.018, 'safety')), -0.018, -py), bar([0.006, 0, 0], [0.006, -py, 0], r * 0.5, 0.02, 'steel'), put(alongX(cyl(r * 0.22, 0.02, 'steelDark')), 0, -py)), { role: 'inside', at: [xs + 0.034, py, 0] });
  k.label('flap', [0.01, -py, 0.02], flap);
  k.explode('cleaning-cover', [0, 0.3, 0]); k.explode('flap', [0, 0, 0.35]); k.explode('hinge', [0, 0, 0.35]); k.explode('seat', [-0.02, 0, 0.35]);
  const flow = stream(k, ctx, 'body', half, ri, 1);
  return finish(k, ctx, r * 1.9, (now, f) => { flap.rotation.z = 1.12 * now * (0.55 + 0.45 * clamp(f.sim.flows[ctx.on!.connection.flowKey].fraction)); flow(f); });
};

/** For very high pressure: a small plug in a thick block, held shut by a light spring. */
const plugCheck: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const [r, half] = [pipeRadius(dn), valveHalf(dn)];
  const [ri, R, xs] = [r * 0.62, r * 2.4, -half * 0.3];
  k.add('body', ends(dn, half), { shell: true });
  ring(k, 'body', [[ri, -half], [r, -half], [r, -half * 0.75], [R, -half * 0.7], [R, half * 0.7], [r, half * 0.75], [r, half], [ri, half], [ri, half * 0.55], [r * 1.5, half * 0.5], [r * 1.5, xs + 0.006], [ri, xs]], 'machine');
  k.add('body', put(arrow(R * 0.7), 0, R));
  k.label('body', [half * 0.4, R, 0]);
  k.add('seat', alongX(revolve([[ri, xs], [r * 1.5, xs + 0.006], [r * 1.5, xs + 0.012], [ri * 1.2, xs + 0.008], [ri, xs]], 'brass')), { role: 'inside' });
  k.label('seat', [xs + 0.004, -r * 1.2, 0.005]);
  const plug = k.add('plug', alongX(revolve([[0, -0.004], [ri * 0.75, 0], [r * 1.25, 0.012], [r * 1.25, 0.028], [ri * 0.7, 0.03], [0, 0.03]], 'safety')), { role: 'inside' });
  k.label('plug', [0.02, r, 0.005], plug);
  const [s0, s1] = [xs + 0.034, half * 0.5];
  const spring = k.add('spring', tube(Array.from({ length: isHigh() ? 73 : 37 }, (_, i) => { const t = i / (isHigh() ? 72 : 36); return [t * (s1 - s0), r * 0.95 * Math.cos(t * 37.7), r * 0.95 * Math.sin(t * 37.7)] as const; }), 0.0032, 'stainless', { seg: 5 }), { role: 'inside' });
  k.label('spring', [(s1 - s0) * 0.6, r * 0.95, 0], spring);
  k.explode('plug', [0, 0, 0.12]); k.explode('spring', [0, 0, 0.2]); k.explode('seat', [0, 0, 0.06]);
  const flow = stream(k, ctx, 'body', half, ri);
  return finish(k, ctx, R, (now, f) => {
    const lift = now * 0.022;
    plug.position.x = xs + 0.004 + lift;
    spring.position.x = s0 + lift;
    spring.scale.x = (s1 - s0 - lift) / (s1 - s0);
    flow(f);
  });
};
export const nonReturnValve: MachineBuilder = (ctx) => (ctx.item.id === 'nrv-cascade' ? plugCheck : swingCheck)(ctx);

/** Half the length of a magnetic meter */
export const METER_HALF = 0.2;
/** Open lined tube between two coils; two small electrodes pick up the voltage. */
export const magneticMeter: MachineBuilder = (ctx) => {
  const { k, dn } = onPipe(ctx);
  const r = pipeRadius(dn);
  const [ri, R, w] = [r * 0.84, r * 1.95, METER_HALF * 0.62];
  k.add('meter-tube', ends(dn, METER_HALF), { shell: true });
  ring(k, 'meter-tube', [[ri, -METER_HALF], [r, -METER_HALF], [r, METER_HALF], [ri, METER_HALF]], 'stainless');
  // Rubber lining, so that the voltage cannot leak away through the steel
  ring(k, 'meter-tube', [[ri * 0.93, -METER_HALF], [ri, -METER_HALF], [ri, METER_HALF], [ri * 0.93, METER_HALF]], 'tractor');
  k.label('meter-tube', [METER_HALF * 0.8, r, 0]);
  ring(k, 'coil-housing', [[r, -w], [R, -w], [R, w], [r, w], [r, w - 0.008], [R - 0.008, w - 0.008], [R - 0.008, -w + 0.008], [r, -w + 0.008]], 'machine');
  k.add('coil-housing', join(...[Math.PI, 0].flatMap((a) => [1.12, 1.35, 1.58].map((q) => put(alongX(revolve([[r * q, -w * 0.72], [r * (q + 0.17), -w * 0.72], [r * (q + 0.17), w * 0.72], [r * q, w * 0.72], [r * q, -w * 0.72]], 'brass', { from: a - 0.85, sweep: 1.7, seg: isHigh() ? 14 : 7 })), 0, 0)))), { role: 'inside' });
  // Lines of the magnetic field, from the upper coil to the lower one
  k.add('coil-housing', join(...[-0.6, 0, 0.6].flatMap((x) => Array.from({ length: 7 }, (_, i) => rod([x * w, r - (i + 0.2) * (r / 3.5), 0.004], [x * w, r - (i + 0.75) * (r / 3.5), 0.004], 0.0035, 'water', 5)))), { role: 'inside' });
  k.label('coil-housing', [w * 0.5, r * 1.6, 0.02]); k.label('coil-housing', [0, R, 0]);
  const electrode = (s: number): Geo => rod([0, 0, s * ri * 0.9], [0, 0, s * r * 1.5], r * 0.13, 'safety', 10);
  k.add('electrodes', electrode(-1), { role: 'inside' });
  k.add('electrodes', electrode(1), { role: 'inside', shell: true });
  k.label('electrodes', [0, 0, -ri * 0.88]);
  k.add('display', put(transmitter(Math.max(0.16, ctx.item.size[1] / 2 - R + 0.06), 'machine'), 0, R - 0.01));
  k.explode('display', [0, 0.25, 0]); k.explode('coil-housing', [0, 0, 0]); k.explode('electrodes', [0, 0, -0.2]);
  const flow = stream(k, ctx, 'meter-tube', METER_HALF, ri * 0.93);
  return k.finish({ cutFacing: facing(ctx), cutAngle: 3.12, labelAnchor: [0, ctx.item.size[1] + 0.2, 0], update: flow });
};
/** These hold their own piece of the pipe, so the line is drawn with a gap there: half its length, or 0 */
export const holdsPipe = (item: { readonly id: string; readonly type: string }, dn: number): number =>
  item.type === 'valve-isolation' || item.type === 'valve-check' ? valveHalf(dn) : item.type === 'flame-arrestor' ? 0.3 : METERS.has(item.id) ? METER_HALF : 0;
const METERS = new Set(['ft-feed', 'ft-recycle']);
