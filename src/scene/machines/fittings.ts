/** Small things that open to show how they work: spring safety valves, the hose coupling, and the gas meters of upgrading and dispatch. */
import type * as THREE from 'three';
import { MAT, bar, boltCircle, box, casing, cyl, disc, drop, flange, flangeThickness, follower, hoop, join, mix, pipeRadius, place, prism, put, revolve, rod, screen, sheet, tube } from '../parts';
import type { Geo, Paint, Screen } from '../parts';
import type { Vec3 } from '../../data/equipment';
import { roundCorners } from '../core/route';
import { markerStep } from '../flow';
import { CARBON_DIOXIDE, clamp, medium } from './gas';
import { onPipe } from './inline';
import { Kit } from './kit';
import type { BuildContext, MachineBuilder } from './types';
import { fillingNow } from './vehicles';

const PI = Math.PI;
type Outline = ReadonlyArray<readonly [number, number]>;
/** Flat outline and its mirror image: a round thing cut through the middle */
const both = (o: Outline, paint: Paint): Geo => join(sheet(o, paint), sheet(o.map(([x, y]) => [-x, y] as const), paint));
/** Wire spring standing on y = 0 */
const coil = (r: number, h: number, turns: number, wire: number, paint: Paint): Geo => {
  const n = turns * 14;
  return tube(Array.from({ length: n + 1 }, (_, i): Vec3 => { const a = (2 * PI * turns * i) / n; return [r * Math.cos(a), (h * i) / n, r * Math.sin(a)]; }), wire, paint, { seg: 6 });
};

