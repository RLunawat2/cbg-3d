/** Gas cleaning section: condensate trap to carbon filter. Part keys match src/data/content/explain/cleaning.ts. */
import * as THREE from 'three';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { newSample, RoutePath, roundCorners } from '../core/route';
import { CONTROL_SPECS } from '../../sim';
import { MAT, axialFan, ball, bar, boltCircle, box, casing, chance, colourOf, cyl, disc, dishedPiece, drop, follower, gauge, girth, isHigh, join, ladder, lyingVessel, manhole, mix, motor, place, plinth, polar, prism, put, revolve, rod, saddle, shade, sheet, sign, skid, skirt, tube, vesselFill, vesselWall, wallRing, wrap } from '../parts';
import type { Geo, Paint } from '../parts';
import { markerStep } from '../flow';
import { Kit, SPIN } from './kit';
import { puffs, stream, tone } from './stream';
import type { MachineBuilder } from './types';

const CLEAN = MEDIA['clean-biogas'].colour as Paint;

/** Pad of fine wire inside a round vessel, with its weave on the cut faces. */
function meshPad(k: Kit, r: number, y: number, h: number, up: Vec3): void {
  const wire = Array.from({ length: Math.round(r / 0.055) }, (_, i) => 0.03 + i * 0.055).flatMap((x) => [-1, 1].map((s) => bar([x - (s * h) / 2.4, y + 0.01, 0], [x + (s * h) / 2.4, y + h - 0.01, 0], 0.016, 0.007, 'steelDark')));
  k.add('demister', put(cyl(r, h, 'stainless'), 0, y), { role: 'inside', shell: true, explode: up });
  const faces = k.section('demister', join(sheet([[0, y], [r, y], [r, y + h], [0, y + h]], 'stainless'), ...wire), { explode: up });
  k.add('demister', put(wallRing(r + 0.012, 0.03, 0.05, 'steelDark'), 0, y - 0.03), { role: 'inside', shell: true, explode: up });
  for (const m of faces) k.label('demister', [r * 0.7, y + h / 2, 0], m);
}

/** Wide upright vessel where the gas slows down and turns up; a U-shaped pipe with standing water keeps the gas from leaving by the drain. */
export const condensateTrap: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, y0, h, split, pool] = [0.46, 0.22, 1.53, 1.12, 0.42];
  const cut = mix('vessel', 'white', 0.45);
  const water = MEDIA.condensate.colour as Paint;
  const top: Vec3 = [0, 1.25, 0];
  k.add('shell', join(plinth(1.3, 0.08, 1.4), ...[0.55, 2.5, 3.9, 5.5].map((a) => join(bar(polar(a, r + 0.02, 0.08), polar(a, r + 0.02, 0.75), 0.07, 0.07, 'galvanised'), put(box(0.16, 0.02, 0.16, 'steel'), ...polar(a, r + 0.02, 0.08))))));
  k.add('shell', join(revolve(dishedPiece(r, h, y0, 0, split), 'vessel', { crease: 0.9 }), girth(r, split - 0.035)), { shell: true });
  k.add('lid', join(revolve(dishedPiece(r, h, y0, split), 'vessel', { crease: 0.9 }), girth(r, split + 0.005), put(boltCircle(r + 0.035, split + 0.035, 14, 0.012), 0, 0), wrap(put(sign(ctx.item.tag ?? '', 0.13, 'machineDark'), 0, 1.3), r + 0.012, 1.15)), { shell: true, explode: top });
  k.section('shell', sheet(vesselWall(r, h, 0.03, y0, 0, split), cut));
  for (const m of k.section('lid', sheet(vesselWall(r, h, 0.03, y0, split), cut), { explode: top })) k.label('lid', [r - 0.01, split + 0.2, 0], m);
  k.label('shell', [r - 0.01, 0.85, 0], k.edges('shell')[1]); k.label('shell', [r - 0.01, 0.85, 0], k.edges('shell')[0]);

  k.lead('inlet-nozzle', 'in', [[0, 0.6, -0.36]]);
  k.label('inlet-nozzle', [0, 0.62, -0.38]);
  k.lead('outlet-nozzle', 'out', [[0.4, 1.4, 0]]);
  k.explode('outlet-nozzle', top);
  k.label('outlet-nozzle', [0.5, 1.5, 0], k.part('outlet-nozzle').children[0]); k.label('outlet-nozzle', [0.6, 1.4, 0], k.part('outlet-nozzle').children[0]);
  meshPad(k, r - 0.04, 1.16, 0.12, [0, 0.72, 0]);

  k.add('water-pool', revolve(vesselFill(r - 0.035, pool, y0 + 0.03), water), { role: 'inside', shell: true });
  k.section('water-pool', sheet(vesselFill(r - 0.035, pool, y0 + 0.03), mix(water, 'steelDark', 0.2)));
  k.label('water-pool', [0.1, pool, -0.2]);
  // Gauge: a glass tube beside the vessel, water in it as high as inside
  const [gx, , gz] = polar(2.75, r, 0);
  const g = polar(2.75, r + 0.1, 0);
  k.add('sight-glass', join(...[0.36, 0.95].map((y) => join(rod([gx, y, gz], [g[0], y, g[2]], 0.016, 'steel', 6), put(box(0.05, 0.05, 0.05, 'brass'), g[0], y - 0.025, g[2]))), rod([g[0], 0.38, g[2]], [g[0], pool, g[2]], 0.018, 'water', 8)));
  k.add('sight-glass', rod([g[0], 0.38, g[2]], [g[0], 0.94, g[2]], 0.025, 'white', 10), { material: MAT.glass });
  k.label('sight-glass', [g[0], 0.7, g[2]]);
  // Water seal. The loop is as deep as the gas pressure can push water, so it must rise above the pool by that much
  const crest = pool + 0.2;
  const loop: Vec3[] = [[0, y0 + 0.02, 0], [0, 0.13, 0], [-0.24, 0.13, 0], [-0.24, 0.13, 0.52], [-0.24, crest, 0.52], [0, crest, 0.52], [0, 0.25, 0.52], ctx.item.ports.drain!.pos];
  k.lead('drain-seal', 'drain', [[0, 0.25, 0.54]]);
  k.add('drain-seal', tube(roundCorners(loop, 0.05, 4), 0.03, 'white', { seg: 10 }), { material: MAT.glass });
  k.add('drain-seal', join(tube(roundCorners(loop.slice(0, 5).concat([[-0.12, crest, 0.52]]), 0.05, 4), 0.02, 'water', { seg: 8 }), rod([-0.12, crest, 0.52], [-0.12, crest + 0.16, 0.52], 0.014, 'steel', 6)));
  k.label('drain-seal', [-0.24, 0.4, 0.55]);
  k.explode('drain-seal', [0, 0, 0.45]);

  const gas = stream(k, 'inlet-nozzle', [ctx.item.ports.in!.pos, [0, 0.62, -0.12], [0, 1.5, 0.02], ctx.item.ports.out!.pos], { count: 46, size: 0.022, from: tone('raw-biogas', 0.2), to: tone('raw-biogas', 0.55), change: [0.35, 0.7], spread: 0.2, bend: 0.3 });
  const fall = stream(k, 'water-pool', [[0, 0.72, -0.02], [0, pool, 0]], { count: 26, size: 0.014, from: tone('condensate', 0.1), spread: [0.36, 0.05, 0.36], pinch: false, long: 2, speed: 0.35 });
  const drip = stream(k, 'demister', [[0, 1.12, 0], [0, pool, 0]], { count: 16, size: 0.012, from: tone('condensate', 0.1), spread: [0.38, 0.02, 0.38], pinch: false, long: 2, speed: 0.35 });
  return k.finish({
    cutFacing: 1.2, cutAngle: 2.4, labelAnchor: [0, 2, 0],
    update: (f) => { const { rawGas, condensate } = f.sim.flows; gas(rawGas.fraction, f); fall(condensate.fraction, f); drip(condensate.fraction, f); },
  });
};

