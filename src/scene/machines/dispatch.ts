/** Dispatch section: dryer, analyser, cascade, filling, truck. The high-pressure compressor is in hpCompressor.ts. */
import * as THREE from 'three';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import { newSample, RoutePath, roundCorners } from '../core/route';
import {
  MAT, box, casing, chance, colourOf, cyl, disc, dishedCut, dishedVessel, drop, fading, follower, gauge, hoop, isHigh, join, lamp, mix, pipeRadius, pipeRun, place, plinth, put, revolve, rod, screen, sheet, sign, skid, skirt, tube,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { beadFace, CARBON_DIOXIDE, clamp, medium, METHANE, streams } from './gas';
import { Kit } from './kit';
import type { MachineBuilder } from './types';
import { bottle, cylinderRack, cylinderTruck, fillingNow, TRUCK_AXLES, TRUCK_WHEEL, truckAxle, truckDocked, truckTrip } from './vehicles';

const PI = Math.PI;
const CBG = medium('biomethane');
const EMPTY = mix('steel', 'white', 0.35);
const bent = (points: readonly Vec3[], dn: number, paint: Paint): Geo => pipeRun(roundCorners(points, pipeRadius(dn) * 2.4, 5), dn, paint);
/** Needle of a gauge from 0 to 300 bar */
const highNeedle = (bar: number): number => 1.2 - 2.4 * clamp(bar / 300);

/** Two towers of drying beads that take turns: one dries the gas while the other is warmed, gives up its water and cools down. */
export const gasDryer: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, foot, tall, z, y0, y1] = [0.32, 0.5, 2.3, 0.25, 0.95, 2.35];
  const xs = [-0.5, 0.5];
  k.add('frame', join(plinth(2.5, 0.08, 1.7), put(skid(2.3, 1.4, 0.14), 0, 0.08)));
  const wet = mix('beads', 'water', 0.85);
  const warm = mix('beads', 'lampRed', 0.6);
  const faces = xs.map((x, i) => {
    const key = `tower-${i + 1}`;
    k.add(key, join(put(dishedVessel(r, tall, 'vessel'), 0, foot), put(skirt(r - 0.03, 0.42, 'machineDark'), 0, 0.22), ...[0.85, 2.45].map((y) => put(revolve([[r, 0], [r + 0.02, 0], [r + 0.02, 0.04], [r, 0.04]], 'vesselBand'), 0, y)), put(sign(String(i + 1), 0.26, 'machineDark'), 0, 2.02, r + 0.01), put(cyl(0.07, 0.06, 'steel'), 0, foot + tall - 0.03)).translate(x, 0, z), { shell: true });
    k.add(key, put(join(dishedCut(r, tall, 0.03, 'steelDark'), dishedCut(r, tall, 0.03, 'steelDark', -1)), x, foot, z + 0.006), { role: 'inside', material: MAT.shell });
    k.add('bead-bed', put(cyl(r - 0.035, y1 - y0, mix('beads', 'steelDark', 0.2)), x, y0, z), { role: 'inside', shell: true });
    k.add('bead-bed', join(put(cyl(r - 0.03, 0.03, 'steel'), x, y0 - 0.04, z), put(cyl(r - 0.03, 0.03, 'steel'), x, y1, z)), { role: 'inside' });
    k.add('bead-bed', put(sheet([[-r + 0.03, y0], [r - 0.03, y0], [r - 0.03, y1], [-r + 0.03, y1]], mix('beads', 'steelDark', 0.35)), x, 0, z + 0.004), { role: 'inside', material: MAT.shell });
    k.explode(key, [0, 2.75, 0]);
    return beadFace(k, 'bead-bed', x - r + 0.03, x + r - 0.03, y0, y1, ['beads', wet], { z: z + 0.016 });
  });
  // ---- pipes: one along the bottom brings damp gas, one along the top takes dry gas away; four valves choose the tower
  const [low, high, back] = [0.42, 3.0, -0.3];
  k.lead('gas-pipes', 'in', [[-0.98, 1, 0], [-0.98, 1, back], [-0.98, low, back], [0.5, low, back]], CBG);
  k.lead('gas-pipes', 'out', [[0.98, 1, 0], [0.98, 1, back], [0.98, high, back], [-0.5, high, back]], CBG);
  const legs = xs.map((x) => [[[x, low, back], [x, low, z], [x, foot + 0.06, z]], [[x, foot + tall - 0.04, z], [x, high, z], [x, high, back]]] as Vec3[][]);
  k.add('gas-pipes', join(...legs.flat().map((p) => bent(p, 50, CBG))));
  const spots = xs.flatMap((x) => [low, high].map((y) => ({ x, y })));
  k.add('switching-valves', join(...spots.flatMap(({ x, y }) => [put(casing(0.13, 0.13, 0.16, 'machine', 0.02), x, y - 0.065, -0.02), rod([x, y, -0.02], [x, y + 0.13, -0.02], 0.02, 'steel', 8), put(cyl(0.075, 0.05, 'steelDark'), x, y + 0.13, -0.02)])));
  const levers = k.add('switching-valves', put(box(0.028, 0.026, 0.19, 'white'), 0, -0.013, 0), { role: 'moving', count: 4 }) as THREE.InstancedMesh;
  levers.visible = false;
  k.explode('switching-valves', [0, 0.5, -0.4]);
  // ---- heater with a warm pipe to both towers
  k.add('heater', join(put(cyl(0.15, 0.9, 'insulation'), 0, 0.3, -0.52), ...[0.3, 1.16].map((y) => put(cyl(0.17, 0.05, 'steelDark'), 0, y, -0.52)), put(casing(0.2, 0.22, 0.14, 'claddingDark', 0.02), 0.0, 0.62, -0.72), tube([[0, 1.2, -0.52], [0, 1.34, -0.52], [0, 1.38, -0.4], [0, 1.38, 0.05]], 0.03, 'insulation', { seg: 8 }), ...xs.map((x) => rod([0, 1.38, 0.05], [x * 0.55, 1.38, 0.14], 0.03, 'insulation', 8))));
  const heating = k.add('heater', put(lamp(0.045, 'lampAmber'), 0, 1.06, 0.0, 0, PI), { at: [0, 0, -0.67] });
  k.add('heater', put(lamp(0.044, 'lampOff'), 0, 1.06, 0, 0, PI), { at: [0, 0, -0.668] });
  k.explode('heater', [0, 0, -0.9]);
  // ---- on the outlet: dust filter and moisture meter
  k.add('dust-filter', join(put(cyl(0.085, 0.42, 'stainless'), 0.98, 1.42, back), ...[1.4, 1.82].map((y) => put(cyl(0.1, 0.03, 'steelDark'), 0.98, y, back))));
  k.add('moisture-meter', join(put(disc(0.05, 0.1, 'brass'), 0.93, 2.3, back), rod([0.98, 2.3, back], [0.98, 2.3, 0.02], 0.018, 'steel', 8), put(casing(0.36, 0.26, 0.09, 'machine', 0.02), 0.98, 2.2, 0.06)));
  const meter = screen(0.3, 0.18);
  k.add('moisture-meter', meter.geo, { role: 'moving', material: meter.material, at: [0.98, 2.33, 0.107] });
  k.explode('dust-filter', [0.6, 0, 0]); k.explode('moisture-meter', [0.7, 0, 0.3]);
  xs.forEach((x, i) => { k.label(`tower-${i + 1}`, [x + (i ? 0.31 : -0.31), 2.55, z + 0.01]); k.label(`tower-${i + 1}`, [x, 2.0, z + r]); });
  k.label('bead-bed', [-0.4, 1.5, z + 0.05]); k.label('bead-bed', [0.6, 1.5, z + 0.05]); k.label('switching-valves', [0.5, high + 0.18, 0]); k.label('dust-filter', [0.98, 1.65, back + 0.09]); k.label('moisture-meter', [1.1, 2.4, 0.11]); k.label('heater', [0, 1.38, 0.05]); k.label('heater', [0, 1.1, -0.68]);

  const [IN, OUT]: Vec3[][] = [[[-1.2, 1, 0], [-0.98, 1, 0], [-0.98, 1, back], [-0.98, low, back]], [[0.98, high, back], [0.98, 1, back], [0.98, 1, 0], [1.2, 1, 0]]];
  const move = streams(k, 'gas-pipes', legs.map((l) => ({ points: [...IN!, ...l[0]!], dn: 50, paint: CBG })).concat(legs.map((l) => ({ points: [...l[1]!, ...OUT!], dn: 50, paint: CBG }))));
  const N = isHigh() ? 30 : 16;
  const gas = k.add('bead-bed', drop('white'), { role: 'inside', count: N }) as THREE.InstancedMesh;
  // Place in one full round of both towers. It never runs faster than a round in 24 seconds
  let turn = 0.3;
  let gone = 0;
  let drawn = -1;
  const ways = spots.map(() => follower(3));
  return k.finish({
    cutFacing: PI / 2, cutAngle: 3.08, cutCentre: [0, 0, z], labelAnchor: [0, 3.5, 0], dispose: () => meter.dispose(),
    update: (f) => {
      const on = f.speed > 0.01;
      if (on) turn = (turn + f.dt * Math.min(1 / 24, f.sim.controls.timeSpeed / (2 * d('dryerTurn') * 3600))) % 1;
      const busy = turn < 0.5 ? 0 : 1;
      const part = (turn * 2) % 1;
      const heated = on && part < 0.55;
      heating.visible = heated;
      meter.show(on ? ['Moisture', `${d('cbgMoisture')} mg/m³`] : ['Moisture', 'no gas'], on ? 'lampGreen' : 'lampAmber');
      move((i) => (i % 2 === busy ? f.speed : 0), f.dt);
      levers.visible = true;
      spots.forEach((s, i) => {
        const open = (i >> 1) === busy;
        const q = (PI / 2) * (1 - ways[i]!(open ? 1 : 0, f.dt));
        place(levers, i, s.x, s.y + 0.194, -0.02, 1, 1, 0, 1, 0);
        // Along the pipe = open. A flat turn, so the matrix is written directly
        levers.instanceMatrix.array.set([Math.cos(q), 0, -Math.sin(q), 0, 0, 1, 0, 0, Math.sin(q), 0, Math.cos(q), 0], i * 16);
        levers.setColorAt(i, colourOf(open ? 'safety' : 'steel'));
      });
      levers.instanceMatrix.needsUpdate = levers.instanceColor!.needsUpdate = true;
      if (!f.inside) return;
      // The wet zone climbs in the tower at work. In the other one heat drives the water out, and then the beads cool
      if (Math.abs(turn - drawn) > 0.003) {
        drawn = turn;
        const top = (share: number) => y0 + (y1 - y0) * share;
        faces.forEach((paint, i) => {
          if (i === busy) paint((y) => 0.5 + (top(0.05 + 0.75 * part) - y) / 0.2);
          else if (part < 0.35) paint((y) => 0.5 + (top(0.8 * (1 - part / 0.35)) - y) / 0.2);
          else paint(() => clamp((0.9 - part) / 0.4) * 0.9, warm);
        });
      }
      gone += f.dt * f.speed * 0.4;
      for (let i = 0; i < N; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const water = i % 5 === 0;
        const y = 0.62 + 2.05 * u;
        const w = 0.024 * Math.min(1, u * 9, (1 - u) * 9) * (water ? clamp((y0 + (y1 - y0) * (0.05 + 0.75 * part) - y) / 0.12) : 1) * Math.min(1, f.speed * 5);
        place(gas, i, xs[busy]! + (r - 0.08) * (2 * chance(i, 2) - 1) * Math.min(1, u * 5, (1 - u) * 5), y, z + 0.06, w, w * 1.5);
        gas.setColorAt(i, colourOf(water ? 'water' : METHANE));
      }
      gas.instanceMatrix.needsUpdate = gas.instanceColor!.needsUpdate = true;
    },
  });
};

