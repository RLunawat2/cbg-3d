/** Upgrading section without the VPSA unit (vpsa.ts): feed compressor, vacuum pump, buffer tank, stack, instrument air. */
import * as THREE from 'three';
import { SITE } from '../../data/equipment';
import type { Vec3 } from '../../data/equipment';
import { d } from '../../data/design';
import { newSample, RoutePath, roundCorners } from '../core/route';
import {
  MAT, adopt, axialFan, ball, box, casing, chance, colourOf, cyl, disc, dishedCut, dishedVessel, drop, finnedCylinder, follower, frame, gauge, guard, isHigh, join, ladder, louvre, lyingVessel, manhole, mix, motor, pipeRadius, pipeRun, place, plinth, polar, prism, put,
  revolve, rod, saddle, sheet, sign, skid, tube, wallRing,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { ATM, CARBON_DIOXIDE, clamp, dialAngle, medium, METHANE, pressureDial, spread, streams } from './gas';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

const PI = Math.PI;
const bent = (points: readonly Vec3[], dn: number, paint: Paint): Geo => pipeRun(roundCorners(points, pipeRadius(dn) * 2.4, 5), dn, paint);

/** Screw along +x from 0 to l whose cross-section is `radius(angle)`, twisted by `twist` radians from end to end. */
function screwRotor(l: number, radius: (a: number) => number, twist: number, paint: Paint): Geo {
  const [n, m] = isHigh() ? [48, 22] : [24, 9];
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const a = (2 * PI * i) / n;
    const at = a + (twist * j) / m;
    pos.push((l * j) / m, radius(a) * Math.cos(at), radius(a) * Math.sin(at));
    if (j) { const [p, q] = [(j - 1) * n + i, (j - 1) * n + ((i + 1) % n)]; idx.push(p, q, p + n, q, q + n, p + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return join(adopt(g, paint), put(disc(radius(PI) * 0.98, 0.012, 'steelDark'), -0.012), put(disc(radius(PI) * 0.98, 0.012, 'steelDark'), l));
}

/** Oil-flooded screw compressor. It opens to the north, where the two screws lie one above the other. */
export const feedCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const gas = medium('clean-biogas');
  const oil = mix('crust', 'safety', 0.35);
  const [x0, l, yc, zc] = [0.42, 0.8, 0.72, -0.35];
  k.add('base-frame', join(plinth(4.1, 0.08, 2.6), put(skid(3.9, 2.4, 0.2), 0, 0.08), put(box(1.0, 0.1, 0.5, 'machineDark'), 0.83, 0.28, zc), put(casing(0.34, 1.15, 0.6, 'claddingDark', 0.02), 1.76, 0.28, -0.1), put(box(0.02, 0.9, 0.46, 'cladding'), 1.94, 0.4, -0.1), rod([1.9, 0.3, 0.5], [1.76, 0.34, 0.2], 0.04, medium('electrical'))));
  const m = motor(0.34, 0.92, 0.59);
  k.add('motor', put(m.body, -0.06, yc + 0.15, zc));
  const turning = k.add('coupling', join(m.shaft, put(disc(0.14, 0.1, 'steelDark'), 0.2)), { role: 'moving', at: [-0.06, yc + 0.15, zc] });
  k.add('coupling', put(guard(0.2, 0.3), 0, yc + 0.15, zc), { shell: true });
  // Two screws that fit into each other: four thick lobes above drive six grooves below
  const [C, lobe] = [0.3, 0.055];
  const twist = 5.2;
  const wave = (a: number, n: number) => 0.5 + 0.5 * Math.cos(n * a);
  const male = k.add('screws', join(screwRotor(l, (a) => 0.12 + lobe * wave(a, 4), twist, 'stainless'), rod([-0.24, 0, 0], [l + 0.08, 0, 0], 0.045, 'steel')), { role: 'inside', at: [x0, yc + C / 2, zc] });
  const female = k.add('screws', join(screwRotor(l, (a) => 0.18 - lobe * wave(a, 6), (-twist * 4) / 6, 'brass'), rod([-0.08, 0, 0], [l + 0.08, 0, 0], 0.045, 'steel')), { role: 'inside', at: [x0, yc - C / 2, zc] });
  k.add('casing', join(put(casing(l + 0.2, 0.76, 0.5, 'machine', 0.1), x0 + l / 2, 0.34, zc), ...[0, 0.5, 1].map((t) => put(casing(0.05, 0.82, 0.56, 'machineDark', 0.1), x0 - 0.06 + (l + 0.12) * t, 0.31, zc)), put(sign(ctx.item.tag!, 0.16, 'white'), x0 + l / 2, 0.86, zc - 0.265, 0, PI)), { shell: true });
  k.add('casing', put(sheet([[-l / 2 - 0.1, 0.34], [l / 2 + 0.1, 0.34], [l / 2 + 0.1, 1.1], [-l / 2 - 0.1, 1.1]], mix('machineDark', 'steelDark', 0.5)), x0 + l / 2, 0, zc + 0.21, 0, PI), { role: 'inside' });
  // ---- inlet filter, pipe over to the screws
  k.add('suction-filter', join(put(cyl(0.26, 0.72, 'vessel'), -1.42, 0.72, 0), put(cyl(0.3, 0.05, 'steel'), -1.42, 1.44, 0), put(revolve([[0.12, -0.2], [0.26, 0]], 'vessel'), -1.42, 0.72, 0), ...[0, 1, 2].map((i) => { const [x, , z] = polar((i * 2 * PI) / 3 + 0.5, 0.22, 0); return put(box(0.05, 0.5, 0.05, 'steelDark'), -1.42 + x, 0.28, z); })));
  k.lead('suction-filter', 'in', [[-1.65, 1, 0]], gas);
  const over: Vec3[] = [[-1.42, 1.45, 0], [-1.42, 1.86, 0], [-1.0, 1.86, 0], [-1.0, 1.86, zc], [x0 + 0.12, 1.86, zc], [x0 + 0.12, 1.08, zc]];
  k.add('suction-filter', bent(over, 125, gas));
  // ---- gas and oil go to the separator; its near half opens with the machine
  const out: Vec3[] = [[x0 + l - 0.05, 0.5, zc + 0.2], [x0 + l - 0.05, 0.5, 0.18], [-0.12, 0.5, 0.18], [-0.12, 0.5, 0.78], [-0.12, 1.05, 0.78], [-0.4, 1.05, 0.78]];
  k.add('oil-separator', bent(out, 80, mix(gas, oil, 0.4)));
  const drum = [[0.2, 0.42], [0.28, 0.52], [0.28, 1.84], [0.2, 1.94], [0, 1.97]] as const;
  const sep: Vec3 = [-0.6, 0, 0.78];
  k.add('oil-separator', join(put(revolve(drum, 'vessel', { from: 0, sweep: PI, crease: 0.9 }), ...sep), put(cyl(0.2, 0.15, 'steelDark'), sep[0], 0.28, sep[2]), put(revolve([[0.28, 0], [0.31, 0], [0.31, 0.06], [0.28, 0.06]], 'steel', { from: 0, sweep: PI }), sep[0], 1.62, sep[2])), { material: MAT.shell });
  const near = k.add('oil-separator', join(put(revolve(drum, 'vessel', { from: PI, sweep: PI, crease: 0.9 }), ...sep), put(revolve([[0.28, 0], [0.31, 0], [0.31, 0.06], [0.28, 0.06]], 'steel', { from: PI, sweep: PI }), sep[0], 1.62, sep[2])), { material: MAT.shell });
  k.add('oil-separator', join(put(cyl(0.255, 0.3, oil), sep[0], 0.5, sep[2]), put(cyl(0.15, 0.5, 'insulation'), sep[0], 1.32, sep[2]), put(cyl(0.17, 0.03, 'steel'), sep[0], 1.82, sep[2]), put(cyl(0.17, 0.03, 'steel'), sep[0], 1.3, sep[2])), { role: 'inside' });
  k.add('oil-separator', bent([[sep[0], 0.46, sep[2] - 0.24], [sep[0], 0.36, 0.34], [x0 + 0.1, 0.36, 0.34], [x0 + 0.1, 0.5, zc + 0.2]], 25, oil));
  // To the cooler, with a branch that carries the safety valve
  const hot: Vec3[] = [[sep[0], 1.95, sep[2]], [sep[0], 2.1, sep[2]], [0.24, 2.1, sep[2]], [0.24, 1.4, sep[2]], [0.34, 1.4, sep[2]]];
  k.add('oil-separator', join(bent(hot, 80, gas), rod([sep[0], 2.1, sep[2]], [sep[0], 2.1, 0], 0.035, gas), rod([sep[0], 2.07, 0], [sep[0], 2.2, 0], 0.045, 'steel'), put(box(0.05, 0.24, 0.05, 'galvanised'), sep[0], 1.84, 0.1)));
  // ---- cooler with its fan
  const fan = axialFan(0.29);
  k.add('aftercooler', join(put(frame(1.4, 0.66, 0.74, 'steelDark', 0.05), 1.02, 0.28, 0.76), put(casing(1.34, 0.68, 0.6, 'cladding', 0.02), 1.02, 0.92, 0.76), put(louvre(1.24, 0.56), 1.02, 0.98, 1.07), put(louvre(1.24, 0.56), 1.02, 0.98, 0.45, 0, PI), put(fan.ring, 1.02, 1.69, 0.76)));
  k.lead('aftercooler', 'out', [[1, 1.2, 1.0]], gas);
  const blades = k.add('aftercooler', fan.blades, { role: 'moving', at: [1.02, 1.67, 0.76] });

  k.explode('casing', [0, 1.1, 0]); k.explode('motor', [0, 0, -0.9]); k.explode('aftercooler', [0.5, 0, 0.9]); k.explode('suction-filter', [-0.6, 0.35, 0]); k.explode('screws', [0, 0, -0.4], 0.4);
  k.label('screws', [x0 + 0.5, yc + 0.1, zc - 0.17]); k.label('casing', [x0 + l + 0.05, 0.9, zc + 0.02]); k.label('casing', [x0 + l / 2, 1.1, zc]); k.label('motor', [-0.6, yc + 0.35, zc - 0.28]);
  k.label('coupling', [0.12, yc + 0.32, zc - 0.05]); k.label('suction-filter', [-1.42, 1.2, -0.25]); k.label('oil-separator', [sep[0], 1.6, sep[2] - 0.16]); k.label('aftercooler', [1.02, 1.6, 0.5]); k.label('aftercooler', [1.02, 1.5, 1.07]); k.label('base-frame', [-0.3, 0.2, -1.2]); k.label('base-frame', [-0.3, 0.2, 1.2]);

  const move = streams(k, 'suction-filter', [{ points: over, dn: 125, paint: gas }, { points: out, dn: 80, paint: gas }, { points: hot, dn: 80, paint: gas }]);
  // Gas in the grooves: the pockets move along and shrink, so the dots come closer together
  const N = isHigh() ? 56 : 28;
  const dots = k.add('screws', drop('white'), { role: 'inside', count: N }) as THREE.InstancedMesh;
  let gone = 0;
  return k.finish({
    cutFacing: -PI / 2, cutAngle: 3.06, cutCentre: [x0 + l / 2, 0, zc], onCut: (t) => { near.visible = t < 0.4; },
    update: (f) => {
      const s = f.dt * f.speed * SPIN.medium;
      turning.rotation.x -= s;
      blades.rotation.y += s * 1.5;
      move(() => f.speed, f.dt);
      if (!f.inside) return;
      male.rotation.x -= s;
      female.rotation.x += (s * 4) / 6;
      gone += (s / twist) * 0.9;
      const share = f.sim.readings.rawCO2 / 100;
      for (let i = 0; i < N; i++) {
        const u = (i / N + gone) % 1;
        const up = i % 2;
        const a = (chance(i, 1) - 0.5) * 1.5;
        const x = x0 + 0.03 + (l - 0.06) * (1 - (1 - u) ** 1.9);
        const r = up ? 0.185 : 0.195;
        place(dots, i, x, yc + (up ? C / 2 : -C / 2) + r * Math.sin(a), zc - r * Math.cos(a), 0.016 * Math.min(1, u * 9, (1 - u) * 9), 0.02 * Math.min(1, u * 9, (1 - u) * 9), 1, 0, 0);
        dots.setColorAt(i, colourOf(spread(i) < share ? CARBON_DIOXIDE : METHANE));
      }
      dots.instanceMatrix.needsUpdate = dots.instanceColor!.needsUpdate = true;
    },
  });
};

/** Claw vacuum pump: two hook-shaped wheels that turn against each other without touching. */
export const vacuumPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const off = medium('off-gas');
  const [xc, yc, p, R] = [0.12, 0.8, 0.2, 0.3];
  const [zf, zb] = [0.55, 0.12]; // front and back of the chamber
  k.add('casing', join(plinth(3.1, 0.08, 1.9), put(skid(2.8, 1.6, 0.18), 0, 0.08), put(box(0.9, 0.2, 0.5, 'machineDark'), xc, 0.26, 0.25), put(casing(1.02, 0.7, 0.34, 'machineDark', 0.06), xc, 0.45, -0.07)));
  k.add('casing', join(put(casing(1.06, 0.76, zf - zb + 0.06, 'machine', 0.14), xc, 0.42, (zf + zb) / 2 + 0.02), ...[0.2, 0.3, 0.4, 0.5].map((z) => put(casing(1.16, 0.84, 0.025, 'machine', 0.14), xc, 0.39, z)), put(sign(ctx.item.tag!, 0.14, 'white'), xc, 0.9, zf + 0.06)), { shell: true });
  // Chamber wall round both wheels, open at the top and the bottom
  const arc = (x: number, from: number): Geo => put(wallRing(R + 0.045, zf - zb, 0.03, 'steelDark', { from, sweep: 4.1 }), x, yc, zb, PI / 2);
  k.add('casing', join(arc(xc - p, -PI - 2.05), arc(xc + p, -2.05), put(box(1.0, 0.7, 0.02, mix('machineDark', 'steelDark', 0.4)), xc, 0.45, zb - 0.01)), { role: 'inside', material: MAT.shell });

  const turnUp = (a: number) => ((a % PI) + PI) % PI;
  const claw = (a: number): number => { const t = turnUp(-a); return t < 1.1 ? p + (R - p) * (1 - (t / 1.1) ** 1.4) : t > PI - 0.75 ? p - (R - p) * Math.sin((PI / 2) * ((t - PI + 0.75) / 0.75)) ** 0.6 : p; };
  const wheel = (radius: (a: number) => number): Geo => {
    const n = isHigh() ? 72 : 36;
    return join(prism(Array.from({ length: n }, (_, i) => { const a = (2 * PI * i) / n; return [(radius(a) - 0.004) * Math.cos(a), (radius(a) - 0.004) * Math.sin(a)] as const; }), zf - zb - 0.06, 'stainless'), put(cyl(0.055, 0.6, 'steel'), 0, 0, -0.38, PI / 2), put(cyl(0.075, 0.03, 'steelDark'), 0, 0, 0.18, PI / 2));
  };
  const wheels = [wheel(claw), wheel((a) => 2 * p - claw(-a))].map((g, i) => k.add('claw-rotors', g, { role: 'inside', at: [xc + (i ? p : -p), yc, (zf + zb) / 2] }));
  const gear = (): Geo => { const n = 20; return join(put(cyl(p - 0.015, 0.06, 'brass'), 0, 0, -0.03, PI / 2), ...Array.from({ length: n }, (_, i) => put(box(0.028, 0.03, 0.06, 'brass'), 0, p - 0.03, 0).rotateZ((2 * PI * i) / n))); };
  const gears = [0, 1].map((i) => { const g = k.add('timing-gears', gear(), { role: 'inside', at: [xc + (i ? p : -p), yc, -0.02] }); return g; });
  k.add('shaft-seals', join(...[-1, 1].map((s) => put(revolve([[0.055, 0], [0.1, 0], [0.1, 0.035], [0.055, 0.035]], 'safety'), xc + s * p, yc, zb, PI / 2))), { role: 'inside' });
  const drive = motor(0.27, 0.6, 0.54);
  k.add('motor', put(drive.body, xc + p, yc, -0.36, 0, -PI / 2));
  const shaft = k.add('coupling', join(put(cyl(0.05, 0.16, 'stainless'), 0, 0, -0.08, PI / 2), put(cyl(0.12, 0.07, 'steelDark'), 0, 0, -0.035, PI / 2), put(box(0.03, 0.2, 0.074, 'safety'), 0, -0.1)), { role: 'moving', at: [xc + p, yc, -0.31] });
  // ---- suction from the skid over the top; outlet from below to the silencer and on to the stack
  const inn: Vec3[] = [[1.5, 0.8, 0], [1.18, 0.8, 0], [1.18, 1.4, 0], [1.18, 1.4, 0.34], [xc, 1.4, 0.34], [xc, 1.12, 0.34]];
  k.lead('inlet-nozzle', 'in', [[1.42, 0.8, 0]], off);
  k.add('inlet-nozzle', bent([[1.43, 0.8, 0], ...inn.slice(1)], 160, off));
  k.add('inlet-nozzle', join(put(cyl(pipeRadius(200) * 1.5, 0.04, 'steel'), xc, 1.15, 0.34), put(box(0.1, 0.42, 0.1, 'galvanised'), 1.18, 0.26, 0.0)));
  const exit: Vec3[] = [[xc, 0.5, 0.34], [xc, 0.36, 0.34], [-0.6, 0.36, 0.34]];
  k.add('outlet-silencer', join(bent(exit, 125, off), put(cyl(0.27, 0.95, 'claddingDark'), -0.85, 0.26, 0.34), put(revolve([[0.27, 0], [0.12, 0.14], [0, 0.14]], 'claddingDark'), -0.85, 1.21, 0.34), ...[0.45, 0.95].map((y) => put(revolve([[0.27, 0], [0.285, 0], [0.285, 0.05], [0.27, 0.05]], 'cladding'), -0.85, y, 0.34))));
  k.lead('outlet-silencer', 'out', [[-1.2, 1, 0], [-1.2, 1, 0.34], [-1.0, 1, 0.34]], off);
  k.lead('outlet-silencer', 'letDown', [[-0.85, 1.28, 0.34]], off);

  k.explode('claw-rotors', [0, 0, 0.75]); k.explode('timing-gears', [0, 0, 0.15], 0.3); k.explode('motor', [0, 0, -0.7]); k.explode('coupling', [0, 0, -0.35]); k.explode('outlet-silencer', [-0.6, 0, 0.3]); k.explode('inlet-nozzle', [0.35, 0.4, 0]); k.explode('shaft-seals', [0, 0, 0.4], 0.2);
  k.label('claw-rotors', [xc - p, yc - 0.1, zf]); k.label('timing-gears', [xc - 0.05, yc + 0.08, 0.02]); k.label('shaft-seals', [xc + p, yc + 0.09, zb + 0.04]); k.label('casing', [xc + 0.48, yc - 0.25, zb + 0.01]); k.label('casing', [xc, 1.16, 0.3]);
  k.label('motor', [xc + p + 0.2, yc + 0.22, -0.55]); k.label('coupling', [xc + p, yc + 0.13, -0.31]); k.label('inlet-nozzle', [0.7, 1.5, 0.34]); k.label('outlet-silencer', [-0.85, 1.1, 0.6]);

  // Gas from the top, round the outside of both wheels, out at the bottom; it comes closer together on the way
  const N = isHigh() ? 34 : 18;
  const ways = [1, -1].map((s) => new RoutePath([[xc + s * 0.03, 1.32, 0.4], [xc + s * 0.05, 1.04, 0.5], ...Array.from({ length: 9 }, (_, i): Vec3 => { const a = PI / 2 - s * (0.45 + (i / 8) * (PI - 0.9)); return [xc + s * p + (R - 0.02) * Math.cos(a), yc + (R - 0.02) * Math.sin(a), 0.5]; }), [xc + s * 0.05, 0.56, 0.5], [xc + s * 0.03, 0.42, 0.42]]));
  const dots = k.add('claw-rotors', drop('white'), { role: 'inside', count: 2 * N, to: k.part('gas') }) as THREE.InstancedMesh;
  const at = newSample();
  const move = streams(k, 'inlet-nozzle', [{ points: inn, dn: 160, paint: off }, { points: exit, dn: 125, paint: off }]);
  let [angle, gone] = [0, 0];
  return k.finish({
    cutFacing: 1.25, cutAngle: 2.9, cutCentre: [xc - 0.62, 0, zb - 0.02], labelAnchor: [0, 1.9, 0],
    update: (f) => {
      const s = f.dt * f.speed * SPIN.medium * 0.7;
      shaft.rotation.z -= s;
      const pumped = f.sim.flows.vacuumGas.fraction;
      move(() => pumped, f.dt);
      if (!f.inside) return;
      angle += s;
      wheels[0]!.rotation.z = gears[0]!.rotation.z = angle;
      wheels[1]!.rotation.z = -angle;
      gears[1]!.rotation.z = -angle + PI / 20;
      gone += f.dt * Math.min(1.2, pumped) * 0.24;
      const share = f.sim.readings.offGasCH4 / 100;
      for (let i = 0; i < 2 * N; i++) {
        const way = ways[i % 2]!;
        const u = (i / (2 * N) + gone) % 1;
        way.sample(way.length * (1 - (1 - u) ** 1.7), at);
        const w = Math.min(1, u * 10, (1 - u) * 10) * Math.min(1, pumped * 5);
        place(dots, i, at.x + 0.05 * (chance(i, 1) - 0.5), at.y, at.z + 0.05, 0.017 * w, 0.024 * w, at.dx, at.dy, at.dz);
        dots.setColorAt(i, colourOf(spread(i) < share ? METHANE : CARBON_DIOXIDE));
      }
      dots.instanceMatrix.needsUpdate = dots.instanceColor!.needsUpdate = true;
    },
  });
};

/** Tall open pipe. The drifting clouds show why it is tall: the wind thins the gas out before any of it is near the ground. */
export const offgasStack: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, top] = [0.17, 8.7];
  const wire = (i: number): number => (i * 2 * PI) / 3 + 0.5;
  k.add('stack-pipe', join(put(box(1.0, 0.3, 1.0, 'plinth')), put(revolve([[0.3, 0], [0.3, 0.05], [r, 0.08], [r, top - 0.3]], 'galvanised'), 0, 0.3), ...[2.6, 5.4].map((y) => put(revolve([[r, 0], [0.24, 0], [0.24, 0.05], [r, 0.05]], 'steel'), 0, y)),
    ...[0, 1, 2].flatMap((i) => [rod(polar(wire(i), r, 6.0), polar(wire(i), 1.5, 0.1), 0.012, 'steelDark', 5), put(box(0.16, 0.12, 0.16, 'plinth'), ...polar(wire(i), 1.5, 0))]), put(sign(ctx.item.tag!, 0.12, 'machineDark'), 0, 1.9, r + 0.01),
    // Sampling point: a small valve at breathing height, to check the analyser by hand
    rod([0, 1.45, 0], [0, 1.45, r + 0.16], 0.016, 'stainless', 8), put(cyl(0.03, 0.07, 'brass'), 0, 1.415, r + 0.1), put(box(0.1, 0.014, 0.025, 'safety'), 0.03, 1.49, r + 0.1)));
  k.add('outlet', join(put(revolve([[r, 0], [r + 0.03, 0], [r + 0.03, 0.3], [r, 0.3], [r, 0]], medium('off-gas')), 0, top), put(cyl(r, 0.01, 'steelDark'), 0, top + 0.1), ...[-0.08, 0, 0.08].flatMap((o) => [rod([-r, top + 0.29, o], [r, top + 0.29, o], 0.006, 'steel', 4), rod([o, top + 0.29, -r], [o, top + 0.29, r], 0.006, 'steel', 4)])));
  k.lead('stack-pipe', 'in', [[0, 1, 0]], medium('off-gas'));
  k.add('base-drain', join(rod([0, 0.42, 0], [0, 0.42, 0.36], 0.025, 'steel'), rod([0, 0.42, 0.36], [0, 0.32, 0.36], 0.025, 'steel'), put(cyl(0.035, 0.07, 'brass'), 0, 0.385, 0.28), put(box(0.12, 0.014, 0.03, 'safety'), 0.03, 0.46, 0.28)));
  const N = isHigh() ? 16 : 9;
  const mist = MAT.glass.clone();
  mist.opacity = 0.42;
  const clouds = k.add('outlet', ball(1, mix(CARBON_DIOXIDE, 'white', 0.15), 12), { role: 'always', count: N, material: mist }) as THREE.InstancedMesh;
  clouds.visible = false;
  const on = follower(1.5);
  let gone = 0;
  return k.finish({
    labelAnchor: [0, 9.8, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.3, h: 9.0 }], dispose: () => mist.dispose(),
    update: (f) => {
      const flow = on(Math.min(1.2, f.sim.flows.offGas.fraction), f.dt);
      clouds.visible = flow > 0.01;
      if (!clouds.visible) return;
      gone += f.dt * 0.13;
      for (let i = 0; i < N; i++) {
        const u = (i / N + gone) % 1;
        const away = 4.2 * u * u;
        place(clouds, i, -SITE.windFrom[0] * away + 0.3 * u * (chance(i, 1) - 0.5), top + 0.35 + 1.5 * Math.sqrt(u), -SITE.windFrom[2] * away + 0.3 * u * (chance(i, 2) - 0.5), Math.sqrt(flow) * (0.12 + 0.5 * u) * Math.min(1, u * 9, (1 - u) * 2.2));
      }
      clouds.instanceMatrix.needsUpdate = true;
    },
  });
};

