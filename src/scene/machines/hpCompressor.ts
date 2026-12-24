/** High-pressure compressor with four stages in a row, and the coolers between them. Pressures and temperatures come from the engine, stage by stage. */
import type * as THREE from 'three';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import type { Sim } from '../../sim';
import { roundCorners } from '../core/route';
import { MAT, axialFan, box, cabinet, casing, chance, cyl, disc, dishedVessel, drop, fading, isHigh, join, louvre, mix, motor, place, plinth, put, repeat, revolve, rod, screen, sheet, sign, skid, transmitter, tube } from '../parts';
import type { Geo, Paint } from '../parts';
import { clamp, medium, METHANE, streams } from './gas';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

const CBG = medium('biomethane');
const PI = Math.PI;
/** Bore radius of each stage, drawn to scale with each other: every cylinder takes in the same gas, packed tighter than before */
const BORE = [0.29, 0.19, 0.13, 0.09] as const;
const X = [-1.15, -0.5, 0.1, 0.65] as const;
const STAGES = [0, 1, 2, 3] as const;
/** Pipes between the compressor and the coolers: outer radius, height of the cooler, distance from the middle */
const PIPE = [0.046, 0.036, 0.029, 0.024] as const;
const TIER = [0.85, 1.15, 1.45, 1.75] as const;
const lane = (i: number): number => 0.2 + 0.13 * i;
/** The intercoolers stand here, seen from the compressor */
const COOLER: Vec3 = [2.5, 0.3, 0];

/** 0 = cool, 1 = at the trip limit */
const heat = (t: number): number => clamp((t - 40) / (d('hpTempTrip') - 40));
/** Gas after its cooler. With a failed fan it comes back almost as hot as it went in; the engine uses the same rule */
const cooled = (sim: Sim): number => 40 + (1 - sim.state.coolerHealth) * Math.max(0, sim.state.hpTemp - 40);
const hotPaint = mix(CBG, 'lampRed', 0.85);