/** Cabinet through which all the product passes. A thin tube takes a sample to the instruments; the result decides which way the gas goes on. */
export const gasAnalyser: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('cabinet', join(plinth(1.1, 0.08, 0.8), put(box(0.86, 0.3, 0.55, 'steelDark'), 0, 0.08), put(casing(0.94, 0.5, 0.64, 'cladding', 0.02), 0, 1.4), put(box(0.98, 0.04, 0.72, 'claddingDark'), 0, 1.9)));
  k.add('cabinet', join(put(box(0.94, 1.02, 0.03, 'cladding'), 0, 0.38, 0.305), ...[-0.455, 0.455].map((x) => put(box(0.03, 1.02, 0.64, 'cladding'), x, 0.38)), put(box(0.8, 0.9, 0.012, 'claddingDark'), 0, 0.44, 0.325), put(box(0.03, 0.14, 0.03, 'steelDark'), 0.33, 0.85, 0.34), put(sign(ctx.item.tag!, 0.1, 'white'), -0.1, 1.18, 0.335)), { shell: true });
  k.add('cabinet', join(put(box(0.9, 1.0, 0.02, 'white'), 0, 0.39, -0.3)), { role: 'inside' });
  // ---- main pipe with its two ways out
  k.lead('gas-pipes', 'in', [[0.1, 1, 0]], CBG); k.lead('gas-pipes', 'out', [[0.05, 1, 0]], CBG); k.lead('gas-pipes', 'offspec', [[0, 1.0, 0]], CBG);
  // ---- sample: tap, filter, light chamber, cells, and back into the main pipe
  const front = 0.14;
  const sample: Vec3[] = [[-0.36, 1, 0.0], [-0.36, 1, front], [-0.36, 1.27, front], [-0.2, 1.27, front], [0.36, 1.27, front], [0.36, 0.72, front], [-0.3, 0.72, front], [-0.3, 0.98, front], [-0.3, 0.98, 0]];
  k.add('sample-tube', tube(roundCorners(sample, 0.04, 3), 0.011, 'stainless', { seg: 6 }), { role: 'inside' });
  k.add('sample-filter', join(put(cyl(0.04, 0.12, 'stainless'), -0.36, 1.08, front), put(cyl(0.046, 0.02, 'brass'), -0.36, 1.2, front)), { role: 'inside' });
  k.add('infrared-cell', join(...[-0.13, 0.22].map((x) => put(disc(0.055, 0.02, 'steelDark'), x, 1.27, front)), put(casing(0.09, 0.13, 0.12, 'machineDark', 0.01), -0.185, 1.205, front), put(casing(0.09, 0.13, 0.12, 'machine', 0.01), 0.285, 1.205, front), put(box(0.62, 0.02, 0.12, 'steelDark'), 0.05, 1.18, front)), { role: 'inside' });
  k.add('infrared-cell', put(disc(0.05, 0.33, 'window'), -0.11, 1.27, front), { role: 'inside', material: MAT.glass });
  const light = MAT.glass.clone();
  k.add('infrared-cell', put(disc(0.02, 0.33, 'lampRed'), -0.11, 1.27, front), { role: 'inside', material: light });
  k.add('chemical-cells', join(...['lampAmber', 'safety', 'water'].flatMap((p, i) => [put(cyl(0.05, 0.13, p as Paint), -0.13 + 0.17 * i, 0.74, front), put(cyl(0.055, 0.025, 'steelDark'), -0.13 + 0.17 * i, 0.87, front)])), { role: 'inside' });
  k.add('test-gas-bottle', join(put(bottle(0.72, 0.065, 'lampAmber'), 0.57, 0.1, 0.12, 0, 0, PI / 2), put(cyl(0.03, 0.06, 'brass'), 0.57, 0.8, 0.12), tube([[0.57, 0.84, 0.12], [0.57, 0.9, 0.12], [0.52, 0.93, 0.12], [0.46, 0.93, 0.12]], 0.01, 'stainless', { seg: 5 }), put(box(0.1, 0.02, 0.18, 'steelDark'), 0.52, 0.55, 0.12), put(box(0.18, 0.03, 0.2, 'steelDark'), 0.55, 0.08, 0.12)));
  const show = screen(0.66, 0.4);
  k.add('display', join(put(box(0.72, 0.46, 0.03, 'steelDark'), -0.07, 1.42, 0.315), put(cyl(0.035, 0.02, 'steelDark'), 0.38, 1.72, 0.32, PI / 2)));
  k.add('display', show.geo, { role: 'moving', material: show.material, at: [-0.07, 1.65, 0.334] });
  const lamps = (['lampGreen', 'lampRed'] as const).map((p, i) => k.add('display', put(lamp(0.034, p), 0.38, 1.73 - 0.13 * i, 0.32), { role: 'moving' }));
  k.add('display', join(...[0, 1].map((i) => put(lamp(0.032, 'lampOff'), 0.38, 1.73 - 0.13 * i, 0.32))));
  k.explode('display', [0, 0.25, 0.7]); k.explode('infrared-cell', [0, 0, 0.6]); k.explode('chemical-cells', [0, 0, 0.6]); k.explode('sample-tube', [0, 0, 0.3]); k.explode('sample-filter', [-0.1, 0, 0.6]); k.explode('test-gas-bottle', [0.6, 0, 0.3]);
  k.label('display', [0.2, 1.85, 0.34]); k.label('infrared-cell', [0.28, 1.3, front + 0.06]); k.label('chemical-cells', [0.21, 0.8, front + 0.05]); k.label('sample-filter', [-0.36, 1.13, front + 0.045]); k.label('sample-tube', [-0.2, 0.72, front + 0.015]); k.label('test-gas-bottle', [0.57, 0.5, 0.19]); k.label('cabinet', [-0.46, 1.8, 0.2]); k.label('cabinet', [-0.44, 0.6, 0.34]);
  const move = streams(k, 'gas-pipes', [{ points: [[-0.5, 1, 0], [0.5, 1, 0]], dn: 50, paint: CBG }, { points: [[-0.5, 1, 0], [0, 1, 0], [0, 2, 0]], dn: 50, paint: CBG }], 0.3);
  const N = 12;
  const dots = k.add('sample-tube', drop('white'), { role: 'inside', count: N }) as THREE.InstancedMesh;
  const [route, at] = [new RoutePath(roundCorners(sample, 0.04, 3)), newSample()];
  let gone = 0;
  return k.finish({
    cutFacing: PI / 2, cutAngle: 2.9, cutCentre: [0, 0, -0.28], labelAnchor: [0, 2.3, 0], dispose: () => { show.dispose(); light.dispose(); },
    update: (f) => {
      const { readings: q, state, flows } = f.sim;
      const poor = state.offSpec;
      show.show([`Methane  ${q.productCH4.toFixed(1)} %`, `CO₂  ${q.productCO2.toFixed(1)} %`, `H₂S  ${q.productH2S.toFixed(0)} mg/m³`, poor ? 'NOT GOOD ENOUGH' : 'GOOD TO SELL'], poor ? 'lampRed' : 'lampGreen');
      lamps[0]!.visible = !poor; lamps[1]!.visible = poor;
      move((i) => (i ? flows.offSpecGas.fraction : flows.compressedGas.fraction), f.dt);
      if (!f.inside) return;
      // The more gas swallows the light, the weaker it gets
      light.opacity = 0.75 - 0.4 * (q.productCH4 / 100);
      const flow = Math.max(flows.offSpecGas.fraction, flows.compressedGas.fraction);
      gone += f.dt * Math.min(1, flow) * 0.09;
      for (let i = 0; i < N; i++) {
        const u = (i / N + gone) % 1;
        route.sample(route.length * u, at);
        const w = flow > 0.004 ? 0.02 * Math.min(1, u * 20, (1 - u) * 20) : 0;
        place(dots, i, at.x, at.y, at.z + 0.015, w, w * 1.5, at.dx, at.dy, at.dz);
        dots.setColorAt(i, colourOf((i * 0.618) % 1 < (q.productCO2 / 100) * 2 ? CARBON_DIOXIDE : METHANE));
      }
      dots.instanceMatrix.needsUpdate = dots.instanceColor!.needsUpdate = true;
    },
  });
};