export const bufferTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const gas = medium('biomethane');
  const [r, foot, tall, wall] = [0.72, 0.5, 3.95, 0.05];
  k.add('support-legs', join(box(1.8, 0.1, 1.8, 'plinth'), ...[0, 1, 2, 3].map((i) => { const [x, , z] = polar((i * PI) / 2 + PI / 4, 0.6, 0); return join(put(box(0.12, 0.6, 0.12, 'galvanised'), x, 0.1, z, 0, -(i * PI) / 2 - PI / 4), put(box(0.26, 0.02, 0.26, 'steel'), x, 0.1, z)); })));
  k.add('shell', join(put(dishedVessel(r, tall, 'vessel'), 0, foot), ...[0.95, 2.4, 3.95].map((y) => put(revolve([[r, 0], [r + 0.02, 0], [r + 0.02, 0.05], [r, 0.05]], 'vesselBand'), 0, y)), put(revolve([[r, 0], [r + 0.012, 0], [r + 0.012, 0.3], [r, 0.3]], gas), 0, 2.65), put(cyl(0.12, 0.09, 'steel'), 0, foot + tall - 0.04)), { shell: true });
  k.section('shell', dishedCut(r, tall, wall, 'steelDark'), { at: [0, foot, 0] });
  // Ladder on the far side, for the safety valve on top
  k.add('shell', join(put(ladder(3.7, 'safety', false), 0, 0.1, r + 0.2), ...[1.2, 3.4].flatMap((y) => [-0.22, 0.22].map((x) => rod([x, y, r - 0.05], [x, y, r + 0.2], 0.014, 'safety', 5)))).rotateY(PI + 0.3));
  k.add('shell', join(put(sign(ctx.item.tag!, 0.2, 'machineDark'), 0, 3.35, r + 0.015)).rotateY(-0.35), { shell: true });
  // Inlet pipe turned along the wall, so that the gas swirls round and mixes
  k.lead('inlet-nozzle', 'in', [[0.42, 3.2, 0], [0.42, 3.2, -0.3]], gas);
  k.lead('outlet-nozzle', 'out', [[-0.4, 1, 0], [-0.4, 0.8, 0]], gas);
  k.add('manhole', manhole(0.23, polar(2.95, r - 0.05, 1.75), polar(2.95, 1, 0)), { shell: true });
  const g: Vec3 = polar(0.12, r + 0.12, 2.1);
  const dialled = k.add('pressure-gauge', join(rod([0, 0, -0.14], [0, 0, -0.01], 0.014, 'brass', 6), pressureDial(0.17)), { at: g });
  const needle = k.add('pressure-gauge', gauge(0.17).needle, { role: 'moving', at: g });
  for (const o of [dialled, needle]) { o.rotation.order = 'YXZ'; o.rotation.y = PI / 2 - 0.45; }
  k.add('pressure-gauge', rod(polar(0.12, r - 0.05, 2.1), polar(0.12, r + 0.1, 2.1), 0.014, 'brass', 6));
  k.add('drain', join(rod([0, 0.26, 0], [0, 0.55, 0], 0.03, 'steel'), put(cyl(0.05, 0.09, 'brass'), 0, 0.36), put(box(0.18, 0.016, 0.03, 'safety'), 0.07, 0.41, 0.05)));
  k.explode('inlet-nozzle', [0.8, 0, 0]); k.explode('outlet-nozzle', [-0.8, 0, 0]); k.explode('manhole', polar(2.95, 1.0, 1.6)); k.explode('pressure-gauge', polar(0.12, 0.7, 0)); k.explode('drain', [0, -0.12, 0.5]);
  k.label('shell', [r - 0.02, 2.9, 0], k.edges('shell')[1]); k.label('shell', [0, 3.2, r]); k.label('inlet-nozzle', [0.42, 3.24, 0]); k.label('inlet-nozzle', ctx.item.ports.in!.pos); k.label('outlet-nozzle', [-0.4, 0.95, 0.03]); k.label('outlet-nozzle', ctx.item.ports.out!.pos);
  k.label('manhole', polar(2.95, r + 0.14, 1.75)); k.label('drain', [0.12, 0.42, 0.06]); k.label('support-legs', [0.42, 0.4, 0.5]);

  // ---- the gas inside: the higher the pressure, the more dots; carbon dioxide has its true share of them
  const haze = MAT.glass.clone();
  k.section('gas', sheet([[0, foot + 0.06], [r * 0.7, foot + 0.12], [r - wall, foot + 0.36], [r - wall, 4.1], [r * 0.7, 4.32], [0, 4.4]], METHANE), { material: haze });
  const N = isHigh() ? 130 : 60;
  const dots = k.edges('gas').map((to) => k.add('gas', drop('white'), { role: 'inside', to, count: N }) as THREE.InstancedMesh);
  let gone = 0;
  return k.finish({
    cutFacing: 1.65, cutAngle: 2.1, labelAnchor: [0, 5.4, 0], dispose: () => haze.dispose(),
    update: (f) => {
      const { readings, flows } = f.sim;
      const bar = readings.bufferPressure + ATM;
      needle.rotation.z = dialAngle(bar);
      if (!f.inside) return;
      const dense = clamp(bar / (d('vpsaPressure') + ATM));
      haze.opacity = 0.05 + 0.4 * dense;
      gone += f.dt * 0.09 * Math.min(1.2, flows.productGas.fraction + 0.15);
      const share = readings.productCO2 / 100;
      dots.forEach((m, e) => {
        for (let i = 0; i < N; i++) {
          const s = i + 300 * e;
          // Slowly down from the inlet to the outlet, swaying as the gas mixes
          const u = (chance(s, 1) + gone * (0.7 + 0.6 * chance(s, 2))) % 1;
          const y = 4.1 - 3.35 * u;
          const reach = r - wall - 0.05 - 0.25 * clamp((0.9 - y) * 3) - 0.2 * clamp((y - 3.9) * 5);
          const x = 0.03 + reach * (0.5 + 0.5 * Math.sin(6.28 * chance(s, 3) + 9 * u + 4 * chance(s, 4) * u));
          const w = 0.026 * Math.min(1, u * 14, (1 - u) * 14) * clamp((dense * N - i) / 3);
          place(m, i, x, y, e ? -0.04 : 0.04, w, w * 1.3);
          m.setColorAt(i, colourOf(spread(s) < share ? CARBON_DIOXIDE : METHANE));
        }
        m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true;
      });
    },
  });
};