export const hpCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [axis, throwR, rodL, deck, crown] = [0.9, 0.12, 0.55, 1.3, 1.7]; // crank height, crank radius, rod length, foot and top of the cylinders
  k.add('crankcase', join(plinth(8.1, 0.1, 3.1), put(skid(7.9, 2.9, 0.2), 0, 0.1), put(box(2.7, 0.26, 0.8, 'machineDark'), -0.25, 0.3)));
  // ---- weather roof on posts; the safety valve stands on its frame. The near side opens with the machine
  const beams = (z: number): Geo => join(put(box(5.1, 0.12, 0.12, 'galvanised'), -1.35, 2.62, z), ...[-3.85, 1.15].map((x) => put(box(0.12, 2.35, 0.12, 'galvanised'), x, 0.3, z)));
  k.add('canopy', join(beams(-1.35), beams(1.35), ...[-3.85, -2, -1.5, 1.15].map((x) => put(box(0.1, 0.1, 2.8, 'galvanised'), x, 2.64))), { shell: true });
  k.add('canopy', join(put(box(2.72, 0.04, 3.0, 'roof'), -0.17, 2.75), ...(isHigh() ? Array.from({ length: 9 }, (_, i) => put(box(0.05, 0.05, 3.0, 'roof'), -1.45 + i * 0.32, 2.77)) : [])), { shell: true, explode: [0, 2.3, 0] });
  // ---- motor, flywheel, crankcase
  k.add('motor', join(put(motor(0.42, 1.0, 0.6).body, -2.02, axis), put(box(1.0, 0.12, 0.8, 'machineDark'), -2.5, 0.28)));
  const wheel = k.add('flywheel', join(put(disc(0.5, 0.13, 'steelDark')), put(disc(0.2, 0.18, 'steel'), -0.025), ...[0, 1, 2, 3].map((i) => put(box(0.014, 0.28, 0.07, 'safety'), 0.133, 0.14).rotateX((i * PI) / 2))), { role: 'moving', at: [-1.86, axis, 0] });
  k.add('crankcase', join(put(casing(2.5, 0.76, 0.76, 'machine', 0.06), -0.25, 0.54), put(sign(ctx.item.tag!, 0.2, 'white'), -0.25, 0.8, 0.39)), { shell: true });
  k.add('crankcase', join(put(sheet([[-1.24, 0.54], [1.24, 0.54], [1.24, 1.3], [-1.24, 1.3]], mix('machineDark', 'steelDark', 0.5)), -0.25, 0, -0.37), put(box(2.4, 0.1, 0.7, mix('crust', 'safety', 0.3)), -0.25, 0.56),
    ...[-1.5, -0.82, -0.2, 0.38, 0.98].map((x) => put(box(0.07, 0.34, 0.5, 'machineDark'), x, 0.56, -0.1))), { role: 'inside' });
  const crank = [0, PI, PI / 2, -PI / 2];
  const web = (x: number, a: number): Geo => put(put(box(0.05, 0.3, 0.15, 'steel'), 0, -0.1), x, 0, 0, a);
  const shaft = k.add('crankshaft', join(rod([-1.76, 0, 0], [-1.28, 0, 0], 0.06, 'stainless'), rod([0.75, 0, 0], [0.98, 0, 0], 0.06, 'stainless'), ...[[-1.02, -0.63], [-0.37, -0.03], [0.23, 0.52]].map(([a, b]) => rod([a!, 0, 0], [b!, 0, 0], 0.06, 'stainless')),
    ...STAGES.flatMap((i) => { const a = crank[i]!; const [y, z] = [throwR * Math.cos(a), throwR * Math.sin(a)]; return [web(X[i] - 0.1, a), web(X[i] + 0.1, a), rod([X[i] - 0.13, y, z], [X[i] + 0.13, y, z], 0.045, 'brass')]; })), { role: 'inside', at: [0, axis, 0] });
  // ---- four cylinders, each narrower than the one before
  const cylinder = (i: number): Geo => {
    const r = BORE[i]! + 0.055;
    const fins = isHigh() ? 6 : 3;
    return join(revolve([[r - 0.012, 0], [r - 0.012, 0.42]], 'machine'), ...Array.from({ length: fins }, (_, j) => put(revolve([[r - 0.012, 0], [r + 0.03, 0.006], [r + 0.03, 0.02], [r - 0.012, 0.026]], 'machine'), 0, 0.05 + (j * 0.32) / (fins - 1))),
      put(casing(2 * r + 0.06, 0.16, 2 * r + 0.06, 'machineDark', 0.02), 0, 0.42), put(cyl(BORE[i]!, 0.44, 'steel'), 0, -0.02));
  };
  STAGES.forEach((i) => {
    const [r, t] = [BORE[i], BORE[i] + 0.05];
    k.add('cylinders', put(cylinder(i), X[i], deck), { shell: true });
    // Cut walls and head
    k.add('cylinders', put(join(...[-1, 1].map((s) => sheet([[s * r, 0], [s * t, 0], [s * t, 0.42], [s * r, 0.42]], mix('machine', 'white', 0.5))), sheet([[-t - 0.03, 0.42], [t + 0.03, 0.42], [t + 0.03, 0.57], [-t - 0.03, 0.57]], mix('machine', 'white', 0.35))), X[i], deck, 0.004), { role: 'inside', material: MAT.shell });
  });
  const pistons = STAGES.map((i) => k.add('pistons', join(cyl(BORE[i] - 0.006, 0.14, 'stainless'), put(cyl(BORE[i] * 0.6, 0.1, 'steel'), 0, -0.1)), { role: 'inside' }));
  const rings = STAGES.map((i) => k.add('piston-seals', join(...[0.03, 0.068, 0.106].map((y) => put(revolve([[BORE[i] - 0.004, 0], [BORE[i] + 0.002, 0], [BORE[i] + 0.002, 0.016], [BORE[i] - 0.004, 0.016]], 'rubber'), 0, y))), { role: 'inside' }));
  const rods = STAGES.map(() => k.add('connecting-rods', join(rod([0, 0, 0], [0, rodL, 0], 0.026, 'steel'), put(disc(0.07, 0.07, 'steel'), -0.035), put(disc(0.04, 0.06, 'steel'), -0.03, rodL)), { role: 'inside' }));
  const PLATES = 8;
  const plates = k.add('cylinder-valves', cyl(1, 1, 'brass'), { role: 'inside', count: PLATES }) as THREE.InstancedMesh;
  k.add('cylinder-valves', join(...STAGES.flatMap((i) => [-1, 1].map((s) => put(join(cyl(BORE[i] * 0.3 + 0.012, 0.05, 'brass'), put(cyl(BORE[i] * 0.2 + 0.012, 0.03, 'steelDark'), 0, 0.05)), X[i] + s * BORE[i] * 0.5, 1.87)))));

  // ---- pipes: hot gas on the far side to its cooler, cool gas back on the near side to the next stage
  const [hot, back] = [fading(hotPaint), fading(hotPaint)];
  const top = 2.24;
  const path = (i: number, out: boolean): Vec3[] => {
    const x = X[out ? i : i + 1]! + (out ? 0.5 : -0.5) * BORE[out ? i : i + 1]!;
    const z = lane(i) * (out ? -1 : 1);
    const p: Vec3[] = [[x, 1.9, 0], [x, top, 0], [x, top, z], [1.24, top, z], [1.24, TIER[i]!, z], [1.42, TIER[i]!, z]];
    return out ? p : p.reverse();
  };
  const bent = (p: readonly Vec3[], r: number): Geo => tube(roundCorners(p, 0.1, 4), r, CBG, { seg: isHigh() ? 10 : 6 });
  const outs = STAGES.map((i) => path(i, true));
  const backs = [0, 1, 2].map((i) => path(i, false));
  const last: Vec3[] = [[1.42, TIER[3], lane(3)], [1.24, TIER[3], lane(3)], [1.24, TIER[3], 1.28], [1.24, 0.44, 1.28], [0, 0.44, 1.28], [0, 1, 1.28], [0, 1, 1.5]];
  k.add('gas-pipes', join(...outs.map((p, i) => bent(p, PIPE[i]!))), { role: 'always', material: hot.material });
  k.add('gas-pipes', join(...backs.map((p, i) => bent(p, PIPE[i]!)), bent(last.slice(0, -1), 0.024)), { role: 'always', material: back.material });
  k.lead('gas-pipes', 'out', [[0, 1, 1.28]], CBG);
  k.lead('gas-pipes', 'in', [[-3.6, 1, 0]], CBG);
  const inlet: Vec3[] = [[-3.45, 2.05, 0], [-3.45, 2.4, 0], [-3.45, 2.4, 0.9], [X[0] - 0.5 * BORE[0], 2.4, 0.9], [X[0] - 0.5 * BORE[0], 2.4, 0], [X[0] - 0.5 * BORE[0], 1.9, 0]];
  k.add('gas-pipes', join(put(dishedVessel(0.24, 1.6, 'vessel'), -3.45, 0.5), put(cyl(0.18, 0.26, 'steelDark'), -3.45, 0.3), bent(inlet, 0.05)));
  // Branch to the safety valve
  k.add('canopy', join(tube(roundCorners([[X[3] + 0.5 * BORE[3], 2.24, -0.02], [X[3] + 0.5 * BORE[3], 2.5, -0.02], [X[3] + 0.5 * BORE[3], 2.5, -0.9], [-2, 2.5, -0.9], [-2, 2.5, 0], [-2, 2.8, 0]], 0.08, 4), 0.02, CBG, { seg: 8 })));
  // ---- gauge panel
  k.add('gauge-panel', join(put(cabinet(0.86, 1.1, 0.3, 'claddingDark'), -3.0, 0.3, 1.12), put(casing(0.9, 0.62, 0.2, 'claddingDark', 0.02), -3.0, 1.4, 1.12), rod([-3, 0.3, 1.45], [-3, 0.5, 1.25], 0.035, medium('electrical'))));
  const show = screen(0.8, 0.52);
  k.add('gauge-panel', show.geo, { role: 'moving', material: show.material, at: [-3.0, 1.71, 1.224] });

  k.explode('gas-pipes', [0, 1.45, 0]); k.explode('cylinder-valves', [0, 1.1, 0], 0.1); k.explode('cylinders', [0, 0.72, 0], 0.2); k.explode('pistons', [0, 0.36, 0], 0.3); k.explode('piston-seals', [0, 0.36, 0], 0.3); k.explode('motor', [-0.35, 0, -0.9]); k.explode('flywheel', [-0.2, 0, 0]); k.explode('gauge-panel', [0, 0, 0.9]);
  k.label('motor', [-2.5, 1.3, 0.15]); k.label('flywheel', [-1.8, 1.36, 0.1]); k.label('crankcase', [0.9, 1.2, 0.0]); k.label('crankcase', [0.9, 1.1, 0.39]); k.label('gauge-panel', [-3, 2.02, 1.22]); k.label('gas-pipes', [-0.4, 2.4, 0.9]); k.label('canopy', [0.9, 2.79, -0.4]);
  k.label('cylinders', [X[0] - 0.34, 1.5, 0.01]); k.label('cylinders', [X[0], 1.6, 0.36]); k.label('cylinder-valves', [X[0] + 0.5 * BORE[0], 1.9, 0.05]); k.label('crankshaft', [0.88, axis + 0.04, 0.05]);
  k.label('pistons', [0, 0.06, 0.18], pistons[1]); k.label('connecting-rods', [0, 0.3, 0.03], rods[0]); k.label('piston-seals', [0.08, 0.11, 0.1], rings[2]);

  const move = streams(k, 'gas-pipes', [...outs.map((points, i) => ({ points, dn: PIPE[i]! * 1887, paint: hotPaint })), ...backs.map((points, i) => ({ points, dn: PIPE[i]! * 1887, paint: CBG })), { points: last, dn: 45, paint: CBG }, { points: inlet, dn: 94, paint: CBG }]);
  // The same number of dots in every cylinder: from stage to stage they stand closer together
  const N = isHigh() ? 22 : 12;
  const dots = k.add('cylinders', drop(METHANE), { role: 'inside', count: 4 * N }) as THREE.InstancedMesh;
  let turn = 0.6;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.1, cutCentre: [-0.3, 0, 0], labelAnchor: [0, 3.1, 0],
    shapes: [{ kind: 'box', x: -1.35, y: 1.4, z: 0, hx: 2.65, hy: 1.4, hz: 1.45 }],
    dispose: () => { hot.material.dispose(); back.material.dispose(); show.dispose(); },
    update: (f) => {
      const { state } = f.sim;
      hot.amount.value = heat(state.hpTemp);
      back.amount.value = heat(cooled(f.sim));
      const on = f.speed > 0.01;
      const tooHot = state.hpTemp > d('hpTempAlarm');
      show.show([...STAGES.map((i) => `${i + 1}:  ${Math.round(state.stagePressure[i]!)} bar   ${Math.round(state.stageTemp[i]!)} °C`), state.hpTripped ? 'STOPPED: too hot' : state.hpUnloaded ? 'WAITING: storage full' : !on ? 'STOPPED' : tooHot ? 'RUNNING HOT' : 'RUNNING'], state.hpTripped ? 'lampRed' : on && !tooHot ? 'lampGreen' : 'lampAmber');
      turn += f.dt * f.speed * SPIN.medium;
      wheel.rotation.x = turn;
      move(() => f.speed, f.dt);
      if (!f.inside) return;
      shaft.rotation.x = turn;
      STAGES.forEach((i) => {
        const a = turn + crank[i]!;
        const [y, z] = [axis + throwR * Math.cos(a), throwR * Math.sin(a)];
        const tilt = -Math.asin(z / rodL);
        rods[i]!.position.set(X[i], y, z);
        rods[i]!.rotation.x = tilt;
        const foot = y + rodL * Math.cos(tilt) - 0.06;
        pistons[i]!.position.set(X[i], foot, 0);
        rings[i]!.position.set(X[i], foot, 0);
        // Space above the piston: 1 = most, and how far the gas is squeezed before the outlet opens
        const [crownY, head] = [foot + 0.14, crown + 0.01];
        const most = head - (axis - throwR + rodL + 0.08);
        const room = (head - crownY) / most;
        const down = Math.sin(a) > 0;
        const SQUEEZED = 0.45;
        const delivers = !down && room < SQUEEZED;
        const spacing = down ? 1 : Math.max(room, SQUEEZED);
        for (let j = 0; j < N; j++) {
          const h = (j + 0.5) / N;
          const y2 = head - 0.012 - h * spacing * most;
          const free = clamp((y2 - crownY) / 0.03);
          const s = i * 40 + j;
          place(dots, i * N + j, X[i] + (BORE[i] - 0.025) * (2 * chance(s, 1) - 1), y2, 0.03 + 0.05 * chance(s, 2), 0.021 * free * (1 - 0.12 * i));
        }
        // Spring plates: the left one opens for gas going in, the right one for gas going out
        const r = BORE[i] * 0.3;
        place(plates, 2 * i, X[i] - 0.5 * BORE[i], crown + (down && on ? -0.03 : 0.004), 0.02, r, 0.014);
        place(plates, 2 * i + 1, X[i] + 0.5 * BORE[i], crown + (delivers && on ? 0.045 : 0.004), 0.02, r, 0.014);
      });
      dots.instanceMatrix.needsUpdate = plates.instanceMatrix.needsUpdate = true;
    },
  });
};