/** 40 steel cylinders lying side by side, all with their valve on the south side, joined by one pipe per row. */
export const cascade: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [cols, r, l] = [10, 0.135, 1.62];
  const rows = [0.36, 0.86, 1.36, 1.86];
  const columns = Array.from({ length: cols }, (_, i) => (i - (cols - 1) / 2) * 0.47);
  const [behind, mouth, pipe] = [-0.9, 0.72, 0.88]; // back ends, valve ends, shared pipe
  const all = rows.flatMap((y) => columns.map((x): Vec3 => [x, y, 0]));
  k.add('rack', join(plinth(5.2, 0.1, 2.1), ...[-0.7, 0.35].flatMap((z) => [...[-2.46, 2.46].map((x) => put(box(0.09, 2.04, 0.09, 'steelDark'), x, 0.1, z)), ...rows.map((y) => put(box(4.9, 0.05, 0.08, 'steelDark'), 0, y - r - 0.05, z)), put(box(5, 0.08, 0.09, 'steelDark'), 0, 2.08, z)]),
    ...[-2.46, 2.46].flatMap((x) => [0.12, 2.08].map((y) => put(box(0.08, 0.08, 1.2, 'steelDark'), x, y, -0.18)))));
  k.add('rack', put(box(5.05, 0.03, 2.0, 'roof'), 0, 2.165), { shell: true, explode: [0, 0.9, 0] });
  const tint = fading(CBG, MAT.shell);
  const one = put(bottle(l, r, EMPTY), 0, 0, behind, 0, -PI / 2);
  k.add('cylinders', join(...all.map((p) => put(one.clone(), ...p))), { shell: true, material: tint.material });
  one.dispose();
  k.add('cylinder-valves', join(...all.flatMap(([x, y]) => [put(box(0.055, 0.055, 0.09, 'brass'), x, y - 0.028, mouth + 0.04), put(cyl(0.028, 0.05, 'safety'), x, y + 0.028, mouth + 0.05), rod([x, y, mouth + 0.08], [x, y, pipe], 0.009, 'stainless', 5)])));
  // ---- shared pipes: one per row, joined in the middle, where gas comes in from the back and goes out to the front
  const [a, b] = [columns[0]! - 0.08, columns[cols - 1]! + 0.08];
  k.add('manifold', join(...rows.map((y) => rod([a, y, pipe], [b, y, pipe], 0.022, CBG, 8)), rod([0, rows[0]!, pipe], [0, rows[3]!, pipe], 0.026, CBG, 8)));
  k.lead('manifold', 'in', [[0, 1, pipe]], CBG);
  k.lead('manifold', 'out', [[0, 1, pipe]], CBG);
  k.add('shut-off-valve', join(put(casing(0.13, 0.13, 0.1, 'machineDark', 0.02), 0, 0.935, 0.95), rod([0, 1.06, 0.95], [0, 1.12, 0.95], 0.014, 'stainless', 6), put(box(0.034, 0.02, 0.22, 'warnRed'), 0, 1.12, 1.03)));
  // Branch to the safety valve on the roof
  k.add('manifold', join(tube(roundCorners([[-1.8, rows[3]!, pipe], [-1.8, 2.1, pipe], [-1.8, 2.1, 0], [-1.8, 2.2, 0]], 0.06, 4), 0.016, CBG, { seg: 6 })));
  const dial: Vec3 = [1.18, 1.62, 0.93];
  k.add('pressure-gauge', join(put(gauge(0.17, 0.05).body, ...dial), rod([1.18, 1.4, 0.93], [1.18, 1.36, pipe], 0.012, 'brass', 6)));
  const needle = k.add('pressure-gauge', gauge(0.17).needle, { role: 'moving', at: dial });
  // ---- the last column is cut lengthwise: thick steel round the gas
  const cx = columns[cols - 1]!;
  const cut = (y: number): Geo => put(sheet([[-behind, r], [-behind - 0.02, r - 0.05], [-behind - 0.02, -r + 0.05], [-behind, -r], [-mouth + 0.2, -r], [-mouth + 0.02, -0.04], [-mouth + 0.02, 0.04], [-mouth + 0.2, r]], mix('steelDark', 'steel', 0.4)), cx + 0.004, y, 0, 0, PI / 2);
  const hollow = (y: number): Geo => put(sheet([[-behind - 0.05, r - 0.03], [-behind - 0.05, -r + 0.03], [-mouth + 0.22, -r + 0.03], [-mouth + 0.1, -0.02], [-mouth + 0.1, 0.02], [-mouth + 0.22, r - 0.03]], mix(CBG, 'white', 0.62)), cx + 0.008, y, 0, 0, PI / 2);
  k.add('cylinders', join(...rows.flatMap((y) => [cut(y), hollow(y)])), { role: 'inside', material: MAT.shell });
  const N = isHigh() ? 44 : 22;
  const dots = k.add('cylinders', drop(METHANE), { role: 'inside', count: 4 * N }) as THREE.InstancedMesh;
  const spots = (Array.from({ length: 4 * N }, (_, i) => [chance(i, 1), chance(i, 2), chance(i, 3)] as const));
  k.explode('cylinder-valves', [0, 0, 0.45]); k.explode('manifold', [0, 0, 0.85]); k.explode('shut-off-valve', [0, 0, 1.2]); k.explode('pressure-gauge', [0, 0, 1.05]);
  k.label('cylinders', [cx + 0.03, rows[2]!, -0.25]); k.label('cylinders', [1.6, rows[3]! + r, 0.3]); k.label('manifold', [0.6, rows[3]!, pipe + 0.02]); k.label('cylinder-valves', [columns[7]!, rows[1]! + 0.07, mouth + 0.05]); k.label('rack', [2.5, 1.1, 0.35]); k.label('pressure-gauge', [1.18, 1.79, 0.95]); k.label('shut-off-valve', [0, 1.13, 1.12]);
  const [level, bars] = [follower(1.2), follower(1.2)];
  let slow = 0;
  return k.finish({
    cutFacing: 0.62, cutAngle: 2 * (PI / 2 - 0.62), cutCentre: [cx, 0, -1.02], labelAnchor: [0, 2.7, 0], dispose: () => tint.material.dispose(),
    update: (f) => {
      const full = level(f.sim.readings.cascadeLevel / 100, f.dt);
      tint.amount.value = clamp(full);
      needle.rotation.z = highNeedle(bars(f.sim.readings.cascadePressure, f.dt));
      if (!f.inside) return;
      slow += f.dt * 0.35;
      spots.forEach(([p, q, s], i) => {
        // Fuller = more dots in the same room
        const w = 0.017 * clamp(full * N - Math.floor(i / 4));
        place(dots, i, cx + 0.03, rows[i % 4]! + (r - 0.05) * (2 * q - 1) + 0.01 * Math.sin(slow * 2 + i), -0.8 + 1.28 * p + 0.03 * Math.sin(slow + 6.28 * s), w);
      });
      dots.instanceMatrix.needsUpdate = true;
    },
  });
};