/** Outline of a two-lobe rotor for pitch radius a. Rolling a circle round the pitch circle, outside then inside, gives lobes that always fit each other. */
function lobeOutline(a: number): Array<[number, number]> {
  const steps = isHigh() ? 10 : 6;
  const c = a / 4;
  return [0, 1, 2, 3].flatMap((part) => Array.from({ length: steps }, (_, i): [number, number] => {
    const t = (i / steps) * (Math.PI / 2);
    const [x, y] = part % 2 ? [3 * c * Math.cos(t) + c * Math.cos(3 * t), 3 * c * Math.sin(t) - c * Math.sin(3 * t)] : [5 * c * Math.cos(t) - c * Math.cos(5 * t), 5 * c * Math.sin(t) - c * Math.sin(5 * t)];
    const q = (part * Math.PI) / 2 - Math.PI / 4;
    return [(x * Math.cos(q) - y * Math.sin(q)) * 0.97, (x * Math.sin(q) + y * Math.cos(q)) * 0.97];
  }));
}
/** Two-lobe gas blower. The front cover comes off, so the pockets of gas can be followed from the inlet round to the outlet. */
export const biogasBlower: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  // Shafts lie one above the other, along z. y0 = middle between them; a = pitch radius; depth = half the length of the lobes
  const [y0, a, depth] = [0.95, 0.17, 0.15];
  const bore = a * 1.56;
  k.add('casing', join(plinth(2.1, 0.1, 1.9), put(skid(1.9, 1.5, 0.16), 0, 0.1), put(box(0.86, 0.18, 0.4, 'machineDark'), 0, 0.26)));
  // The casing is two equal halves, turned half round to each other; the gaps at the sides are the inlet and the outlet chamber
  const bends = isHigh() ? 18 : 8;
  const arc = Array.from({ length: bends + 1 }, (_, i): [number, number] => { const t = 0.075 - (i / bends) * (0.075 + Math.PI - 0.387); return [bore * Math.cos(t), -a + bore * Math.sin(t)]; });
  const half: Array<[number, number]> = [[-0.47, -0.51], [0.47, -0.51], [0.47, 0.03], [0.42, 0.03], [0.42, -0.15], ...arc, [-0.42, -0.27], [-0.47, -0.27]];
  const shellHalf = (turn: number) => join(put(prism(half, 2 * depth, 'machine'), 0, y0, 0, 0, 0, turn), put(prism(half, 0.004, mix('machine', 'white', 0.4)), 0, y0, depth + 0.002, 0, 0, turn));
  k.add('casing', join(shellHalf(0), shellHalf(Math.PI), // Case round the gears at the far end
    put(box(0.6, 0.96, 0.03, 'machineDark'), 0, y0 - 0.48, -depth - 0.24), ...[-1, 1].flatMap((s) => [put(box(0.03, 0.96, 0.2, 'machineDark'), s * 0.285, y0 - 0.48, -depth - 0.135), put(box(0.6, 0.03, 0.2, 'machineDark'), 0, y0 + s * 0.465 - 0.015, -depth - 0.135)]),
    // Shelf for the motor
    put(box(0.66, 0.04, 0.56, 'machineDark'), 0, y0 + 0.53, -0.04),
    ...[-0.3, 0, 0.3].flatMap((x) => [0, 1].map((s) => put(box(0.03, 0.05, 2 * depth, 'machine'), x, y0 + (s ? 0.51 : -0.56))))));
  // Clear rear wall, so that the gears show behind the lobes
  k.add('casing', put(box(0.94, 1.02, 0.035, 'white'), 0, y0 - 0.51, -depth - 0.02), { material: MAT.glass });
  const cover = join(put(box(0.94, 1.02, 0.03, 'machine'), 0, y0 - 0.51, depth + 0.02), put(casing(0.46, 0.8, 0.15, 'machineDark', 0.05), 0, y0 - 0.4, depth + 0.11),
    ...[[-0.42, -0.45], [0.42, -0.45], [-0.42, 0], [0.42, 0], [-0.42, 0.45], [0.42, 0.45], [0, 0.46], [0, -0.46]].map(([x, y]) => rod([x!, y0 + y!, depth + 0.03], [x!, y0 + y!, depth + 0.06], 0.016, 'steelDark', 6)), put(sign(ctx.item.tag ?? '', 0.13, 'white'), 0, y0 - 0.06, depth + 0.19));
  k.add('casing', cover, { shell: true, explode: [0, 0, 1.5] });
  k.label('casing', [-0.44, y0 + 0.4, depth]); k.label('casing', [0.44, y0 - 0.45, depth]);
  k.lead('inlet-nozzle', 'in', [[-0.43, 0.8, 0]]);
  k.lead('outlet-nozzle', 'out', [[0.43, 1.1, 0]]);
  k.label('inlet-nozzle', [-0.65, 0.9, 0.05]); k.label('outlet-nozzle', [0.65, 1.2, 0.05]);

  const teeth = isHigh() ? 24 : 12;
  const gear = () => join(put(wallRing(a * 0.97, 0.05, 0.035, 'brass'), 0, 0, 0, Math.PI / 2), put(cyl(0.05, 0.07, 'brass'), 0, 0, -0.01, Math.PI / 2), ...[0, 1, 2].map((i) => put(box(a * 0.85, 0.025, 0.03, 'brass'), 0, -0.0125, 0.025).translate(a * 0.45, 0, 0).rotateZ(i * 2.094)),
    ...Array.from({ length: teeth }, (_, i) => put(box(0.018, 0.016, 0.05, 'brass'), a * 0.99, -0.008, 0.025).rotateZ((i * 2 * Math.PI) / teeth)));
  const [BELT, my] = [-depth - 0.31, y0 + 0.85]; // plane of the belt, and height of the motor shaft
  const turning = [1, -1].map((s) => {
    const at: Vec3 = [0, y0 + s * a, 0];
    // At a quarter turn from each other
    const turn = s > 0 ? 0 : Math.PI / 2;
    const lobe = k.add('lobes', put(join(prism(lobeOutline(a), 2 * depth - 0.02, 'stainless'), put(prism(lobeOutline(a * 0.9), 0.004, mix('stainless', 'white', 0.4)), 0, 0, depth - 0.008)), 0, 0, 0, 0, 0, turn), { role: 'inside', at });
    k.add('lobes', rod([at[0], at[1], s > 0 ? BELT - 0.03 : -0.42], [at[0], at[1], 0.27], 0.032, 'steelDark'), { role: 'inside' });
    k.label('lobes', s > 0 ? [-0.1, 0.1, depth] : [0.1, 0.1, depth], lobe);
    const wheel = k.add('timing-gears', put(gear(), 0, 0, 0, 0, 0, turn), { role: 'inside', at: [at[0], at[1], -depth - 0.15], explode: [0, 0, -0.35] });
    k.add('shaft-seals', join(...[depth + 0.02, -depth - 0.09].map((z) => put(cyl(0.055, 0.045, 'safety'), at[0], at[1], z, Math.PI / 2))), { role: 'inside' });
    return { lobe, wheel, s };
  });
  k.explode('lobes', [0, 0, 0.5]);
  // The lobes hide now one side of the gears and now the other
  for (const x of [-0.15, 0.15, 0]) for (const s of [1, -1]) k.label('timing-gears', [x, y0 + s * (x ? a : a + 0.15), -depth - 0.09]);
  k.label('shaft-seals', [0.04, y0 - a, depth + 0.066]); k.label('shaft-seals', [-0.04, y0 + a, depth + 0.066]);
  k.explode('shaft-seals', [0, 0, 0.66]);
  // Motor on top, where it can be seen and reached; a belt behind it drives the upper shaft
  k.add('motor', join(put(motor(0.2, 0.46, my - y0 - 0.57).body, 0, my, -0.28, 0, Math.PI / 2, 0), rod([0, my, -0.28], [0, my, BELT - 0.03], 0.03, 'steel')));
  k.explode('motor', [0, 0.5, 0]);
  k.label('motor', [0.1, my + 0.17, 0]); k.label('motor', [0, my, 0.18]);
  const pulleys = [y0 + a, my].map((y) => k.add('coupling', join(put(wallRing(0.15, 0.05, 0.03, 'steelDark'), 0, 0, 0, Math.PI / 2), put(cyl(0.05, 0.05, 'steelDark'), 0, 0, 0, Math.PI / 2), ...[0, 1, 2].map((i) => put(box(0.28, 0.035, 0.03, 'steel'), 0, -0.0175, 0.025).rotateZ((i * Math.PI) / 3))), { role: 'moving', at: [0, y, BELT - 0.025] }));
  k.add('coupling', join(...[-1, 1].map((s) => put(box(0.014, my - y0 - a, 0.044, 'rubber'), s * 0.157, y0 + a, BELT)), ...[[my, -Math.PI / 2], [y0 + a, Math.PI / 2]].map(([y, from]) => put(revolve([[0.15, -0.022], [0.164, -0.022], [0.164, 0.022], [0.15, 0.022]], 'rubber', { from: from! - Math.PI / 2, sweep: Math.PI }), 0, y!, BELT, Math.PI / 2)),
    // Guard: a plate behind the belt with a rim round it, so that the belt can still be seen
    put(box(0.5, my - y0 + 0.34, 0.015, 'safety'), 0, y0 - 0.06, BELT - 0.07), ...[-1, 1].map((s) => put(box(0.015, my - y0 + 0.34, 0.1, 'safety'), s * 0.25, y0 - 0.06, BELT - 0.02)), put(box(0.5, 0.015, 0.1, 'safety'), 0, my + 0.27, BELT - 0.02)));
  k.explode('coupling', [0, 0, -0.9]);
  k.label('coupling', [0.1, 0.1, 0.05], pulleys[1]); k.label('coupling', [0.22, my + 0.2, BELT - 0.06]); k.label('coupling', [-0.22, my + 0.2, BELT - 0.06]);

  const [raw, pressed] = [tone('raw-biogas', 0.45), tone('raw-biogas', 0.1)];
  const come = stream(k, 'inlet-nozzle', [ctx.item.ports.in!.pos, [-0.4, 0.8, 0], [-0.28, y0, 0.03]], { count: 14, size: 0.022, from: raw, spread: [0.03, 0.05, 0.12], pinch: false });
  const leave = stream(k, 'outlet-nozzle', [[0.28, y0, 0.03], [0.4, 1.1, 0], ctx.item.ports.out!.pos], { count: 16, size: 0.02, from: pressed, spread: [0.03, 0.05, 0.12], pinch: false });
  // Gas shut in between lobe and casing travels with the lobe; it is let go where the lobes meet
  const EACH = isHigh() ? 11 : 6;
  const pocket = k.add('casing', drop('white'), { role: 'inside', count: EACH * 4 }) as THREE.InstancedMesh;
  for (let i = 0; i < EACH * 4; i++) pocket.setColorAt(i, colourOf(raw));
  const leak = puffs(k, 'outlet-nozzle', [0.97, 1.16, 0], { count: 26, paint: tone('raw-biogas', 0.15), from: 0.1, out: 0.7, rise: 1.9, size: [0.07, 0.2] });
  const [filled, tint] = [follower(2), new THREE.Color()];
  let turned = 0;
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.04, cutCentre: [0, 0, depth - 0.03], labelAnchor: [0, 2.35, 0], dispose: () => leak.material.dispose(),
    update: (f) => {
      const { rawGas } = f.sim.flows;
      turned += f.dt * f.speed * SPIN.medium * 0.6;
      for (const t of turning) t.lobe.rotation.z = t.wheel.rotation.z = -t.s * turned;
      for (const w of pulleys) w.rotation.z = -turned;
      leak.update(f.sim.readings.leakFlow > 0 ? 0.5 + 0.5 * Math.min(1, f.sim.readings.leakFlow / d('leakFlow')) : 0, f);
      if (!f.inside) return;
      come(rawGas.fraction, f); leave(rawGas.fraction, f);
      const full = filled(Math.min(1, rawGas.fraction * 5), f.dt);
      turning.forEach(({ s }, r) => {
        for (let i = 0; i < EACH * 2; i++) {
          // Waist of the lobe, seen in the turning frame; top: over from left to right, bottom: under
          const home = (i < EACH ? 0 : Math.PI) + (s > 0 ? 0 : Math.PI / 2) + Math.PI / 2 + (chance(i, 1) - 0.5) * 1.5;
          const q = home - s * turned;
          const edge = 1 - Math.abs(home % Math.PI - (s > 0 ? Math.PI / 2 : 0)) / 2; // pocket is deepest in its middle
          const away = 0.55 + s * Math.sin(q); // how far round on the casing side
          const dist = a * (0.75 + 0.7 * chance(i, 2) * Math.min(1, Math.max(0.4, edge)));
          const w = 0.021 * full * Math.min(1, Math.max(0, away * 3));
          const j = r * EACH * 2 + i;
          place(pocket, j, dist * Math.cos(q), y0 + s * a + dist * Math.sin(q), (chance(i, 3) - 0.35) * depth * 1.5, w);
          pocket.setColorAt(j, tint.copy(colourOf(raw)).lerp(colourOf(pressed), Math.min(1, Math.max(0, 0.5 + Math.cos(q)))));
        }
      });
      pocket.instanceMatrix.needsUpdate = true;
      pocket.instanceColor!.needsUpdate = true;
    },
  });
};