/** A spring holds a disc on its seat; gas that pushes harder than the spring lifts it and blows off through the vent pipe. */
export const safetyValve: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { id, size } = ctx.item;
  const s = size[1] / 0.6; // drawn for a valve 0.6 m high
  const add = (key: string, g: Geo, o: Parameters<Kit['add']>[2] = {}) => k.add(key, g.scale(s, s, s), o);
  // High pressure needs a stiffer spring and a smaller disc
  const stiff = id === 'psv-hp' || id === 'psv-cascade';
  const bore = stiff ? 0.018 : 0.03;
  const light = mix('fire', 'white', 0.5);
  const body: Outline = [[0.085, 0.05], [0.085, 0.3], [0.07, 0.3], [0.07, 0.5], [0.045, 0.53], [0.045, 0.57], [0.012, 0.57], [0.012, 0.52], [0.055, 0.49], [0.055, 0.31], [0.07, 0.29], [0.07, 0.07], [0.045, 0.07], [0.045, 0.05]];
  add('body', join(revolve([[0.085, 0.05], [0.085, 0.3], [0.07, 0.3], [0.07, 0.5], [0.045, 0.53], [0.045, 0.57], [0, 0.6]], 'fire', { crease: 0.5 }), put(revolve([[0.1, 0], [0.1, 0.02], [0.085, 0.02]], 'steel'), 0, 0.29), rod([0.075, 0.18, 0], [0.15, 0.18, 0], 0.045, 'fire'), put(disc(0.07, 0.02, 'steel'), 0.14, 0.18), rod([-0.01, 0.54, 0], [-0.12, 0.585, 0], 0.009, 'steelDark', 6)), { shell: true });
  add('body', put(both(body, light), 0, 0, 0.001), { role: 'inside', material: MAT.shell });
  add('body', join(cyl(0.095, 0.025, 'steel'), boltCircle(0.075, 0.025, 6, 0.009), revolve([[bore + 0.018, 0.02], [bore + 0.018, 0.2], [bore, 0.2], [bore, 0.02]], 'steel')));
  add('seat', put(revolve([[bore, 0], [bore + 0.022, 0], [bore + 0.014, 0.014], [bore, 0.014], [bore, 0]], 'brass'), 0, 0.198));
  const discAt = 0.212 * s;
  const plug = add('disc', join(cyl(bore + 0.02, 0.022, 'stainless'), put(cyl(bore + 0.012, 0.02, 'stainless', 0.02), 0, 0.022), rod([0, 0.03, 0], [0, 0.35, 0], 0.008, 'stainless', 8)), { role: 'moving', at: [0, discAt, 0] });
  const [from, to] = [0.262, 0.48];
  const spring = add('spring', join(coil(0.038, to - from, stiff ? 5 : 7, stiff ? 0.0095 : 0.0062, 'safety'), put(cyl(0.048, 0.008, 'steelDark'), 0, -0.004)), { role: 'moving', at: [0, from * s, 0] });
  add('spring', put(cyl(0.05, 0.01, 'steelDark'), 0, to), { role: 'inside' });
  // Vent pipe with a slanted mouth, or with a light cap that gas pushes open
  const [vent, high] = [id === 'psv-hp' || id === 'psv-cascade' ? 'vent-pipe' : 'vent-outlet', id === 'psv-feed-compressor' ? 1.0 : 1.15];
  add(vent, join(tube(roundCorners([[0.16, 0.18, 0], [0.24, 0.18, 0], [0.24, high, 0]], 0.05, 5), 0.036, 'galvanised', { seg: 10 }), put(disc(0.07, 0.02, 'steel'), 0.162, 0.18), put(cyl(0.006, 0.05, 'steelDark'), 0.24, 0.085)));
  if (id === 'psv-cascade') {
    add('rain-cap', join(put(revolve([[0.052, 0], [0.052, 0.012], [0, 0.034]], 'safety'), 0.24, high), rod([0.288, high - 0.04, 0], [0.288, high + 0.006, 0], 0.006, 'steelDark', 5)));
    k.explode('rain-cap', [0, 0.3 * s, 0]); k.label('rain-cap', [0.24 * s, (high + 0.03) * s, 0.02]);
  }
  if (id === 'psv-buffer') {
    add('seal-and-tag', join(tube([[0.05, 0.55, 0.0], [0.075, 0.51, 0.05], [0.09, 0.44, 0.075]], 0.003, 'steel', { seg: 4 }), put(box(0.07, 0.09, 0.006, 'white'), 0.095, 0.35, 0.09, -0.12, 0.5), ...[0, 1, 2].map((i) => put(box(0.045, 0.006, 0.003, 'steelDark'), 0.098, 0.38 + 0.02 * i, 0.096, -0.12, 0.5)), put(cyl(0.011, 0.012, 'lampRed'), 0.072, 0.505, 0.05)));
    k.explode('seal-and-tag', [0.1, 0, 0.35]); k.label('seal-and-tag', [0.1 * s, 0.42 * s, 0.1 * s]);
  }
  k.explode(vent, [0.3 * s, 0, 0]); k.explode('disc', [0, 0.18 * s, 0.3 * s]); k.explode('spring', [0, 0.32 * s, 0.3 * s]); k.explode('body', [0, 0, 0]); k.explode('seat', [0, 0.06 * s, 0.3 * s]);
  k.label('spring', [0.03 * s, 0.1 * s, 0.045 * s], spring); k.label('disc', [-0.03 * s, 0.012 * s, (bore + 0.02) * s], plug); k.label('seat', [bore * s, 0.205 * s, (bore + 0.01) * s]); k.label(vent, [0.24 * s, high * 0.8 * s, 0.036 * s]);
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.1, labelAnchor: [0, size[1] + 0.5, 0], shapes: [{ kind: 'box', x: 0.1 * s, y: size[1] * 0.6, z: 0, hx: 0.2 * s, hy: size[1] * 0.6, hz: 0.1 * s }],
    update: (f) => { const up = 0.02 * f.open; plug.position.y = discAt + up * s; spring.position.y = (from + up) * s; spring.scale.y = 1 - up / (to - from); },
  });
};