export const fillingPoint: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const body = mix(CBG, 'claddingDark', 0.35);
  k.add('crash-barrier', join(box(2.2, 0.14, 1.5, 'concrete'), ...[-0.95, 0.95].flatMap((x) => [put(cyl(0.07, 0.95, 'safety'), x, 0.14, 0.6), ...[0.4, 0.75].map((y) => put(cyl(0.072, 0.14, 'steelDark'), x, y, 0.6))])));
  k.add('cabinet', join(put(casing(0.95, 0.66, 0.55, body, 0.04), 0, 1.24, -0.1), put(box(1.02, 0.05, 0.62, 'claddingDark'), 0, 1.88, -0.1), put(box(0.8, 0.05, 0.45, 'steelDark'), 0, 0.14, -0.1)));
  k.add('cabinet', join(...[[0, 0.94, 0.02, 0.165], [0, 0.94, 0.02, -0.365]].map(([x, w, t, z]) => put(box(w!, 1.06, t!, body), x!, 0.19, z!)), ...[-0.465, 0.465].map((x) => put(box(0.02, 1.06, 0.53, body), x, 0.19, -0.1))), { shell: true });
  // ---- inside: from the storage through the hand valve to the hose
  k.lead('cabinet', 'in', [[0, 1, -0.24]], CBG);
  const inner: Vec3[] = [[0, 1, -0.7], [0, 1, -0.1], [0, 0.62, -0.1], [-0.25, 0.62, -0.1], [-0.25, 0.62, 0.08], [-0.25, 1.2, 0.08], [0, 1.2, 0.08], [0, 1.2, 0.7]];
  k.add('cabinet', bent(inner.slice(1, -1), 20, CBG), { role: 'inside' });
  k.lead('hose', 'hose', [[0, 1.2, 0.1]], CBG);
  k.add('shut-off-valve', join(put(casing(0.12, 0.12, 0.12, 'machineDark', 0.02), -0.25, 0.84, 0.08), rod([-0.25, 0.9, 0.1], [-0.25, 0.9, 0.22], 0.014, 'stainless', 6), put(disc(0.05, 0.012, 'steelDark').rotateY(PI / 2), -0.25, 0.9, 0.19)));
  const lever = k.add('shut-off-valve', put(box(0.04, 0.2, 0.025, 'warnRed'), 0, -0.03), { role: 'moving', at: [-0.25, 0.9, 0.225] });
  const dial: Vec3 = [0.26, 1.62, 0.2];
  k.add('pressure-gauge', join(put(gauge(0.13, 0.02).body, ...dial), rod([0.26, 1.48, 0.17], [0.05, 1.22, 0.1], 0.01, 'brass', 5)));
  const needle = k.add('pressure-gauge', gauge(0.13).needle, { role: 'moving', at: dial });
  const show = screen(0.4, 0.3);
  k.add('cabinet', put(box(0.45, 0.35, 0.03, 'steelDark'), -0.18, 1.45, 0.175));
  k.add('cabinet', show.geo, { role: 'moving', material: show.material, at: [-0.18, 1.625, 0.194] });
  // ---- arm that carries the first metre of the hose
  k.add('hose', join(rod([0, 1.9, -0.1], [0, 2.45, -0.1], 0.035, 'galvanised'), rod([0, 2.42, -0.1], [0, 2.55, 1.85], 0.03, 'galvanised'), rod([0, 2.53, 1.85], [0, 1.26, 1.85], 0.007, 'steelDark', 5), put(hoop(0.045, 0.01, 'steelDark'), 0, 1.2, 1.85, PI / 2)));
  k.add('vent-pipe', join(rod([0.35, 1.88, -0.25], [0.35, 3.1, -0.25], 0.022, 'stainless'), put(cyl(0.045, 0.04, 'steelDark'), 0.35, 3.1, -0.25), tube([[0.35, 1.1, -0.25], [0.35, 0.8, -0.2], [0.1, 0.72, -0.1], [0.0, 0.72, -0.1]], 0.012, 'stainless', { seg: 6 })));
  // ---- hose, nozzle and earthing cable. While a truck stands here the hose itself is a line of the plant; without a truck it hangs on the post
  const [locked, parked]: [Vec3, Vec3] = [[0, 1.2, 4.16], [0.56, 1.0, 0]];
  k.add('nozzle', join(put(casing(0.14, 0.2, 0.16, 'claddingDark', 0.02), 0.545, 0.84, 0.0)));
  const nozzle = k.add('nozzle', join(rod([0, 0, 0], [0, 0, 0.14], 0.034, 'stainless'), rod([0, 0, -0.14], [0, 0, 0], 0.042, 'machineDark'), rod([0, 0, 0.02], [0, 0, 0.05], 0.055, 'brass'), rod([0, 0.03, -0.1], [0, 0.12, -0.02], 0.01, 'safety', 5)), { role: 'moving' });
  const hung = k.add('hose', tube(roundCorners([[0, 1.2, 0.7], [0, 1.2, 1.95], [0, 0.42, 1.95], [0.56, 0.42, 1.95], [0.56, 0.42, 0.02], [0.56, 0.94, 0.02]], 0.32, 7), 0.0285, 'rubber', { seg: 8 }), { role: 'moving' });
  const ground = (points: readonly Vec3[]): Geo => { const at = points[points.length - 1]!; return join(tube(points, 0.011, 'safety', { seg: 5 }), put(box(0.05, 0.12, 0.05, 'brass'), ...at)); };
  k.add('earthing-clamp', put(box(0.1, 0.14, 0.05, 'steelDark'), -0.49, 0.95, 0.05));
  const clamps = [
    k.add('earthing-clamp', ground([[-0.5, 1, 0.08], [-0.62, 0.6, 0.3], [-0.7, 0.2, 0.7], [-0.72, 0.05, 1.3], [-0.72, 0.05, 3.6], [-0.7, 0.25, 4.3], [-0.7, 0.56, 4.72]]), { role: 'moving' }),
    k.add('earthing-clamp', ground([[-0.5, 1, 0.08], [-0.58, 0.7, 0.14], [-0.6, 0.35, 0.16], [-0.56, 0.3, 0.1], [-0.53, 0.6, 0.06], [-0.52, 0.8, 0.05]]), { role: 'moving' }),
  ];
  // These reach as far as the truck; without a size of their own they do not push the camera back when the cabinet is taken apart
  for (const m of [nozzle, clamps[0]!]) m.geometry.boundingBox = new THREE.Box3();
  k.explode('shut-off-valve', [-0.75, 0, 0.3]); k.explode('pressure-gauge', [0.7, 0.1, 0.4]); k.explode('vent-pipe', [0.5, 0, -0.3]);
  k.label('cabinet', [0.4, 1.8, 0.18]); k.label('shut-off-valve', [-0.25, 0.9, 0.24]); k.label('pressure-gauge', [0.26, 1.72, 0.21]); k.label('hose', [0, 1.24, 1.2]); k.label('nozzle', [0, 0.05, 0], nozzle); k.label('earthing-clamp', [-0.5, 1.05, 0.08]); k.label('vent-pipe', [0.35, 2.7, -0.25]); k.label('crash-barrier', [0.95, 1.09, 0.6]);
  const move = streams(k, 'cabinet', [{ points: inner, dn: 20, paint: CBG }], 0.24);
  const [open, bar] = [follower(3), follower(2)];
  return k.finish({
    cutFacing: 1.2, cutAngle: 2.5, cutCentre: [0, 0, -0.1], labelAnchor: [0, 3.0, 0], shapes: [{ kind: 'box', x: 0, y: 1, z: -0.1, hx: 0.6, hy: 1, hz: 0.45 }, { kind: 'box', x: 0, y: 0.4, z: 0.55, hx: 1.05, hy: 0.45, hz: 0.12 }], dispose: () => show.dispose(),
    update: (f) => {
      const { filling, amount, share } = fillingNow(f.sim);
      const here = truckDocked(f.sim);
      nozzle.position.set(...(here ? locked : parked));
      nozzle.rotation.x = here ? 0 : -PI / 2;
      hung.visible = clamps[1]!.visible = !here;
      clamps[0]!.visible = here;
      // Along the pipe = open
      lever.rotation.z = (PI / 2) * (1 - open(filling ? 1 : 0, f.dt));
      // The hose gets the pressure of the truck, which climbs as it fills
      needle.rotation.z = highNeedle(bar(filling ? f.sim.readings.cascadePressure * (0.1 + 0.9 * share) : 0, f.dt));
      show.show(['This truck', amount, filling ? 'FILLING' : 'WAITING'], filling ? 'lampGreen' : 'lampAmber');
      move(() => f.sim.flows.fillGas.fraction, f.dt, f.inside);
    },
  });
};