/** Washing tower: gas climbs through two beds of loose rings while liquid runs down over them. */
export const scrubber: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, R, h, pool] = [0.78, 0.95, 7, 0.62];
  const paint = mix('water', 'cladding', 0.7);
  const cut = mix(paint, 'white', 0.45);
  const water = mix('water', 'white', 0.25);
  // Tower in three pieces that lift off one another
  const lift = { low: 0, mid: 1.3, top: 3.3 };
  const tiers = [[0.85, 3.12, lift.low], [3.12, 4.66, lift.mid], [4.66, 6.62, lift.top]] as const;
  k.add('shell', cyl(1.12, 0.1, 'plinth'));
  for (const [y0, y1, up] of tiers) {
    const o = { explode: [0, up, 0] as Vec3 };
    k.add('shell', join(revolve([[r, y0], [r, y1]], paint), y0 > 1 && girth(r, y0, 0.07, 0.05, 'claddingDark'), y1 < 6 && girth(r, y1 - 0.055, 0.07, 0.05, 'claddingDark'), y1 < 6 && put(boltCircle(r + 0.04, y1 - 0.005, 16, 0.013), 0, 0),
      y1 > 6 && revolve([[r, 6.62], [r * 0.9, 6.8], [r * 0.5, 6.93], [0, h - 0.04]], paint), y0 < 1 && wrap(put(sign(ctx.item.tag ?? '', 0.24, 'machineDark'), 0, 2.5), r + 0.012, 1.2),
      y0 < 1 && manhole(0.24, polar(2.5, r - 0.02, 1.38), polar(2.5, 1, 0)), y0 > 4 && manhole(0.2, polar(2.5, r - 0.02, 5.9), polar(2.5, 1, 0))), { shell: true, ...o });
    k.section('shell', sheet(y1 > 6 ? [[r - 0.035, y0], [r, y0], [r, y1], [r * 0.9, 6.8], [r * 0.5, 6.93], [0, h - 0.04], [0, h - 0.08], [r * 0.48, 6.89], [r * 0.87, 6.76], [r - 0.035, y1]] : [[r - 0.035, y0], [r, y0], [r, y1], [r - 0.035, y1]], cut), o);
  }
  k.add('shell', put(ladder(5.6), 0, 0.1, r + 0.2).rotateY(Math.PI - 0.5));
  for (const e of k.edges('shell')) k.label('shell', [r - 0.01, 2.4, 0], e);

  k.add('sump', join(put(cyl(R, 0.72, 'machineDark'), 0, 0.1), put(revolve([[R, 0], [r, 0.05]], 'machineDark'), 0, 0.82)), { shell: true });
  k.section('sump', sheet([[0, 0.1], [R, 0.1], [R, 0.82], [r, 0.87], [r - 0.04, 0.87], [r - 0.04, 0.82], [R - 0.04, 0.79], [R - 0.04, 0.15], [0, 0.15]], mix('machineDark', 'white', 0.4)));
  const sump = k.liquid('sump', R - 0.045, water, 0.15);
  k.label('sump', [0.4, 0.4, 0], k.edges('sump')[0]); k.label('sump', [0.4, 0.4, 0], k.edges('sump')[1]);
  k.lead('gas-inlet', 'in', [[-0.5, 1.1, 0]]);
  k.label('gas-inlet', [-0.95, 1.2, 0.02]);
  k.lead('gas-outlet', 'out', [[0.6, 6.5, 0]]);
  k.explode('gas-outlet', [0, lift.top, 0]);
  k.lead('boiler-branch', 'fuel', [[0, 5.5, 0.55]]);
  k.label('boiler-branch', [0, 5.55, 0.9]);

  // Beds of short open rings, drawn one by one on the cut faces and on top
  const ring = () => revolve([[1, -0.8], [1, 0.8]], 'white', { seg: isHigh() ? 9 : 6 });
  const yellow = [0, 1, 2, 3].map((i) => colourOf(mix('beads', i % 2 ? 'white' : 'safety', 0.12 + 0.1 * i)));
  for (const [y0, up] of [[1.7, 0.45], [3.25, lift.mid + 0.5]] as const) {
    const [y1, o] = [y0 + 1.2, { explode: [0, up, 0] as Vec3 }];
    k.add('packing', put(cyl(r - 0.045, y1 - y0 - 0.03, mix('beads', 'steelDark', 0.35)), 0, y0), { role: 'inside', shell: true, ...o });
    const [across, high] = [isHigh() ? 11 : 7, isHigh() ? 17 : 11];
    const faces = k.section('packing', ring(), { count: across * high, ...o }) as THREE.InstancedMesh[];
    k.section('packing', sheet([[0, y0], [r - 0.045, y0], [r - 0.045, y1 - 0.03], [0, y1 - 0.03]], mix('beads', 'steelDark', 0.45)), o);
    faces.forEach((m, e) => {
      for (let i = 0; i < across * high; i++) {
        const s = i + 500 * e;
        const [a, b] = [chance(s, 1) * 6.28, chance(s, 2) - 0.5];
        const flat = Math.sqrt(1 - b * b);
        place(m, i, ((i % across) + 0.35 + 0.3 * chance(s, 3)) * ((r - 0.045) / across), y0 + (Math.floor(i / across) + 0.3 + 0.4 * chance(s, 4)) * ((y1 - y0) / high), 0, 0.034, 0.034, flat * Math.cos(a), flat * Math.sin(a), b);
        m.setColorAt(i, yellow[Math.floor(chance(s, 5) * 4)]!);
      }
      k.label('packing', [r * 0.6, y0 + 0.7, 0], m);
    });
    const N = isHigh() ? 110 : 50;
    const heap = k.add('packing', ring(), { role: 'inside', shell: true, count: N, ...o }) as THREE.InstancedMesh;
    for (let i = 0; i < N; i++) { const q = Math.sqrt((i + 0.5) / N) * (r - 0.09); const a = i * 2.4; place(heap, i, q * Math.cos(a), y1 - 0.02, q * Math.sin(a), 0.036, 0.036, Math.cos(i), chance(i, 6), Math.sin(i)); heap.setColorAt(i, yellow[i % 4]!); }
    k.add('packing-support', join(put(wallRing(r - 0.035, 0.05, 0.05, 'steelDark'), 0, y0 - 0.055), ...Array.from({ length: 11 }, (_, i) => { const x = (i - 5) * 0.13; const z = Math.sqrt((r - 0.05) ** 2 - x * x); return bar([x, y0 - 0.03, -z], [x, y0 - 0.03, z], 0.025, 0.045, 'steelDark'); })), { role: 'inside', shell: true, explode: [0, up - 0.25, 0] });
    for (const m of k.section('packing-support', sheet([[0, y0 - 0.055], [r - 0.04, y0 - 0.055], [r - 0.04, y0 - 0.005], [0, y0 - 0.005]], 'steelDark'), { explode: [0, up - 0.25, 0] })) k.label('packing-support', [r * 0.35, y0 - 0.03, 0], m);
  }
  meshPad(k, r - 0.04, 5.08, 0.18, [0, 2.75, 0]);
  const nozzles: Vec3[] = [[-0.45, 4.85, 0], [0, 4.85, 0], [0.4, 4.85, 0]];
  k.add('spray-nozzle', join(rod([-0.5, 4.88, 0], [0.42, 4.88, 0], 0.04, 'steel'), ...nozzles.map(([x]) => put(join(cyl(0.025, 0.07, 'brass'), put(cyl(0.065, 0.06, 'brass', 0.03), 0, -0.05)), x, 4.8, 0))), { role: 'inside' });
  const mist = k.add('spray-nozzle', join(...nozzles.map(([x]) => put(revolve([[0.24, 0], [0.04, 0.3]], water), x, 4.47, 0))), { role: 'inside', material: MAT.glass });
  k.explode('spray-nozzle', [0, 2.2, 0]);
  k.label('spray-nozzle', [0, 4.88, 0.04]); k.label('spray-nozzle', [-0.45, 4.8, 0.05]);
  // From the bottom of the pool to the pump, and from the top of the pump up the tower to the spray
  k.add('circulation-pipe', join(tube(roundCorners([[0.88, 0.3, 0.3], [1.3, 0.3, 0.3], [1.3, 0.3, 1.4], [1.03, 0.3, 1.4]], 0.12, 5), 0.045, water), tube(roundCorners([[0.834, 0.55, 1.4], [0.834, 0.95, 1.4], [0.834, 0.95, 0.64], [0.834, 4.88, 0.64], [0.42, 4.88, 0.64], [0.42, 4.88, 0]], 0.12, 5), 0.045, water),
    ...[1.6, 3.4].map((y) => bar([0.6, y, 0.5], [0.834, y, 0.64], 0.05, 0.05, 'steel'))));
  k.label('circulation-pipe', [0.86, 2.6, 0.68]); k.label('circulation-pipe', [0.8, 1.6, 0.68]);
  k.explode('circulation-pipe', [0.6, 0, 0.4]);

  const { in: from, out: to } = ctx.item.ports;
  const gas = stream(k, 'gas-inlet', [from!.pos, [-0.1, 1.15, 0], [0, 6.1, 0], to!.pos], { count: 120, size: 0.034, from: tone('raw-biogas', 0.15), to: tone('clean-biogas', 0.35), change: [0.2, 0.62], spread: 0.62, bend: 0.5, speed: 0.55 });
  const fuel = stream(k, 'boiler-branch', [[0.05, 5.5, 0.2], ctx.item.ports.fuel!.pos], { count: 5, size: 0.022, from: tone('clean-biogas', 0.35), spread: 0.02 });
  // Red specks are hydrogen sulphide, in proportion to the raw gas; most disappear in the packing and the share that slips through leaves with the gas
  const way = new RoutePath(roundCorners([from!.pos, [-0.1, 1.15, 0], [0, 6.1, 0], to!.pos], 0.5, 5));
  const s = newSample();
  let [much, slips] = [0, 0];
  const bad = k.swarm('packing', drop('warnRed'), 150, 0.05, (u, i, at) => {
    way.sample(u * way.length, s);
    const [a, r] = [i * 2.4, 0.62 * Math.sqrt(chance(i, 1)) * Math.min(1, u * 5, (1 - u) * 5)];
    const here = chance(i, 2) < much && (u < 0.22 + 0.4 * chance(i, 3) || chance(i, 4) < slips);
    at[0] = s.x + r * Math.cos(a); at[1] = here ? s.y : -9; at[2] = s.z + r * Math.sin(a); // out of sight under the ground
  });
  const wash = stream(k, 'spray-nozzle', [[0, 4.75, 0], [0, pool, 0]], { count: 130, size: 0.018, from: water, spread: [0.68, 0.05, 0.68], pinch: false, long: 2.6, speed: 0.8 });
  return k.finish({
    cutFacing: 2.05, cutAngle: 2.18, labelAnchor: [0, h + 0.5, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.98, h: 0.9 }, { kind: 'cyl', x: 0, y: 0.9, z: 0, r: r + 0.05, h: h - 0.9 }],
    update: (f) => {
      const wet = f.sim.machines['scrubber-pump']!.speed;
      mist.visible = wet > 0;
      const { h2sRaw, h2sScrubbed } = f.sim.readings;
      [much, slips] = [h2sRaw / CONTROL_SPECS.h2sLevel.max, h2sScrubbed / Math.max(1, h2sRaw)];
      if (f.inside) bad((markerStep(f.sim.flows.rawGas.fraction, f.dt) * 0.55) / way.length, Math.min(1, f.sim.flows.rawGas.fraction * 5));
      gas(f.sim.flows.rawGas.fraction, f); fuel(f.sim.flows.boilerGas.fraction, f); wash(wet, f);
      if (f.inside) sump(pool, f);
    },
  });
};