/** Frame on the pipe, and which side of it opens and carries the display: +1 or -1 along its z axis */
function meter(ctx: BuildContext): { k: Kit; dn: number; side: 1 | -1 } {
  const { k, dn } = onPipe(ctx);
  return { k, dn, side: (ctx.on?.dir[0] ?? 1) < 0 ? -1 : 1 };
}
/** Two halves held together by thin pins, with a spring valve in each that closes when they part. */
export const breakawayCoupling: MachineBuilder = (ctx) => {
  const { k, side } = meter(ctx);
  const front = side * 0.031; // just in front of the hose, which runs through it
  const half = (m: 1 | -1, paint: Paint): Geo => put(revolve([[0.03, 0.15], [0.045, 0.14], [0.062, 0.11], [0.062, 0.012], [0.03, 0.012]].reverse() as Array<[number, number]>, paint, { crease: 0.5 }), 0, 0, 0, 0, 0, m > 0 ? -PI / 2 : PI / 2);
  k.add('truck-half', half(1, 'safety'), { shell: true });
  k.add('fixed-half', half(-1, 'machine'), { shell: true });
  const wall = (m: number, paint: Paint): Geo => put(both([[0.028, 0.012], [0.054, 0.012], [0.054, 0.108], [0.036, 0.14], [0.026, 0.14], [0.028, 0.1]], paint), 0, 0, front, 0, 0, m > 0 ? -PI / 2 : PI / 2);
  k.add('truck-half', join(wall(1, mix('safety', 'white', 0.45)), put(sheet([[0.012, -0.028], [0.14, -0.026], [0.14, 0.026], [0.012, 0.028]], medium('biomethane')), 0, 0, front - side * 0.001)), { role: 'inside', material: MAT.shell });
  k.add('fixed-half', join(wall(-1, mix('machine', 'white', 0.45)), put(sheet([[-0.14, -0.026], [-0.012, -0.028], [-0.012, 0.028], [-0.14, 0.026]], medium('biomethane')), 0, 0, front - side * 0.001)), { role: 'inside', material: MAT.shell });
  k.add('shear-pins', join(...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * PI) / 3 + 0.5; return rod([-0.03, 0.055 * Math.cos(a), 0.055 * Math.sin(a)], [0.03, 0.055 * Math.cos(a), 0.055 * Math.sin(a)], 0.006, 'warnRed', 6); }), put(revolve([[0.05, -0.012], [0.05, 0.012]], 'warnRed'), 0, 0, 0, 0, 0, -PI / 2)));
  // Held open while the halves are joined: each plug pushes the other one back against its spring
  k.add('spring-valves', join(...[-1, 1].map((m) => put(join(put(cyl(0.017, 0.022, 'stainless', 0.006), 0, 0.02, 0, PI), put(cyl(0.017, 0.012, 'stainless'), 0, 0.02), put(coil(0.013, 0.07, 5, 0.0028, 'steelDark'), 0, 0.034), put(cyl(0.02, 0.006, 'steel'), 0, 0.106)), 0, 0, front + side * 0.008, 0, 0, m > 0 ? -PI / 2 : PI / 2))), { role: 'inside' });
  k.explode('truck-half', [0.22, 0, 0]); k.explode('fixed-half', [-0.22, 0, 0]); k.explode('spring-valves', [0, 0.18, side * 0.05]);
  k.label('truck-half', [0.09, 0.05, front]); k.label('fixed-half', [-0.09, 0.05, front]); k.label('shear-pins', [0, 0.04, side * 0.05]); k.label('spring-valves', [0.05, 0, front + side * 0.03]);
  return k.finish({ cutFacing: PI / 2, cutAngle: 3.1, cutCentre: [0, 0, side * front], labelAnchor: [0, 0.55, 0] });
};