export const cascadeTruck: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  // Everything hangs on one group that drives along the road
  const truck = new THREE.Group();
  k.group.add(truck);
  k.root = truck;
  k.add('cab', cylinderTruck(), { role: 'always' });
  const axles = TRUCK_AXLES.map(([x, w]) => k.add('cab', truckAxle(w), { role: 'always', at: [x, TRUCK_WHEEL, 0] }));
  const rack = cylinderRack(4.6, 1.55, 2.0, 3, 7, 0.12, EMPTY);
  const tint = fading(CBG);
  k.add('cylinder-rack', put(rack.cylinders, 1.0, 0.94), { material: tint.material });
  k.add('cylinder-rack', put(rack.frame, 1.0, 0.94), { role: 'always' });
  k.lead('fill-connection', 'fill', [[0, 1.2, -0.95]], CBG).userData.role = 'always';
  k.add('fill-connection', join(put(casing(0.34, 0.4, 0.12, 'safety', 0.02), 0, 1.0, -1.05), put(box(0.34, 0.03, 0.03, 'steelDark'), 0, 1.42, -1.1)), { role: 'always' });
  const plate = (g: Geo, x: number, y: number, z: number, ry: number): Geo => put(g, x, y, z, 0, ry);
  const diamond = (): Geo => join(put(box(0.27, 0.27, 0.02, 'fire'), 0, -0.135).rotateZ(PI / 4), put(sheet([[-0.045, -0.1], [0.045, -0.1], [0.075, -0.02], [0.02, 0.09], [0.0, 0.03], [-0.035, 0.07], [-0.07, -0.02]], 'white'), 0, 0, 0.013), put(box(0.12, 0.014, 0.004, 'white'), 0, -0.135, 0.012));
  k.add('warning-plates', join(plate(diamond(), 3.38, 1.75, 0.55, PI / 2), plate(diamond(), 2.4, 1.75, 1.02, 0), plate(diamond(), 2.4, 1.75, -1.02, PI), put(box(0.02, 0.24, 0.5, 'safety'), 3.38, 1.2, 0.55), plate(sign('CBG', 0.15, 'steelDark'), 3.4, 1.25, 0.55, PI / 2)), { role: 'always' });
  const load = follower(1.5);
  const [front, rear] = [newSample(), newSample()];
  let driven = 0;
  let before = 0;
  return k.finish({
    labelAnchor: [0.5, 3.0, 0], carrier: truck, dispose: () => tint.material.dispose(),
    shapes: [{ kind: 'box', x: -2.65, y: 1.3, z: 0, hx: 0.9, hy: 1.2, hz: 1.15 }, { kind: 'box', x: 1, y: 1.3, z: 0, hx: 2.45, hy: 1.25, hz: 1.12 }],
    update: (f) => {
      const trip = truckTrip(f.sim);
      truck.visible = !!trip;
      if (!trip) return;
      tint.amount.value = clamp(load(trip.load, f.dt));
      if (trip.path) {
        // The two axles follow the road, and the truck points from one to the other
        const [half, path, at] = [2.2, trip.path, trip.at] as const;
        path.sample(Math.min(path.length, at + half), front); path.sample(at - half, rear);
        // Before the start and beyond the end of the way it stands straight
        if (at < half) { rear.x -= rear.dx * (half - at); rear.z -= rear.dz * (half - at); }
        if (at > path.length - half) { front.x += front.dx * (at - path.length + half); front.z += front.dz * (at - path.length + half); }
        truck.position.set((front.x + rear.x) / 2, 0, (front.z + rear.z) / 2);
        truck.rotation.y = Math.atan2(front.z - rear.z, -(front.x - rear.x));
      } else { truck.position.set(0, 0, 0); truck.rotation.y = 0; }
      if (trip.at > before) driven += trip.at - before;
      before = trip.at;
      for (const a of axles) a.rotation.z = driven / TRUCK_WHEEL;
    },
  });
};