export const instrumentAirCompressor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const air = medium('air');
  k.add('air-receiver', join(plinth(1.5, 0.06, 1), put(lyingVessel(0.24, 1.3, mix(air, 'machine', 0.3)), 0, 0.46), put(saddle(0.24, 0.4), -0.4, 0.06), put(saddle(0.24, 0.4), 0.4, 0.06), put(box(1.05, 0.03, 0.46, 'steelDark'), 0.02, 0.69),
    // Drain for the water that collects in the tank
    rod([0.1, 0.22, 0], [0.1, 0.13, 0], 0.015, 'brass', 6), put(box(0.07, 0.012, 0.02, 'safety'), 0.12, 0.15)));
  k.add('motor', put(motor(0.13, 0.34, 0.17).body, -0.3, 0.88, -0.02, 0, -PI / 2));
  const [hx, hy, belt] = [0.26, 0.95, 0.24];
  k.add('compressor-head', join(put(casing(0.24, 0.26, 0.28, 'machineDark', 0.03), hx, 0.72), put(finnedCylinder(0.11, 0.34, 'machine'), hx, 0.98), tube([[hx + 0.1, 1.24, 0], [hx + 0.17, 1.2, 0], [hx + 0.18, 0.86, -0.1], [0.62, 0.8, -0.05]], 0.016, 'brass', { seg: 6 })));
  k.add('air-dryer', join(put(casing(0.2, 0.42, 0.24, 'claddingDark', 0.02), 0.6, 0.7), put(cyl(0.045, 0.16, 'window'), 0.6, 0.78, 0.16), put(cyl(0.05, 0.05, 'machine'), 0.6, 0.93, 0.16), rod([0.6, 0.72, -0.08], [0.5, 0.62, -0.05], 0.014, 'brass', 6)));
  const spoked = (r: number): Geo => join(put(revolve([[r - 0.035, -0.02], [r, -0.02], [r, 0.02], [r - 0.035, 0.02], [r - 0.035, -0.02]], 'steelDark'), 0, 0, 0, PI / 2), ...[0, 1, 2].map((i) => put(box(2 * r - 0.04, 0.03, 0.02, 'steel'), 0, -0.015, 0).rotateZ((i * PI) / 3)));
  const wheel = k.add('compressor-head', spoked(0.19), { role: 'moving', at: [hx, hy, belt] });
  const small = k.add('motor', spoked(0.075), { role: 'moving', at: [-0.3, 0.88, belt] });
  // Belt over both wheels
  const [a, b] = [Math.atan2(hy - 0.88, hx + 0.3), Math.asin((0.19 - 0.075) / Math.hypot(hx + 0.3, hy - 0.88))];
  const touch = (x: number, y: number, r: number, q: number): Vec3 => [x + (r + 0.006) * Math.cos(q), y + (r + 0.006) * Math.sin(q), belt];
  k.add('compressor-head', join(...[1, -1].map((s) => { const q = a + s * (PI / 2 + b); return rod(touch(-0.3, 0.88, 0.075, q), touch(hx, hy, 0.19, q), 0.011, 'rubber', 5); })));
  k.lead('air-receiver', 'out', [[-0.62, 0.8, 0], [-0.62, 0.62, 0], [-0.52, 0.58, 0]], air);
  k.add('air-receiver', put(gauge(0.07, 0.05).body, -0.52, 0.8, 0.1));
  const needle = k.add('air-receiver', gauge(0.07).needle, { role: 'moving', at: [-0.52, 0.8, 0.1] });
  needle.rotation.z = 1.2;
  const full = follower(0.6);
  return k.finish({
    labelAnchor: [0, 1.75, 0],
    update: (f) => { const s = f.dt * f.speed * SPIN.medium; wheel.rotation.z -= s; small.rotation.z -= (s * 0.19) / 0.075; needle.rotation.z = 1.2 - 1.8 * full(f.speed > 0.01 ? 1 : 0, f.dt); },
  });
};