export const hpIntercoolers: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const tiers = TIER.map((y) => y - COOLER[1]);
  const [w, end] = [2.3, 1.02]; // outer width, half the length of the tubes
  const west = 1.42 - COOLER[0];
  k.add('housing', join(...[-1, 1].flatMap((x) => [-1, 1].map((z) => put(box(0.09, 1.72, 0.09, 'steelDark'), x * 1.1, 0, z * 1.16))), ...[-1, 1].map((x) => put(box(0.09, 0.09, 2.3, 'steelDark'), x * 1.1, 0.3))));
  k.add('housing', join(...[-1, 1].map((s) => put(louvre(2.1, 1.25, 'galvanised'), 0, 0.4, s * 1.13, 0, s > 0 ? 0 : PI, 0)), put(sign(ctx.item.tag!, 0.16, 'machineDark'), 0, 1.72, 1.24)), { shell: true });
  // ---- one layer of tubes for each stage: out on the far half, back on the near half
  const [warm, cool] = [fading(hotPaint), fading(hotPaint)];
  const rows = isHigh() ? 4 : 2;
  const tubesOf = (s: number): Geo => join(...tiers.flatMap((y, i) => Array.from({ length: rows }, (_, j) => { const z = s * (0.12 + (0.86 * (j + 0.5)) / rows); return rod([-end, y, z], [end, y, z], PIPE[i]! * 0.85, CBG, isHigh() ? 8 : 5); })));
  k.add('tube-bundles', tubesOf(-1), { role: 'always', material: warm.material });
  k.add('tube-bundles', tubesOf(1), { role: 'always', material: cool.material });
  k.add('headers', join(...tiers.flatMap((y, i) => { const r = PIPE[i]! + 0.03; return [...[-1, 1].map((s) => rod([-end, y, s * 0.12], [-end, y, s * 0.98], r, 'machine')), rod([end, y, -0.98], [end, y, 0.98], r, 'machine'), ...[-1, 1].map((s) => rod([west - 0.02, y, s * lane(i)], [-end, y, s * lane(i)], PIPE[i]!, 'steel'))]; })));
  const plates = isHigh() ? 26 : 12;
  k.add('fins', repeat(box(0.008, 1.2, 1.9, mix('galvanised', 'steel', 0.3)), Array.from({ length: plates }, (_, i): Vec3 => [-0.94 + (1.88 * i) / (plates - 1), 0.4, 0])), { role: 'inside' });
  // ---- fan on top draws the outside air up between the fins
  const deck = 1.7;
  const fan = axialFan(0.92);
  k.add('fan-guard', join(put(box(w, 0.06, 2.4, 'claddingDark'), 0, deck), ...[-1, 1].flatMap((s) => [put(box(w, 0.3, 0.05, 'claddingDark'), 0, deck, s * 1.18), put(box(0.05, 0.3, 2.4, 'claddingDark'), s * 1.13, deck)]), put(fan.ring, 0, deck + 0.4), ...(isHigh() ? [0.2, 0.5, 0.8] : []).map((r) => put(revolve([[r + 0.012, 0], [r, 0]], 'steelDark'), 0, deck + 0.47))), { shell: true });
  const blades = k.add('fan', fan.blades, { role: 'moving', at: [0, deck + 0.36, 0] });
  k.add('fan-motor', join(put(cyl(0.17, 0.26, 'motor'), 0, deck + 0.03), put(box(2.2, 0.06, 0.12, 'steelDark'), 0, deck - 0.02)));
  k.add('temperature-sensors', join(...tiers.map((y, i) => put(transmitter(0.2, 'safety'), -end, y + PIPE[i]!, -0.98))));
  k.explode('fan-guard', [0, 1.1, 0]); k.explode('fan', [0, 0.7, 0]); k.explode('fan-motor', [0, 0.4, 0]); k.explode('fins', [2.5, 0, 0]); k.explode('temperature-sensors', [0, 0, -0.5]); k.explode('housing', [0, 0, 1.3]);
  k.label('tube-bundles', [0.3, tiers[1]!, 1.0]); k.label('fins', [0.94, 1.4, 0.95]); k.label('fan', [0.45, deck + 0.38, 0]); k.label('fan-motor', [0.05, deck + 0.2, 0.17]); k.label('fan-guard', [0.9, deck + 0.4, -0.4]); k.label('headers', [end, tiers[0]!, 0.98]); k.label('temperature-sensors', [-end, tiers[3]! + 0.18, -0.95]); k.label('temperature-sensors', [-end, tiers[0]! + 0.18, -0.95]);
  const N = isHigh() ? 40 : 20;
  const air = k.add('fan', drop(mix(medium('air') as Paint, 'white', 0.35)), { role: 'inside', count: N, to: k.part('air') }) as THREE.InstancedMesh;
  let gone = 0;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.0, labelAnchor: [0, 2.7, 0], dispose: () => { warm.material.dispose(); cool.material.dispose(); },
    update: (f) => {
      blades.rotation.y += f.dt * f.speed * SPIN.medium;
      // The first half of the tubes is on average half cooled
      const [hot, end2] = [heat(f.sim.state.hpTemp), heat(cooled(f.sim))];
      warm.amount.value = hot * 0.75 + end2 * 0.25;
      cool.amount.value = hot * 0.15 + end2 * 0.85;
      if (!f.inside) return;
      gone += f.dt * f.speed * 0.3;
      for (let i = 0; i < N; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const w2 = 0.024 * Math.min(1, f.speed * 4, u * 8, (1 - u) * 6);
        place(air, i, 1.9 * (chance(i, 2) - 0.5), 0.15 + 2.3 * u, 0.2 + 0.85 * chance(i, 3), w2, w2 * 2.2);
      }
      air.instanceMatrix.needsUpdate = true;
    },
  });
};