/** Electronics box with a live screen, on a neck from the meter up to `y`. */
function display(k: Kit, side: number, y0: number, y: number): Screen {
  const s = screen(0.2, 0.11);
  k.add('display', join(rod([0, y0, 0], [0, y, 0], 0.014, 'steel', 8), put(casing(0.24, 0.15, 0.09, 'machine', 0.02), 0, y)));
  k.add('display', s.geo, { role: 'moving', material: s.material, at: [0, y + 0.075, side * 0.047] }).rotation.y = side > 0 ? 0 : PI;
  k.explode('display', [0, 0.25, 0]);
  k.label('display', [0.1, y + 0.13, side * 0.046]);
  return s;
}

/** Vortex meter: a bar across the pipe makes the gas swirl, now on one side, now on the other, and a sensor counts the swirls. */
export const swirlMeter: MachineBuilder = (ctx) => {
  const { k, dn, side } = meter(ctx);
  const [r, t, l, R] = [pipeRadius(dn), flangeThickness(dn), 0.2, 0.085];
  const front = side * (r + 0.003); // the cut runs just in front of the pipe
  k.add('meter-body', join(put(flange(dn), l - t), put(flange(dn), -l, 0, 0, 0, PI)));
  k.add('meter-body', put(revolve([[r, -l], [R, -l * 0.75], [R, l * 0.75], [r, l]], 'machine', { crease: 0.3 }), 0, 0, 0, 0, 0, -PI / 2), { shell: true });
  const strip = (y0: number, y1: number, paint: Paint, z: number): Geo => put(sheet([[-0.15, y0], [0.15, y0], [0.15, y1], [-0.15, y1]], paint), 0, 0, z);
  k.add('meter-body', join(strip(-0.064, 0.064, mix(medium('clean-biogas'), 'white', 0.55), front), strip(0.062, 0.078, mix('machine', 'white', 0.45), front + side * 0.001), strip(-0.078, -0.062, mix('machine', 'white', 0.45), front + side * 0.001)), { role: 'inside', material: MAT.shell });
  // The bar lies towards the viewer, so the swirls pass above and below it
  k.add('bluff-bar', put(prism([[-0.012, 0.02], [-0.012, -0.02], [0.02, -0.007], [0.02, 0.007]], 0.05, 'steelDark'), -0.1, 0, front + side * 0.024), { role: 'inside' });
  k.add('swirl-sensor', join(put(box(0.05, 0.012, 0.04, 'safety'), 0.05, -0.006, front + side * 0.02), rod([0.07, 0.0, front + side * 0.02], [0.07, 0.07, front + side * 0.02], 0.006, 'brass', 6)), { role: 'inside' });
  const N = 8;
  const swirl = k.add('meter-body', join(hoop(0.8, 0.2, 'white', { seg: 14 }), put(cyl(0.3, 0.2, 'white', 0.3, 8), 0, 0.1)).rotateX(PI / 2), { role: 'inside', count: N }) as THREE.InstancedMesh;
  const show = display(k, side, R, 0.17);
  k.explode('bluff-bar', [0, 0, side * 0.18]); k.explode('swirl-sensor', [0, 0, side * 0.26]);
  k.label('meter-body', [0.12, 0.07, front + side * 0.004]); k.label('bluff-bar', [-0.1, 0.01, front + side * 0.05]); k.label('swirl-sensor', [0.05, 0.004, front + side * 0.042]);
  let gone = 0;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.1, cutCentre: [0, 0, front * side], labelAnchor: [0, ctx.item.size[1] + 0.25, 0], dispose: () => show.dispose(),
    update: (f) => {
      const { value, fraction } = f.sim.flows.upgradingGas;
      show.show([`${Math.round(value / 5) * 5}`, 'Nm³/h']);
      if (!f.inside) return;
      gone += markerStep(fraction, f.dt) * 0.55;
      for (let i = 0; i < N; i++) {
        const u = (i / N + gone) % 1;
        const way = i % 2 ? 1 : -1;
        const w = (0.006 + 0.012 * u) * Math.min(1, u * 8, (1 - u) * 5) * Math.min(1, fraction * 10);
        place(swirl, i, -0.07 + 0.21 * u, way * (0.018 + 0.016 * u), front + side * 0.012, w);
      }
      swirl.instanceMatrix.needsUpdate = true;
    },
  });
};