/** Bundle of tubes in a drum. Cold water runs inside the tubes from right to left, gas zigzags round them from left to right. */
export const gasCooler: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  // y = axis, r = drum, half = half the length between the tube plates
  const [y, r, half] = [1.1, 0.34, 0.62];
  const [cold, warm] = [MEDIA['chilled-water'].colour as Paint, mix(MEDIA['chilled-water'].colour as Paint, MEDIA['hot-water-return'].colour as Paint, 0.6)];
  const up: Vec3 = [0, 1.15, 0];
  k.add('shell', plinth(2.5, 0.08, 1.2));
  k.add('shell', join(...[-0.42, 0.42].map((x) => put(saddle(r + 0.05, y - 0.08), x, 0.08))), { shell: true });
  k.add('shell', join(put(disc(r + 0.05, 2 * half - 0.1, 'cladding'), -half + 0.05, y), ...[-0.3, 0, 0.3].map((x) => put(revolve([[r + 0.05, 0], [r + 0.062, 0], [r + 0.062, 0.03], [r + 0.05, 0.03]], 'claddingDark'), x, y, 0, 0, 0, -Math.PI / 2)), put(disc(r - 0.005, 2 * half - 0.01, 'steelDark'), -half + 0.005, y),
    put(sign(ctx.item.tag ?? '', 0.13, 'machineDark'), 0, y - 0.06, r + 0.055)), { shell: true, explode: up });
  const strip = (a: number, b: number, paint: Paint) => join(...[1, -1].map((s) => sheet(s > 0 ? [[0, y + a], [half - 0.03, y + a], [half - 0.03, y + b], [0, y + b]] : [[0, y - b], [half - 0.03, y - b], [half - 0.03, y - a], [0, y - a]], paint)));
  const walls = k.section('shell', join(strip(r - 0.02, r + 0.006, 'steel'), strip(r + 0.006, r + 0.05, 'insulation')), { explode: up });
  for (const m of walls) k.label('shell', [0.25, y + r + 0.02, 0], m);
  // Gas comes in and leaves through the top, clear of the water boxes at the ends
  for (const [port, s] of [['in', -1], ['out', 1]] as const) {
    k.lead('gas-nozzles', port, [[s * 1.02, y, 0], [s * 1.02, 1.66, 0], [s * 0.45, 1.66, 0], [s * 0.45, y + r - 0.02, 0]]);
    k.label('gas-nozzles', [s * 0.75, 1.75, 0]);
  }
  k.explode('gas-nozzles', up);
  ([[1, cold], [-1, warm]] as const).forEach(([s, paint], i) => {
    const o = { explode: [s * 0.55, 0, 0] as Vec3 };
    const cap = (q: number, x0: number, l: number, p: Paint) => put(revolve([[0, 0], [q, 0], [q, l * 0.55], [q * 0.75, l * 0.85], [0, l]], p, { crease: 0.6 }), s * x0, y, 0, 0, 0, (-s * Math.PI) / 2);
    k.add('water-box', cap(r, half + 0.03, 0.28, 'machineDark'), { shell: true, ...o });
    k.add('water-box', put(disc(r + 0.08, 0.035, 'steel'), s * half + (s > 0 ? 0.03 : -0.065), y), { shell: true, ...o });
    k.add('tube-bundle', put(disc(r + 0.08, 0.03, 'steel'), s * half - 0.015, y), { shell: true });
    k.add('water-box', cap(r - 0.03, half + 0.03, 0.25, paint), { role: 'inside', shell: true, ...o });
    const face = k.add('water-box', put(sheet([[half + 0.03, -r + 0.03], [half + 0.17, -r + 0.03], [half + 0.24, -r * 0.7], [half + 0.28, 0], [half + 0.24, r * 0.7], [half + 0.17, r - 0.03], [half + 0.03, r - 0.03]], paint), 0, y), { role: 'inside', material: MAT.shell, to: k.edges('water-box')[i]!, ...o });
    k.label('water-box', [half + 0.14, y + 0.12, 0], face);
    k.lead('water-nozzles', s > 0 ? 'cwIn' : 'cwOut', [[s * 0.6, 0.6, -0.36], [s * 0.76, 0.6, -0.36], [s * 0.76, 0.6, 0], [s * 0.76, y - r + 0.03, 0]], paint);
    k.label('water-nozzles', [s * 0.76, 0.66, 0.03]);
  });

  // Rows of tubes; the gaps between the baffles and the drum lie at the bottom, the top and the bottom again
  const rows = [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].flatMap((dy, i) => { const n = Math.floor(Math.sqrt((r - 0.05) ** 2 - dy * dy) / 0.085); return Array.from({ length: 2 * n + 1 }, (_, q): readonly [number, number] => [y + dy, (q - n + (i % 2 ? 0.5 : 0)) * 0.085]).filter((p) => Math.hypot(p[0] - y, p[1]) < r - 0.035); });
  const tubes = k.add('tube-bundle', shade(join(...rows.map(([ty, z]) => put(cyl(0.017, 2 * half, cold, 0.017, isHigh() ? 7 : 5), -half, ty, z, 0, 0, -Math.PI / 2))), warm, cold, (x) => 0.5 + x / (2 * half)), { role: 'inside' });
  k.label('tube-bundle', [0.12, y + 0.08, 0.26], tubes); k.label('tube-bundle', [-0.42, y + 0.02, 0.29], tubes);
  const plate = (open: number): Array<[number, number]> => { const a0 = Math.asin(0.5); const n = isHigh() ? 24 : 12; return Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = -a0 + ((Math.PI + 2 * a0) * i) / n; return [(r - 0.015) * Math.cos(a), open * (r - 0.015) * Math.sin(a)]; }); };
  k.add('baffles', join(...[-0.3, 0, 0.3].map((x, i) => put(prism(i === 1 ? plate(-1).reverse() : plate(1), 0.014, 'steel'), x, y, 0, 0, Math.PI / 2))), { role: 'inside', explode: [0, 0, 0.95] });
  k.label('baffles', [0.3, y + 0.05, 0.31], k.part('baffles').children[0]);

  // Water that settles runs to the lowest point and out through a small trap
  k.add('drain', put(box(1.1, 0.025, 0.2, tone('condensate', 0)), 0, y - r + 0.012), { role: 'inside' });
  k.lead('drain', 'drain', [[0, 0.25, 0], [0, y - r, 0]]);
  k.add('drain', join(put(cyl(0.085, 0.17, 'machineDark'), 0, 0.36), put(cyl(0.1, 0.025, 'steel'), 0, 0.53)));
  k.label('drain', [0, 0.45, 0.085]);
  const dial = gauge(0.09, 0.05);
  const face = k.add('thermometer', put(dial.body, 0.72, 1.87, 0.03), { explode: up });
  const needle = k.add('thermometer', dial.needle, { role: 'moving', at: [0.72, 1.87, 0.03], explode: up });
  k.label('thermometer', [0.72, 1.93, 0.05], face);

  // In front of the tubes and never below the cut shell: the way bulges out with the bundle
  const [low, high, z, out] = [y - 0.2, y + 0.2, 0.19, 0.27];
  const [damp, dry] = [tone('clean-biogas', 0.15), mix(tone('clean-biogas', 0.45), cold, 0.35)];
  const gas = stream(k, 'gas-nozzles', [[-0.45, 1.6, 0], [-0.45, high, z], [-0.45, y, out], [-0.45, low, z], [-0.15, low, z], [-0.15, y, out], [-0.15, high, z], [0.15, high, z], [0.15, y, out], [0.15, low, z], [0.45, low, z], [0.45, y, out], [0.45, high, z], [0.45, 1.6, 0]], { count: 90, size: 0.021, from: damp, to: dry, spread: [0.07, 0.02, 0.03], bend: 0.06, speed: 0.3 });
  const rain = stream(k, 'drain', [[0, y + 0.2, 0.05], [0, y - r + 0.05, 0.05]], { count: 40, size: 0.0085, from: tone('condensate', 0.15), spread: [0.55, 0.14, 0.06], pinch: false, long: 2.2, speed: 0.22 });
  // Pale collars show which way the water goes
  const seen = rows.filter(([ty, tz]) => tz > 0.4 * Math.sqrt((r - 0.05) ** 2 - (ty - y) ** 2));
  const PER = isHigh() ? 4 : 3;
  const collars = k.add('tube-bundle', revolve([[1.25, -1], [1.6, -0.5], [1.25, 1]], 'white', { seg: 7 }), { role: 'inside', count: seen.length * PER }) as THREE.InstancedMesh;
  let gone = 0;
  const heat = follower(1.5);
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.08, labelAnchor: [0, 2.15, 0],
    update: (f) => {
      const { upgradingGas, chilledWater, condensate } = f.sim.flows;
      needle.rotation.z = 1.9 - 3.8 * Math.min(1, heat(f.sim.readings.cooledGasTemp, f.dt) / 40);
      if (!f.inside) return;
      gas(upgradingGas.fraction, f);
      rain(upgradingGas.fraction > 0.004 ? condensate.fraction : 0, f);
      gone = (gone + (markerStep(chilledWater.fraction, f.dt) * 0.3) / ((2 * half) / PER)) % 1;
      seen.forEach(([ty, tz], row) => { for (let i = 0; i < PER; i++) { const u = (i + (gone + chance(row, 2)) % 1) / PER; const w = 0.017 * Math.min(1, u * 20, (1 - u) * 20); place(collars, row * PER + i, half - 2 * half * u, ty, tz, w, w * 1.6, -1, 0, 0); } });
      collars.instanceMatrix.needsUpdate = true;
    },
  });
};

/** Packaged water chiller: a closed ring of refrigerant takes heat from the water below and hands it to the air in the coils at both ends. */
export const chiller: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { cwIn, cwOut } = ctx.item.ports;
  const [hot, liquid, cold, vapour] = [mix('warnRed', 'white', 0.1), mix('safety', 'white', 0.15), tone('chilled-water', 0.55), mix('machine', 'white', 0.2)];
  const [chilled, back] = [MEDIA['chilled-water'].colour as Paint, mix(MEDIA['chilled-water'].colour as Paint, MEDIA['hot-water-return'].colour as Paint, 0.6)];
  const lift: Vec3 = [0, 1.1, 0];
  k.add('cabinet', join(plinth(2.7, 0.1, 1.7), put(skid(2.5, 1.5, 0.12), 0, 0.1)));
  // Open-ended housing: roof with the fans, back wall and corner posts; the ends are the coils
  k.add('cabinet', join(put(box(2.5, 0.08, 1.5, 'cladding'), 0, 1.5), put(box(2.5, 1.28, 0.03, 'cladding'), 0, 0.22, -0.735), put(box(2.5, 1.28, 0.03, 'cladding'), 0, 0.22, 0.735),
    ...[-0.62, 0.62].map((x) => join(put(box(1.12, 1.12, 0.02, 'claddingDark'), x, 0.3, 0.755), put(box(0.03, 0.16, 0.03, 'steelDark'), x + (x > 0 ? -0.46 : 0.46), 0.85, 0.775))), put(sign(ctx.item.tag ?? '', 0.14, 'white'), -0.62, 1.2, 0.77)), { shell: true, explode: lift });
  for (const m of k.section('cabinet', sheet([[0, 1.5], [1.25, 1.5], [1.25, 1.58], [0, 1.58]], mix('cladding', 'white', 0.4)), { explode: lift })) k.label('cabinet', [0.75, 1.54, 0], m);
  const fans = [-0.62, 0.62].map((x) => {
    const p = axialFan(0.48);
    const up: Vec3 = [0, 1.9, 0];
    k.add('fans', put(p.ring, x, 1.66), { explode: up });
    k.add('fans', put(motor(0.07, 0.16, 0.08).body, x, 1.52, 0, 0, 0, Math.PI / 2), { explode: up });
    const b = k.add('fans', p.blades, { role: 'moving', at: [x, 1.66, 0], explode: up });
    k.label('fans', [0, 0.06, 0.05], b);
    return b;
  });
  // Coils: thin upright fins on level tubes
  for (const s of [-1, 1]) {
    const o = { explode: [s * 0.75, 0, 0] as Vec3 };
    const n = isHigh() ? 38 : 14;
    k.add('condenser-coil', join(...Array.from({ length: n }, (_, i) => put(box(0.1, 1.2, 0.012, 'galvanised'), s * 1.17, 0.26, -0.68 + (1.36 * i) / (n - 1))), ...[0.24, 1.44].map((y) => put(box(0.13, 0.05, 1.42, 'steelDark'), s * 1.17, y))), { shell: true, ...o });
    const pipes = k.add('condenser-coil', join(...Array.from({ length: 7 }, (_, i) => rod([s * 1.17, 0.4 + i * 0.16, -0.7], [s * 1.17, 0.4 + i * 0.16, 0], 0.02, mix(liquid, hot, i / 6), 7))), { role: 'inside', ...o });
    k.label('condenser-coil', [s * 1.13, 0.9, -0.02], pipes);
  }

  // Refrigerant ring
  const line = (key: string, pts: readonly Vec3[], paint: Paint, r = 0.024) => k.add(key, tube(roundCorners(pts, 0.08, 4), r, paint, { seg: isHigh() ? 9 : 6 }), { role: 'inside' });
  const [cx, cz, top] = [-0.62, 0.05, 0.78];
  const squeeze: Vec3[] = [[cx, top, cz], [cx, 1.36, cz], [-1.12, 1.36, cz], [-1.12, 1.36, -0.1]];
  const drain: Vec3[] = [[-1.12, 0.4, -0.1], [-1.12, 0.31, -0.1], [-1.12, 0.31, -0.3], [-0.24, 0.31, -0.3], [-0.24, 0.31, 0.5], [-0.24, 0.36, 0.5]];
  const boil: Vec3[] = [[-0.24, 0.4, 0.5], [-0.24, 0.48, 0.5], [-0.24, 0.48, 0.12], [-0.05, 0.48, 0.12], [0.75, 0.48, 0.12], [0.75, 0.86, 0.12], [-0.3, 0.86, 0.12], [-0.3, 0.6, 0.12], [cx + 0.16, 0.6, cz]];
  line('refrigerant-compressor', squeeze, hot);
  line('refrigerant-compressor', [[cx, 1.36, cz], [1.12, 1.36, cz], [1.12, 1.36, -0.1]], hot);
  line('expansion-valve', drain, liquid);
  line('expansion-valve', [[1.12, 0.4, -0.1], [1.12, 0.31, -0.1], [1.12, 0.31, -0.3], [-0.24, 0.31, -0.3]], liquid);
  line('expansion-valve', boil.slice(0, 4), cold);
  line('refrigerant-compressor', boil.slice(4), vapour, 0.034);
  k.add('refrigerant-compressor', join(put(revolve([[0, 0], [0.2, 0], [0.21, 0.06], [0.21, 0.42], [0.15, 0.52], [0, 0.55]], 'machineDark', { crease: 0.9 }), cx, 0.25, cz), put(box(0.16, 0.14, 0.08, 'machine'), cx, 0.5, cz + 0.21), ...[0, 2.1, 4.2].map((a) => put(cyl(0.035, 0.04, 'rubber'), ...polar(a, 0.17, 0.22)).translate(cx, 0, cz))), { role: 'inside' });
  k.label('refrigerant-compressor', [cx - 0.05, 0.7, cz + 0.17]);
  // Narrow valve with its adjusting cap: hot side below, cold side above
  k.add('expansion-valve', join(put(cyl(0.045, 0.1, 'brass'), -0.24, 0.33, 0.5), put(cyl(0.028, 0.09, 'brass'), -0.24, 0.38, 0.5, Math.PI / 2), put(cyl(0.065, 0.03, 'steel'), -0.24, 0.38, 0.58, Math.PI / 2)), { role: 'inside' });
  k.label('expansion-valve', [-0.24, 0.38, 0.61]);

  // Evaporator: drum with the water, tubes with boiling refrigerant showing through
  k.add('evaporator', put(lyingVessel(0.19, 1.0, chilled), 0.35, 0.56, 0.12), { role: 'inside', material: MAT.glass });
  k.add('evaporator', join(...[-0.12, 0.82].map((x) => put(disc(0.2, 0.025, 'steelDark'), x, 0.56, 0.12)), ...[-0.08, 0.08].flatMap((z) => [0.5, 0.62].map((y) => rod([-0.12, y, 0.12 + z], [0.82, y, 0.12 + z], 0.022, cold, 7))), ...[0.05, 0.65].map((x) => put(box(0.05, 0.16, 0.3, 'steelDark'), x, 0.22, 0.12))), { role: 'inside' });
  k.label('evaporator', [0.4, 0.6, 0.31]);
  // Water: in at the left, round the tubes, then the pump sends it out at the right
  const water: Vec3[] = [cwIn!.pos, [-0.6, 0.6, 0.42], [0, 0.6, 0.42], [0, 0.6, 0.2], [0, 0.52, 0.12], [0.7, 0.52, 0.12], [0.96, 0.52, 0.12], [0.96, 0.4, 0.12], [0.96, 0.4, 0.45], [0.96, 0.6, 0.45], [0.6, 0.6, 0.45], cwOut!.pos];
  k.lead('water-nozzles', 'cwIn', [[-0.6, 0.6, 0.42], [0, 0.6, 0.42], [0, 0.6, 0.27]], back);
  k.lead('water-nozzles', 'cwOut', [[0.6, 0.6, 0.45], [0.96, 0.6, 0.45], [0.96, 0.5, 0.45]], chilled);
  k.add('water-nozzles', tube(roundCorners(water.slice(6, 9), 0.06, 4), 0.027, chilled, { seg: 9 }), { role: 'inside' });
  k.add('water-pump', join(put(revolve([[0, 0], [0.1, 0], [0.11, 0.03], [0.11, 0.1], [0.07, 0.14], [0, 0.14]], 'machine'), 0.96, 0.33, 0.45), put(motor(0.075, 0.2, 0.08).body, 0.96, 0.47, 0.45, 0, 0, -Math.PI / 2), put(box(0.2, 0.11, 0.2, 'steelDark'), 0.96, 0.22, 0.45)), { role: 'inside' });
  k.label('water-pump', [0.92, 0.6, 0.54]); k.label('water-pump', [0.96, 0.4, 0.57]);

  const beads = { count: 22, size: 0.036, long: 1.3, speed: 0.3, bend: 0.08 };
  const warmSide = stream(k, 'refrigerant-compressor', [...squeeze, ...drain], { ...beads, count: 26, from: mix(hot, 'white', 0.35), to: mix(liquid, 'white', 0.35), change: [0.3, 0.55] });
  const coldSide = stream(k, 'evaporator', boil, { ...beads, count: 24, from: mix(cold, 'white', 0.3), to: mix(vapour, 'white', 0.4), change: [0.25, 0.6] });
  const flowing = stream(k, 'water-nozzles', water, { ...beads, count: 24, size: 0.034, from: mix(back, 'white', 0.45), to: mix(chilled, 'white', 0.45), change: [0.35, 0.6] });
  const wind = [-1, 1].map((s) => stream(k, 'fans', [[s * 1.75, 0.85, -0.3], [s * 0.85, 0.95, -0.3], [s * 0.62, 1.2, -0.1], [s * 0.62, 2.4, 0]], { count: 34, size: 0.024, from: tone('air', 0.5), to: mix('warnRed', 'white', 0.6), change: [0.25, 0.45], spread: [0.22, 0.35, 0.3], bend: 0.35, speed: 0.6 }));
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.06, labelAnchor: [0, 2.2, 0],
    update: (f) => {
      for (const b of fans) b.rotation.y += f.dt * f.speed * SPIN.fast * 0.8;
      for (const s of [warmSide, coldSide, ...wind]) s(f.speed, f);
      flowing(f.sim.flows.chilledWater.fraction, f);
    },
  });
};