/** Mass meter: gas flows through two shaking tubes, and its weight twists them. The real shaking is far too fast to see; here it is slow. */
export const massMeter: MachineBuilder = (ctx) => {
  const { k, dn, side } = meter(ctx);
  const [t, l, z] = [flangeThickness(dn), 0.2, 0.026];
  const pipe = medium('biomethane');
  k.add('housing', join(put(flange(dn), l - t), put(flange(dn), -l, 0, 0, 0, PI), put(casing(0.32, 0.08, 0.085, 'machine', 0.015), 0, -0.04)));
  k.add('housing', put(casing(0.36, 0.25, 0.12, 'machine', 0.04), 0, -0.275), { shell: true });
  k.add('housing', put(box(0.34, 0.23, 0.004, mix('machine', 'white', 0.55)), 0, -0.27, side * -0.05), { role: 'inside' });
  const bent = tube(roundCorners([[-0.07, -0.03, 0], [-0.13, -0.09, 0], [-0.13, -0.22, 0], [0.13, -0.22, 0], [0.13, -0.09, 0], [0.07, -0.03, 0]], 0.05, 5), 0.0125, pipe, { seg: 8 });
  const tubes = [-1, 1].map((s) => k.add('bent-tubes', s > 0 ? bent : bent.clone(), { role: 'inside', at: [0, 0, s * z] }));
  k.add('drive-coil', join(put(cyl(0.02, 0.03, 'brass'), 0, -0.205, 0), put(cyl(0.024, 0.006, 'steelDark'), 0, -0.21, 0), rod([0, -0.18, 0], [0, -0.045, side * -0.02], 0.004, 'warnRed', 5)), { role: 'inside' });
  k.add('twist-sensors', join(...[-0.13, 0.13].map((x) => join(put(box(0.026, 0.03, 0.03, 'safety'), x, -0.165), rod([x * 0.9, -0.14, 0], [x * 0.4, -0.045, side * -0.02], 0.004, 'steelDark', 5)))), { role: 'inside' });
  const show = display(k, side, 0.04, 0.13);
  k.explode('bent-tubes', [0, 0, side * 0.3]); k.explode('drive-coil', [0, -0.06, side * 0.15]); k.explode('twist-sensors', [0, 0, side * 0.15]);
  k.label('bent-tubes', [0.05, -0.22, side * 0.04]); k.label('drive-coil', [0, -0.19, side * 0.03]); k.label('twist-sensors', [-0.13, -0.15, side * 0.045]);
  const flow = follower(2);
  let shake = 0;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.1, cutCentre: [0, 0, -0.05], labelAnchor: [0, ctx.item.size[1] + 0.25, 0], dispose: () => show.dispose(),
    update: (f) => {
      const { filling, amount } = fillingNow(f.sim);
      show.show([amount, filling ? 'FILLING' : 'WAITING'], filling ? 'lampGreen' : 'lampAmber');
      if (!f.inside) return;
      shake += f.dt * 4;
      const twist = 0.09 * flow(f.sim.flows.fillGas.fraction, f.dt);
      tubes.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.x = s * 0.035 * Math.sin(shake); m.rotation.y = s * twist * Math.cos(shake); });
    },
  });
};