/** Water from two drains collects here until the float starts the pump. Half of the cover is a clear pane, so the water can be seen. */
export const condensatePit: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const water = MEDIA.condensate.colour as Paint;
  k.add('walls', join(...[0, 1, 2, 3].map((i) => put(box(i % 2 ? 1.6 : 1.28, 0.5, 0.16, 'concrete'), 0, 0, 0.72).rotateY((i * Math.PI) / 2)), box(1.4, 0.06, 1.4, 'concreteDark')));
  k.add('cover', join(...[0, 1, 2, 3].map((i) => put(box(1.5, 0.04, 0.09, 'steelDark'), 0, 0.5, 0.7).rotateY((i * Math.PI) / 2)), put(box(0.09, 0.04, 1.4, 'steelDark'), -0.15, 0.5), put(box(0.55, 0.035, 1.4, 'steel'), -0.45, 0.5), rod([-0.62, 0.56, 0.4], [-0.62, 0.56, 0.6], 0.012, 'safety', 6), put(sign(ctx.item.tag ?? '', 0.08, 'steelDark'), -0.45, 0.54, 0.1, -Math.PI / 2)));
  k.add('cover', put(box(0.8, 0.02, 1.32, 'white'), 0.29, 0.515), { material: MAT.glass });
  k.lead('inlet-pipes', 'in1', [[-0.02, 0.25, 0]]);
  k.lead('inlet-pipes', 'in2', [[0.24, 0.25, 0]]);
  k.lead('sump-pump', 'out', [[0, 0.4, -0.25], [0, 0.28, -0.25]]);
  k.add('sump-pump', join(put(cyl(0.12, 0.03, 'steelDark'), 0, 0.06, -0.25), put(cyl(0.1, 0.2, 'machine'), 0, 0.09, -0.25), put(cyl(0.07, 0.04, 'machineDark'), 0, 0.29, -0.25), tube([[0.05, 0.32, -0.25], [0.12, 0.42, -0.3], [0.3, 0.45, -0.45], [0.42, 0.45, -0.5], [0.42, 0.45, -0.66]], 0.012, 'rubber', { seg: 5 })));
  const pool = k.add('water', put(box(1.28, 0.02, 1.28, water), 0, -0.02), { role: 'moving', at: [0, 0.2, 0] });
  // Float on a short arm from a post: it lifts with the water
  k.add('float-switch', rod([0.42, 0.06, -0.35], [0.42, 0.47, -0.35], 0.014, 'steel', 6));
  const arm = k.add('float-switch', join(rod([0, 0, 0], [0, 0, 0.36], 0.009, 'steel', 6), put(ball(0.07, 'safety'), 0, 0, 0.4)), { role: 'moving', at: [0.42, 0.3, -0.35] });
  // Water falls from both pipes; the pool stays below them
  const N = isHigh() ? 14 : 8;
  const falling = k.add('inlet-pipes', drop(mix(water, 'white', 0.35)), { role: 'moving', count: 2 * N }) as THREE.InstancedMesh;
  falling.visible = false;
  let [level, emptying, gone] = [0.15, false, 0];
  return k.finish({
    labelAnchor: [0, 1, 0],
    update: (f) => {
      const { fraction } = f.sim.flows.condensate;
      // The float starts the pump at the top mark and stops it at the bottom one
      if (level > 0.2) emptying = true; else if (level < 0.1) emptying = false;
      level += f.dt * (emptying ? -0.03 : 0.012 * Math.min(1, fraction));
      pool.position.y = level;
      arm.rotation.x = Math.asin((0.3 - level) / 0.42);
      falling.visible = fraction > 0.004;
      gone = (gone + f.dt * 0.7) % 1;
      for (let i = 0; i < 2 * N; i++) { const u = (i / (2 * N) + gone) % 1; const s = i % 2 ? 1 : -1; place(falling, i, 0.11 + s * (0.12 - 0.05 * u), 0.25 - (0.25 - level) * u * u, 0.02 * (chance(i, 1) - 0.5), 0.014 * Math.min(1, u * 8), 0.026 * Math.min(1, u * 8)); }
      falling.instanceMatrix.needsUpdate = true;
    },
  });
};