/** Infrared analyser: methane swallows part of the light that shines through a sample of the gas. */
export const offgasAnalyser: MachineBuilder = (ctx) => {
  const { k, dn, side } = meter(ctx);
  const r = pipeRadius(dn);
  const y = r + 0.085;
  k.add('sample-tube', join(...[-0.15, 0.15].map((x) => put(revolve([[r + 0.012, -0.02], [r + 0.012, 0.02]], 'steel'), x, 0, 0, 0, 0, -PI / 2)), ...[-1, 1].map((s) => tube(roundCorners([[s * 0.15, r, 0], [s * 0.15, y - 0.045, 0], [s * 0.075, y - 0.045, 0], [s * 0.075, y, 0]], 0.02, 4), 0.009, 'stainless', { seg: 6 })), bar([-0.2, r + 0.03, 0], [0.2, r + 0.03, 0], 0.13, 0.012, 'steelDark')));
  k.add('housing', put(casing(0.42, 0.13, 0.15, 'machine', 0.02), 0, r + 0.036), { shell: true });
  k.add('housing', put(box(0.4, 0.11, 0.004, mix('machine', 'white', 0.55)), 0, r + 0.045, side * -0.06), { role: 'inside' });
  k.add('sample-tube', join(...[-0.1, 0.092].map((x) => put(disc(0.032, 0.008, 'steelDark'), x, y))), { role: 'inside' });
  k.add('sample-tube', put(disc(0.028, 0.19, 'window'), -0.095, y), { role: 'inside', material: MAT.glass });
  k.add('light-source', join(put(box(0.05, 0.06, 0.06, 'steelDark'), -0.16, y - 0.03), put(cyl(0.02, 0.03, 'lampRed'), -0.12, y, 0, 0, 0, PI / 2)), { role: 'inside' });
  k.add('light-sensor', join(put(box(0.05, 0.06, 0.06, 'machineDark'), 0.16, y - 0.03), put(cyl(0.02, 0.025, 'safety'), 0.115, y, 0, 0, 0, -PI / 2)), { role: 'inside' });
  // The light gets weaker on its way: the beam is a cone that narrows with the methane in the gas
  const beam = k.add('light-source', put(cyl(1, 0.19, mix('lampRed', 'white', 0.2)), 0, 0, 0, 0, 0, -PI / 2), { role: 'inside', at: [-0.095, y, 0], material: MAT.glass });
  const N = 9;
  const dots = k.add('sample-tube', drop(CARBON_DIOXIDE), { role: 'inside', count: N }) as THREE.InstancedMesh;
  const show = display(k, side, r + 0.16, r + 0.18);
  k.explode('light-source', [-0.1, 0, side * 0.2]); k.explode('light-sensor', [0.1, 0, side * 0.2]);
  k.label('sample-tube', [0.03, y + 0.026, side * 0.01]); k.label('sample-tube', [0.15, r + 0.02, side * 0.01]); k.label('light-source', [-0.16, y + 0.02, side * 0.031]); k.label('light-sensor', [0.16, y + 0.02, side * 0.031]);
  let gone = 0;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.1, cutCentre: [0, 0, -0.06], labelAnchor: [0, ctx.item.size[1] + 0.25, 0], dispose: () => show.dispose(),
    update: (f) => {
      const ch4 = f.sim.readings.offGasCH4;
      const flow = f.sim.flows.offGas.fraction;
      show.show(['Methane', `${ch4.toFixed(1)} %`], ch4 > 7 ? 'lampAmber' : 'lampGreen');
      if (!f.inside) return;
      const thin = 0.016 * clamp(1 - ch4 / 25, 0.2, 1);
      beam.scale.set(1, thin, thin);
      gone += markerStep(flow, f.dt) * 0.25;
      for (let i = 0; i < N; i++) { const u = (i / N + gone) % 1; const w = 0.0075 * Math.min(1, u * 8, (1 - u) * 8) * Math.min(1, flow * 10); place(dots, i, -0.085 + 0.17 * u, y + 0.014 * Math.sin(i * 2.4), side * 0.018 * Math.cos(i * 2.4), w, w * 1.5, 1, 0, 0); }
      dots.instanceMatrix.needsUpdate = true;
    },
  });
};