/** Two carbon beds, one after the other, on one frame. Used-up carbon turns pale from the top of the first bed to the bottom of the second. */
export const carbonFilter: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, y0, h, low, high, neck] = [0.62, 0.6, 2.35, 1.15, 2.3, 2.42]; // the bed lies between low and high
  const xs = [-0.78, 0.78] as const;
  const up: Vec3 = [0, 2.5, 0];
  const cut = mix('vessel', 'white', 0.45);
  const both = (half: Array<[number, number]>, paint: Paint) => join(sheet(half, paint), sheet(half.map(([x, y]): [number, number] => [-x, y]).reverse(), paint));
  const slab = (w: number, a: number, b: number, paint: Paint) => sheet([[-w, a], [w, a], [w, b], [-w, b]], paint);
  k.add('shell', plinth(3.5, 0.1, 1.7));
  for (const x of xs) {
    k.add('shell', put(join(skirt(r * 0.95, 0.75, 'machineDark'), revolve(dishedPiece(r, h, y0 - 0.1, 0, neck - 0.1), 'vessel', { crease: 0.9 }), girth(r, 1, 0.03, 0.06, 'vesselBand'), girth(r, neck - 0.145)), x, 0.1), { shell: true });
    k.add('shell', put(join(revolve(dishedPiece(r, h, y0, neck), 'vessel', { crease: 0.9 }), girth(r, neck + 0.005), put(boltCircle(r + 0.035, neck + 0.035, 16, 0.013), 0, 0)), x), { shell: true, explode: up });
    k.add('fill-hatch', manhole(0.15, [x + (x > 0 ? 0.3 : -0.3), 2.8, -0.16], [x > 0 ? 0.35 : -0.35, 1, -0.2]), { explode: [0, 3.1, 0] });
    k.add('emptying-hatch', manhole(0.16, [x + Math.sign(x) * (r - 0.05) * Math.cos(0.5), low + 0.16, -(r - 0.05) * Math.sin(0.5)], [Math.sign(x) * Math.cos(0.5), 0, -Math.sin(0.5)]), { explode: [Math.sign(x) * 0.4, 0, -0.2] });
    k.add('support-grid', join(put(wallRing(r - 0.03, 0.05, 0.05, 'steel'), x, low - 0.055), ...Array.from({ length: 8 }, (_, i) => { const q = -(i * (r - 0.08)) / 8; const w = Math.sqrt((r - 0.06) ** 2 - q * q); return bar([x - w, low - 0.03, q], [x + w, low - 0.03, q], 0.022, 0.045, 'steel'); })), { role: 'inside', shell: true, explode: [0, 1.2, 0] });
    k.add('gas-distributor', put(join(cyl(0.44, 0.025, 'stainless'), ...[-0.3, 0, 0.3].map((q) => rod([q, 0, 0], [q, 0.2, 0], 0.012, 'steel', 6))), x, 2.5), { role: 'inside', shell: true, explode: [0, 2.05, 0] });
  }
  k.add('shell', put(sign(ctx.item.tag ?? '', 0.17, 'machineDark'), -0.78, 1.75, r + 0.01), { shell: true });
  k.section('shell', put(join(both(vesselWall(r, h, 0.03, y0, 0, neck), cut), both([[r * 0.88, 0.13], [r * 0.95, 0.13], [r * 0.95, 0.75], [r * 0.88, 0.75]], 'machineDark')), 0.78));
  k.section('shell', put(both(vesselWall(r, h, 0.03, y0, neck), cut), 0.78), { explode: up });
  for (const e of k.edges('shell')) k.label('shell', [0.78 + r - 0.01, 1.9, 0], e);
  for (const m of k.section('support-grid', put(join(slab(r - 0.04, low - 0.055, low - 0.03, 'steelDark'), ...Array.from({ length: 13 }, (_, i) => put(box(0.03, 0.03, 0.02, 'steel'), (i - 6) * 0.09, low - 0.03))), 0.78), { explode: [0, 1.2, 0] })) k.label('support-grid', [1.1, low - 0.03, 0], m);
  // Holes show as dark dots along the edge of the plate
  for (const m of k.section('gas-distributor', put(join(slab(0.44, 2.5, 2.53, 'stainless'), ...Array.from({ length: 9 }, (_, i) => put(box(0.035, 0.03, 0.012, 'steelDark'), (i - 4) * 0.095, 2.5))), 0.78), { explode: [0, 2.05, 0] })) k.label('gas-distributor', [0.95, 2.515, 0], m);
  for (const x of xs) { k.label('emptying-hatch', [x + Math.sign(x) * 0.62, low + 0.2, -0.28]); k.label('fill-hatch', [x + Math.sign(x) * 0.36, 2.96, -0.16], k.part('fill-hatch').children[x > 0 ? 1 : 0]); }

  const pipe = CLEAN;
  k.lead('inlet-nozzle', 'in', [[-0.78, 3.2, 0], [-0.78, 2.9, 0]], pipe);
  k.label('inlet-nozzle', [-1.2, 3.28, 0.02]);
  k.explode('inlet-nozzle', up);
  // From the bottom of the first bed up to the top of the second, with a small tap for a sample half way
  k.add('crossover', join(tube(roundCorners([[-0.78, 0.68, 0], [-0.78, 0.36, 0], [0, 0.36, 0], [0, 3.2, 0], [0.78, 3.2, 0], [0.78, 2.9, 0]], 0.2, 5), 0.08, pipe), rod([0, 1.4, 0.06], [0, 1.4, 0.2], 0.018, 'steel', 6), put(box(0.09, 0.02, 0.025, 'safety'), 0, 1.42, 0.17)), { explode: [0, 0, -1.2] });
  k.lead('outlet-nozzle', 'out', [[0.78, 0.5, 0], [0.78, 0.68, 0]], pipe);
  k.label('outlet-nozzle', [1.35, 0.58, 0.03]);

  // Each bed is drawn full of used carbon, with the fresh part a hair in front of it, so only heights change
  const used = mix('beads', 'carbon', 0.15);
  const depth = high - low;
  const w = r - 0.035;
  const GRAINS = isHigh() ? 260 : 100;
  const [dark, pale] = [colourOf(mix('carbon', 'white', 0.18)), colourOf(mix('beads', 'white', 0.25))];
  const beds = xs.map((x, i) => {
    // The first cut face is the east one
    const o = { role: 'inside', material: MAT.shell, to: k.edges('bed')[1 - i]!, explode: [0, 1.4, 0] } as const;
    const z = i ? 1 : -1;
    const face = (out: number, geo: Geo) => k.add('bed', put(geo, 0.78), { ...o, at: [0, low, z * out] });
    const lump = (paint: Paint, q: number) => k.add('bed', put(cyl(q, 1, paint), x), { role: 'inside', shell: true, at: [0, low, 0], explode: [0, 1.4, 0] });
    const old = [face(0.01, slab(w, 0, 1, used)), lump(used, w)];
    const good = [face(0.014, join(slab(w, 0, 0.88, 'carbon'), shade(slab(w, 0.88, 1, 'carbon'), 'carbon', used, (_x, y) => (y - 0.88) / 0.12))), lump('carbon', w + 0.002)];
    const grains = k.add('bed', ball(1, 'white', 6), { ...o, material: MAT.solid, at: [0, low, z * 0.016], count: GRAINS }) as THREE.InstancedMesh;
    k.label('bed', [0.78 + (i ? 0.3 : -0.3), 0.55, 0], old[0]);
    return { old, good, grains };
  });

  const [clean, foul] = [tone('clean-biogas', 0.35), tone('raw-biogas', 0.1)];
  // Where along its way through each vessel the gas gets rid of its H2S
  const washed: Array<[number, number]> = [[0, 1], [0, 1]];
  const drops = { count: 60, size: 0.026, from: foul, to: clean, spread: [0.48, 0.05, 0.4] as Vec3, bend: 0.25, speed: 0.45 };
  const ways = xs.map((x): Vec3[] => [[x, 2.95, 0.1], [x, 0.7, 0.1]]);
  const gas = ways.map((way, i) => stream(k, i ? 'outlet-nozzle' : 'inlet-nozzle', way, { ...drops, change: washed[i]! }));
  const [toUsed, toFull] = [follower(1.2), follower(2)];
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.1, labelAnchor: [0, 3.8, 0],
    update: (f) => {
      if (!f.inside) return;
      const { state, readings, flows } = f.sim;
      // During a change the old carbon runs out first, then fresh carbon goes in
      const left = state.carbonChange / 3;
      const top = depth * Math.max(0.01, toFull(left > 0 ? Math.abs(2 * left - 1) : 1, f.dt));
      const share = toUsed(left > 0 && left < 0.5 ? 0 : Math.min(1, readings.carbonUsed / 100), f.dt);
      const slips = readings.h2sCarbon > d('carbonH2SAlarm');
      beds.forEach((b, i) => {
        const front = top * (1 - Math.min(1, Math.max(0, share * 2 - i)));
        for (const m of b.old) { m.scale.y = top; m.visible = top - front > 0.005; }
        for (const m of b.good) { m.scale.y = Math.max(0.001, front); m.visible = front > 0.005; }
        for (let g = 0; g < GRAINS; g++) {
          const y = chance(g, 3 + i) * depth;
          place(b.grains, g, 0.78 + (2 * chance(g, 1 + i) - 1) * (w - 0.02), y, 0, y < top - 0.01 ? 0.008 + 0.008 * chance(g, 5) : 0);
          b.grains.setColorAt(g, y > front - 0.12 * chance(g, 6) ? pale : dark);
        }
        b.grains.instanceMatrix.needsUpdate = true;
        b.grains.instanceColor!.needsUpdate = true;
        // The gas is clean once it is past the front. A used-up bed cleans nothing, and what follows a good one is clean from the start
        const at = (2.95 - low - front) / 2.25;
        const spent = front < 0.02;
        const before = i > 0 && share < 0.5;
        washed[i]![0] = before ? -1 : spent || (i > 0 && slips) ? 2 : at;
        washed[i]![1] = before ? -0.5 : spent || (i > 0 && slips) ? 3 : at + 0.12;
        gas[i]!(flows.upgradingGas.fraction, f);
      });
    },
  });
};
