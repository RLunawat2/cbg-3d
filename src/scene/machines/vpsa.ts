/** The VPSA unit: four vessels, the valve skid and its pressure meter. Everything follows sim.vessels, so valves, pressures, beads and pipes always agree. */
import * as THREE from 'three';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import type { VesselReading } from '../../sim';
import { roundCorners } from '../core/route';
import {
  MAT, box, chance, colourOf, cyl, disc, dishedCut, dishedVessel, drop, flangeRadius, follower, gauge, isHigh, join, manhole, mix, pipeRadius, pipeRun, place, plinth, polar, put, repeat, revolve, rod, sheet, sign, transmitter, valveHalf, wrap,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { ATM, beadFace, CARBON_DIOXIDE, clamp, dialAngle, medium, METHANE, pressureDial, spread, streams } from './gas';
import type { Stream } from './gas';
import { Kit } from './kit';
import type { MachineBuilder } from './types';


export const vpsaVessel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const high = isHigh();
  const index = 'abcd'.indexOf(ctx.item.id.slice(-1));
  const [r, foot, tall] = [0.46, 0.36, 3.25];
  const [y0, y1] = [0.95, 0.95 + d('vpsaBedDepth')];
  const [bottom, top] = [ctx.item.ports.bottom!.pos[1], ctx.item.ports.top!.pos[1]];
  const wall = 0.035;

  k.add('support-legs', join(cyl(0.62, 0.08, 'plinth'), ...[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2 + Math.PI / 4; return join(put(box(0.09, 0.47, 0.09, 'galvanised'), 0.43 * Math.cos(a), 0.08, 0.43 * Math.sin(a), 0, -a), put(box(0.2, 0.02, 0.2, 'steel'), 0.43 * Math.cos(a), 0.08, 0.43 * Math.sin(a), 0, -a)); })));
  // ---- steel vessel with welds, hatches, letter, and on two sides a board that shows how high the beads are full
  const board = (a: number): Geo => put(join(box(0.24, y1 - y0 + 0.08, 0.02, 'steelDark'), put(box(0.17, y1 - y0, 0.02, METHANE), 0, 0.04, 0.006)), (r + 0.035) * Math.cos(a), y0 - 0.04, (r + 0.035) * Math.sin(a), 0, Math.PI / 2 - a);
  const sides = [1.02, -Math.PI / 2] as const;
  k.add('shell', join(
    put(dishedVessel(r, tall, 'vessel'), 0, foot), ...[0.78, 3.12].map((y) => put(revolve([[r, 0], [r + 0.02, 0], [r + 0.02, 0.04], [r, 0.04]], 'vesselBand'), 0, y)),
    manhole(0.14, polar(2.35, r - 0.04, 2.55), polar(2.35, 1, 0)), manhole(0.12, polar(2.35, r - 0.04, 1.15), polar(2.35, 1, 0)), ...sides.map(board),
    ...[Math.PI / 2, -Math.PI / 2].map((a) => wrap(put(sign(ctx.item.id.slice(-1).toUpperCase(), 0.24, 'machineDark'), 0, y1 + 0.19), r + 0.01, a)),
  ), { shell: true });
  k.section('shell', dishedCut(r, tall, wall, 'steelDark'), { at: [0, foot, 0] });
  const fills = k.add('shell', join(...sides.map((a) => put(box(0.17, y1 - y0, 0.02, CARBON_DIOXIDE), (r + 0.045) * Math.cos(a), 0, (r + 0.045) * Math.sin(a), 0, Math.PI / 2 - a))), { role: 'always', shell: true, at: [0, y0, 0] });
  k.label('shell', [r - 0.02, 3.2, 0], k.edges('shell')[1]);
  k.label('shell', [0, 2.2, r]); k.label('shell', [0, 2.2, -r]);
  // Beside the bed, half way to the next vessel: lifted off it would hang in front of the compressor behind
  k.explode('shell', [-1.25, 0, 0]);

  // ---- grid, beads, screen
  k.add('support-grid', join(put(revolve([[r - wall, 0], [r - wall, 0.05], [0, 0.05]], 'steel'), 0, y0 - 0.06), ...[-0.24, 0, 0.24].map((z) => put(box(1.72 * Math.sqrt(0.18 - z * z), 0.05, 0.03, 'steelDark'), 0, y0 - 0.11, z))), { role: 'inside' });
  k.add('top-screen', join(put(revolve([[r - wall, 0], [r - wall, 0.04], [0, 0.04]], 'stainless'), 0, y1), ...[-0.2, 0, 0.2].map((x) => put(box(0.02, 0.05, 1.7 * Math.sqrt(0.18 - x * x), 'steelDark'), x, y1 + 0.04))), { role: 'inside' });
  k.label('support-grid', [r - 0.1, y0 - 0.03, 0], k.edges('support-grid')[0]);
  k.label('top-screen', [r - 0.1, y1 + 0.03, 0], k.edges('top-screen')[1]);
  k.explode('top-screen', [0, 0.16, 0], 0.4);
  k.explode('support-grid', [0, -0.12, 0], 0.4);
  const full = mix('beads', medium('off-gas'), 0.72);
  k.add('bed', put(cyl(r - wall - 0.004, y1 - y0, mix('beads', 'steelDark', 0.12)), 0, y0), { role: 'inside', shell: true });
  const loaded = k.add('bed', cyl(r - wall - 0.001, 1, mix(full, 'steelDark', 0.12)), { role: 'inside', shell: true, at: [0, y0, 0] });
  k.section('bed', sheet([[0, y0], [r - wall, y0], [r - wall, y1], [0, y1]], mix('beads', 'steelDark', 0.35)));
  k.label('bed', [r * 0.55, (y0 + y1) / 2, 0], k.edges('bed')[0]);
  k.label('bed', [0, 2, r - wall]); k.label('bed', [0, 2, -r + wall]);
  const beads = k.edges('bed').map((to, e) => beadFace(k, 'bed', 0, r - wall, y0, y1, ['beads', full], { to, z: e ? -0.014 : 0.014, back: !!e }));

  // ---- pipes: a spreader at the bottom, a collector at the top
  const nozzleIn = (key: string, port: string, y: number, dir: 1 | -1) => {
    k.lead(key, port, [[0, y, 0.02], [0, y + dir * 0.1, 0.02]]);
    k.add(key, put(join(revolve([[0.05, 0], [0.13, 0.05], [0.13, 0.065], [0, 0.065]], 'stainless')), 0, y + dir * 0.08, 0.02, dir < 0 ? Math.PI : 0));
  };
  nozzleIn('bottom-nozzle', 'bottom', bottom, 1);
  nozzleIn('top-nozzle', 'top', top, -1);
  k.label('bottom-nozzle', [0, bottom + 0.1, -0.1]); k.label('bottom-nozzle', ctx.item.ports.bottom!.pos);
  k.label('top-nozzle', [0, top - 0.1, -0.1]); k.label('top-nozzle', ctx.item.ports.top!.pos);

  // ---- gauge on the crown with a dial on both sides
  const [gy, gr] = [foot + tall + 0.24, 0.17];
  k.add('pressure-gauge', join(rod([0, foot + tall - 0.02, 0], [0, gy - gr, 0], 0.02, 'steel'), put(cyl(0.05, 0.03, 'steelDark'), 0, foot + tall - 0.01), put(pressureDial(gr), 0, gy, 0.03), put(pressureDial(gr), 0, gy, -0.03, 0, Math.PI)));
  const needles = [0, Math.PI].map((ry) => { const n = k.add('pressure-gauge', gauge(gr).needle, { role: 'moving', at: [0, gy, ry ? -0.03 : 0.03] }); n.rotation.order = 'YXZ'; n.rotation.y = ry; return n; });
  k.label('pressure-gauge', [0, gy + gr, 0]);
  k.explode('pressure-gauge', [-1.25, 0, 0]);

  // ---- gas in the two free spaces: deeper colour = higher pressure
  const haze = [0, 1].map(() => { const m = MAT.glass.clone(); m.vertexColors = false; return m; });
  const space = (h: number, up: boolean): Geo => sheet(up ? [[0, y1 + 0.05], [r - wall, y1 + 0.05], [r - wall, 3.35], [r * 0.7, 3.5], [0, 3.56]] : [[0, 0.41], [r * 0.7, 0.47], [r - wall, 0.62], [r - wall, y0 - 0.06], [0, y0 - 0.06]], 'white').scale(1, h, 1);
  haze.forEach((material, i) => k.section('gas', space(1, i === 1), { material }));
  // On the purple of full beads carbon dioxide needs a paler shade of its own colour to be seen
  const [CH4, CO2, PALE, colour] = [colourOf(METHANE), colourOf(CARBON_DIOXIDE), colourOf(mix(CARBON_DIOXIDE, 'white', 0.72)), new THREE.Color()];

  // ---- gas on the move: up between the beads, then out at the bottom, then slowly back in from the top
  const [UP, OUT, BACK] = high ? [70, 44, 22] : [34, 22, 10];
  const dots = k.edges('gas').map((to) => k.add('gas', drop('white'), { role: 'inside', to, count: UP + OUT + BACK }) as THREE.InstancedMesh);
  const [toFront, toUp, toOut, toBack] = [follower(4), follower(4), follower(4), follower(4)];
  const [low, crown, SPEED] = [bottom + 0.06, top - 0.06, 0.8];
  let gone = 0;
  let painted = -1;

  return k.finish({
    // Opens to the north, away from the valve skid
    cutFacing: -Math.PI / 2, cutAngle: 2.1, labelAnchor: [0, 4.2, 0],
    dispose: () => haze.forEach((m) => m.dispose()),
    update: (f) => {
      const { sim, dt } = f;
      const v = sim.vessels[index]!;
      const front = toFront(v.loading, dt);
      const y = y0 + front * (y1 - y0);
      fills.scale.y = Math.max(0.001, front);
      for (const n of needles) n.rotation.z = dialAngle(v.pressure);
      if (!f.inside) return;
      loaded.scale.y = Math.max(0.001, y - y0);
      const [up, out, back] = [toUp(v.valves.feed ? sim.flows.upgradingGas.fraction : 0, dt), toOut(v.valves.blowdown ? 1 : v.valves.vacuum ? 1 - 0.75 * v.stepProgress : 0, dt), toBack(v.valves.repressurise ? sim.flows.productGas.fraction : 0, dt)];
      gone += dt * SPEED;
      const slips = clamp((front - 0.96) * 25);
      const share = sim.readings.rawCO2 / 100;
      haze.forEach((m, i) => {
        m.opacity = 0.05 + 0.5 * clamp(v.pressure / (d('vpsaPressure') + ATM), 0, 1.2) ** 0.7;
        // Above the beads methane, unless carbon dioxide slips through; below them the mixture, or what comes out of the beads
        m.color.lerp(colour.copy(CH4).lerp(CO2, i ? slips * share : v.step === 'adsorption' ? share : v.step === 'repressurise' ? 0.2 : 0.95), Math.min(1, dt * 4));
      });
      if (Math.abs(front - painted) > 0.002) {
        painted = front;
        for (const paint of beads) paint((by) => (front > 0.96 ? 1 : front < 0.02 ? 0 : 0.5 + (y - by) / 0.22));
      }
      dots.forEach((m, e) => {
        const z = e ? -0.06 : 0.06;
        for (let i = 0; i < UP + OUT + BACK; i++) {
          const s = i + e * 200;
          const lane = 0.04 + (r - 0.13) * chance(s, 1);
          const rising = i < UP;
          const leaving = !rising && i < UP + OUT;
          const isCO2 = rising ? spread(i) < share : leaving ? spread(i) > (v.valves.blowdown ? 0.25 : 0.05) : false;
          // Where it starts and where it ends
          const [from, to] = rising ? [low, crown] : leaving ? [y0 + (y - y0) * chance(s, 2), low] : [crown, y0 - 0.2 + (y1 - y0) * chance(s, 2)];
          const way = Math.abs(to - from);
          const u = (chance(s, 3) + gone / way) % 1;
          const at = from + (to - from) * u;
          const mouth = Math.min(1, (at - low + 0.03) / 0.35, (crown + 0.03 - at) / 0.3);
          let w = (rising ? clamp(up * 1.2) : leaving ? out : back) * Math.min(1, u * 12, (1 - u) * 12);
          // Carbon dioxide goes no further than the border: there it sticks
          if (rising && isCO2) w *= Math.max(slips, clamp((y - at) / 0.12));
          m.setColorAt(i, !isCO2 ? CH4 : at > y0 && at < y1 ? PALE : CO2);
          if (leaving) w *= 1.35;
          place(m, i, 0.03 + (lane - 0.03) * Math.sqrt(clamp(mouth)), at, z, 0.027 * w, 0.042 * w);
        }
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor!.needsUpdate = true;
      });
    },
  });
};

// ------------------------------------------------------------------------------------------------------------ valve skid
type Which = keyof VesselReading['valves'];
/** Valve on an upright pipe: which valve, its part, size of the pipe, place beside the vessel's own pipe, and height */
const VALVES: ReadonlyArray<{ which: Which; key: string; dn: number; dx: number; y: number }> = [
  { which: 'feed', key: 'feed-valves', dn: 80, dx: 0, y: 1.65 },
  { which: 'vacuum', key: 'vacuum-valves', dn: 100, dx: 0.42, y: 1.08 },
  { which: 'blowdown', key: 'let-down-valves', dn: 50, dx: -0.42, y: 1.56 },
  { which: 'product', key: 'product-valves', dn: 50, dx: -0.25, y: 3.05 },
  { which: 'repressurise', key: 'build-up-valves', dn: 25, dx: 0.32, y: 2.5 },
];
/** Heights: vacuum pipe, bottom branch, let-down pipe, feed pipe, build-up pipe, top branch, product pipe */
const Y = { gas: 0.8, low: 1.35, down: 1.78, feed: 1.95, build: 2.25, high: 2.75, product: 3.35 } as const;

/** Body with its two flanges and the neck for the drive, in few faces, because there are twenty of them. Pipe along x, neck along y. */
/** The let-down pipe runs behind the others, because it crosses above the bottom branches */
const BACK = -0.36;
const valveBody = (dn: number): Geo => {
  const [r, h, f] = [pipeRadius(dn), valveHalf(dn), flangeRadius(dn)];
  return join(put(revolve([[r, -h], [f, -h], [f, -h + 0.03], [r * 1.05, -h + 0.03], [r * 1.5, -h * 0.3], [r * 1.5, h * 0.3], [r * 1.05, h - 0.03], [f, h - 0.03], [f, h], [r, h]], 'machine', { seg: isHigh() ? 14 : 7 }), 0, 0, 0, 0, 0, -Math.PI / 2), cyl(r * 0.8 + 0.01, r * 1.5 + 0.05, 'machine'));
};

export const vpsaValveSkid: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { ports } = ctx.item;
  const xs = ['a', 'b', 'c', 'd'].map((b) => ports[`${b}Bottom`]!.pos[0]);
  const [clean, off, good] = [medium('clean-biogas'), medium('off-gas'), medium('biomethane')];
  // Collected per part and joined at the end, or the open skid would cost a hundred draw calls
  const pieces: Record<string, Geo[]> = {};
  const piece = (key: string, g: Geo) => (pieces[key] ??= []).push(g);
  const run = (key: string, points: readonly Vec3[], dn: number, paint: Paint) => piece(key, pipeRun(roundCorners(points, pipeRadius(dn) * 2.4, 5), dn, paint));

  const posts = [-4.65, -2.5, 0, 2.5, 4.65];
  k.add('frame', join(plinth(9.7, 0.08, 1.5), repeat(box(0.1, 3.7, 0.1, 'galvanised'), posts.flatMap((x): Vec3[] => [[x, 0.08, 0.62], [x, 0.08, -0.62]])),
    ...[0.62, -0.62].flatMap((z) => [0.1, 3.7].map((y) => put(box(9.4, 0.1, 0.1, 'galvanised'), 0, y, z))), put(box(9.4, 0.1, 0.1, 'galvanised'), 0, 2.05, -0.62), ...posts.map((x) => put(box(0.1, 0.1, 1.2, 'galvanised'), x, 3.7, 0)),
    // Arms that carry the pipes
    ...posts.flatMap((x) => [Y.gas - 0.16, Y.feed - 0.09, Y.product - 0.08].map((y) => put(box(0.06, 0.05, 0.64, 'galvanised'), x, y, -0.3)))));

  // ---- shared pipes
  k.lead('feed-header', 'feed', [[4.45, Y.feed - 0.75, 0], [4.45, Y.feed - 0.3, 0]], clean);
  run('feed-header', [[4.45, Y.feed - 0.32, 0], [4.45, Y.feed, 0], [xs[3]! - 0.12, Y.feed, 0]], 80, clean);
  k.lead('vacuum-header', 'vacuum', [[-4.6, Y.gas, 0]], off);
  run('vacuum-header', [[-4.6, Y.gas, 0], [xs[0]! + 0.6, Y.gas, 0]], 200, off);
  k.lead('let-down-header', 'letDown', [[-4.6, Y.down, BACK]], off);
  run('let-down-header', [[-4.6, Y.down, BACK], [xs[0]! - 0.42, Y.down, BACK]], 80, off);
  k.lead('product-header', 'product', [[-4.45, 3.2, 0], [-4.45, 3.24, 0]], good);
  run('product-header', [[-4.45, 3.23, 0], [-4.45, Y.product, 0], [xs[0]! + 0.1, Y.product, 0]], 50, good);
  // Product gas for the build-up comes back through a thin pipe
  run('build-up-valves', [[-4.2, Y.product, 0], [-4.2, Y.build, 0], [xs[0]! + 0.5, Y.build, 0]], 25, good);

  // ---- per vessel: a branch at the bottom and one at the top, with the valves between branch and shared pipes
  const low = (x: number): Vec3[] => [[x, 0.5, -0.7], [x, 0.5, -0.4], [x, Y.low, -0.4], [x, Y.low, 0]];
  const high = (x: number): Vec3[] => [[x, 3.4, -0.7], [x, 3.4, -0.4], [x, Y.high, -0.4], [x, Y.high, 0]];
  const pipes: Stream[] = [];
  const which: Array<readonly [number, Which]> = [];
  const upright = (g: Geo, x: number, y: number): Geo => put(put(g, 0, 0, 0, 0, 0, Math.PI / 2), x, y, 0, 0, Math.PI / 2);
  xs.forEach((x, bed) => {
    const name = 'abcd'[bed]!;
    k.lead('vessel-pipes', `${name}Bottom`, [...low(x).slice(1, 3), [x, Y.low, -0.12]]);
    k.lead('vessel-pipes', `${name}Top`, [...high(x).slice(1, 3), [x, Y.high, -0.12]]);
    run('vessel-pipes', [[x, Y.low, -0.13], [x, Y.low, 0]], 100, 'steel');
    run('vessel-pipes', [[x - 0.48, Y.low, 0], [x + 0.52, Y.low, 0]], 100, 'steel');
    run('vessel-pipes', [[x, Y.high, -0.13], [x, Y.high, 0]], 80, 'steel');
    run('vessel-pipes', [[x - 0.32, Y.high, 0], [x + 0.38, Y.high, 0]], 80, 'steel');
    for (const v of VALVES) {
      const [bottom, top] = v.which === 'feed' ? [Y.low, Y.feed] : v.which === 'product' ? [Y.high, Y.product] : v.which === 'repressurise' ? [Y.build, Y.high] : [Y.gas, Y.low];
      run(v.key, v.which === 'blowdown' ? [[x + v.dx, Y.low, 0], [x + v.dx, Y.down, 0], [x + v.dx, Y.down, BACK]] : [[x + v.dx, bottom, 0], [x + v.dx, top, 0]], v.dn, v.which === 'feed' ? clean : v.which === 'product' || v.which === 'repressurise' ? good : off);
      piece(v.key, upright(valveBody(v.dn), x + v.dx, v.y));
      // Air cylinder across the front, and the dark plate of the position mark
      const neck = pipeRadius(v.dn) * 1.5 + 0.05;
      piece('actuators', join(put(cyl(0.055, 0.26, 'tankBand'), x + v.dx - 0.13, v.y, neck + 0.05, 0, 0, -Math.PI / 2), ...[-0.13, 0.11].map((o) => put(cyl(0.062, 0.02, 'steelDark'), x + v.dx + o, v.y, neck + 0.05, 0, 0, -Math.PI / 2)), rod([x + v.dx, v.y, neck], [x + v.dx, v.y, 0.3], 0.022, 'steel'),
        rod([x + v.dx + 0.09, v.y, neck + 0.04], [x + v.dx + 0.09, v.y, -0.26], 0.009, medium('air'), 5)));
      piece('position-switches', put(cyl(0.085, 0.03, 'steelDark'), x + v.dx, v.y, 0.3, Math.PI / 2));
      which.push([bed, v.which]);
      // Three stretches, so that the collars fit the width of each: branch of the vessel, pipe with the valve, shared pipe
      const vx = x + v.dx;
      const atTop = v.which === 'product' || v.which === 'repressurise';
      const [branch, branchDn] = atTop ? [[...high(x), [vx, Y.high, 0] as Vec3], 80] : [[...low(x), [vx, Y.low, 0] as Vec3], 100];
      const shared: Record<Which, readonly [Vec3[], number]> = {
        feed: [[[vx, Y.feed, 0], [4.45, Y.feed, 0], [4.45, 1.2, 0], [4.75, 1.2, 0]], 80],
        product: [[[vx, Y.product, 0], [-4.45, Y.product, 0], [-4.45, 3.2, 0], [-4.75, 3.2, 0]], 50],
        vacuum: [[[vx, Y.gas, 0], [-4.75, Y.gas, 0]], 200], blowdown: [[[vx, Y.down, BACK], [-4.75, Y.down, BACK]], 80],
        repressurise: [[[vx, Y.build, 0], [-4.2, Y.build, 0], [-4.2, Y.product, 0]], 25],
      };
      const [header, headerDn] = shared[v.which];
      const middle: Vec3[] = [branch[branch.length - 1]!, ...(v.which === 'blowdown' ? [[vx, Y.down, 0] as Vec3] : []), header[0]!];
      const inward = v.which === 'feed' || v.which === 'repressurise';
      const paint = v.which === 'feed' ? clean : atTop ? good : off;
      for (const [points, dn] of [[branch, branchDn], [middle, v.dn], [header, headerDn]] as const) pipes.push({ points: inward ? [...points].reverse() : points, dn, paint });
    }
  });
  // Air for the valves: one thin pipe behind them with a branch per vessel
  k.lead('actuators', 'air', [[4.55, 2.4, 0.4], [4.55, 2.4, -0.26], [xs[3]! - 0.3, 2.4, -0.26]], medium('air'));
  k.add('actuators', join(...xs.map((x) => join(rod([x + 0.09, 1.65, -0.26], [x + 0.09, 2.4, -0.26], 0.009, medium('air'), 5), rod([x + 0.09, 1.08, -0.26], [x + 0.51, 1.08, -0.26], 0.009, medium('air'), 5), rod([x - 0.33, 1.56, -0.26], [x + 0.09, 1.56, -0.26], 0.009, medium('air'), 5), rod([x + 0.09, 1.56, -0.26], [x + 0.09, 1.65, -0.26], 0.009, medium('air'), 5), rod([x + 0.09, 1.08, -0.26], [x + 0.09, 1.56, -0.26], 0.009, medium('air'), 5),
    rod([x - 0.16, 2.4, -0.26], [x - 0.16, 3.05, -0.26], 0.009, medium('air'), 5), rod([x + 0.41, 2.4, -0.26], [x + 0.41, 2.5, -0.26], 0.009, medium('air'), 5)))));

  for (const [key, list] of Object.entries(pieces)) k.add(key, join(...list), { shell: true });

  // ---- what moves: position marks in front, and the discs inside that open and close the pipes
  const spots = xs.flatMap((x) => VALVES.map((v) => ({ x: x + v.dx, y: v.y, r: pipeRadius(v.dn), now: follower(5) })));
  const marks = k.add('position-switches', put(box(0.034, 0.145, 0.03, 'white'), 0, -0.0725), { role: 'moving', shell: true, count: spots.length }) as THREE.InstancedMesh;
  const plates = k.add('vessel-pipes', put(cyl(1, 0.16, 'white'), 0, -0.08, 0), { role: 'inside', count: spots.length }) as THREE.InstancedMesh;
  marks.visible = false;
  const move = streams(k, 'vessel-pipes', pipes);
  let cutOpen = false;
  const [open, shut, stuck] = [colourOf('safety'), colourOf('steel'), colourOf('lampRed')];

  k.explode('actuators', [0, 0, 0.7]);
  k.explode('position-switches', [0, 0, 1.3]);
  k.explode('product-header', [0, 0.75, 0]);
  k.explode('vacuum-header', [0, -0.35, 0]);
  k.explode('let-down-header', [0, 0, -0.75]);
  k.explode('frame', [0, 0, -0.45], 0.4);
  const [a, , , dd] = xs as [number, number, number, number];
  const at = (key: string, ...points: Vec3[]) => points.forEach((p) => k.label(key, p));
  at('feed-header', [a - 1.2, Y.feed, 0], [dd + 0.6, Y.feed, 0.04]); at('product-header', [a - 1.2, Y.product, 0], [dd + 1, Y.product, 0.03]); at('vacuum-header', [a - 1.2, Y.gas, 0], [dd + 0.9, Y.gas, 0.1]); at('let-down-header', [a - 1.2, Y.down, BACK], [dd - 0.9, Y.down, BACK + 0.05]);
  const label = (key: string, i: number, z: number) => { for (const x of [a, dd]) { const v = VALVES[i]!; k.label(key, [x + v.dx, v.y, z]); } };
  VALVES.forEach((v, i) => label(v.key, i, 0.02));
  k.label('actuators', [dd + 0.1, 1.65, 0.23]); k.label('position-switches', [dd - 0.25, 3.05, 0.33]);

  return k.finish({
    // The bay of vessel D stays whole, with its air cylinders and position marks
    cutFacing: 0.95, cutAngle: 1.9, cutCentre: [-2.55, 0, 0], labelAnchor: [0, 4.3, 0],
    // An open frame: only the rows of pipes and the posts are solid to the pointer
    shapes: [{ kind: 'box', x: 0, y: 1.37, z: 0, hx: 4.7, hy: 0.7, hz: 0.35 }, { kind: 'box', x: 0, y: 2.8, z: 0, hx: 4.7, hy: 0.65, hz: 0.33 }, ...posts.map((x) => ({ kind: 'box', x, y: 1.9, z: 0.6, hx: 0.08, hy: 1.9, hz: 0.08 }) as const)],
    update: (f) => {
      const { vessels, flows, state } = f.sim;
      const speed: Record<Which, number> = { feed: flows.upgradingGas.fraction, product: flows.productGas.fraction, vacuum: flows.vacuumGas.fraction, blowdown: flows.letDownGas.fraction, repressurise: 0.4 * flows.productGas.fraction };
      marks.visible = true;
      spots.forEach((s, i) => {
        const [bed, v] = which[i]!;
        const on = vessels[bed]!.valves[v];
        const q = (Math.PI / 2) * (1 - s.now(on ? 1 : 0, f.dt));
        // Along the pipe = open, across it = shut
        place(marks, i, s.x, s.y, 0.33, 1, 1, Math.sin(q), Math.cos(q), 0);
        marks.setColorAt(i, v === 'vacuum' && state.causes.stuckVessel === bed ? stuck : on ? open : shut);
        // The disc turns with it: its flat side blocks the way when shut
        if (f.inside) { place(plates, i, s.x, s.y, 0, s.r * 0.94, s.r * 0.94, -Math.cos(q), Math.sin(q), 0); plates.setColorAt(i, colourOf('brass')); }
      });
      marks.instanceMatrix.needsUpdate = marks.instanceColor!.needsUpdate = plates.instanceMatrix.needsUpdate = true;
      move((i) => { const [bed, v] = which[Math.floor(i / 3)]!; return vessels[bed]!.valves[v] ? speed[v] : 0; }, f.dt, f.inside && cutOpen);
    },
    onCut: (t) => { cutOpen = t > 0.5; },
  });
};

/** Pressure meter on top of the skid, on a tube from the shared product pipe. */
export const vpsaPressureMeter: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('pressure-tap', join(rod([0, Y.product - ctx.item.position[1], 0], [0, 0.16, 0], 0.022, 'stainless'), put(disc(0.035, 0.1, 'brass'), -0.05, 0.06), put(box(0.09, 0.012, 0.02, 'safety'), 0.02, 0.1), put(box(0.2, 0.02, 0.2, 'steel'), 0, 0)));
  k.add('sensor-head', put(revolve([[0, 0], [0.075, 0], [0.09, 0.02], [0.09, 0.05], [0.075, 0.07], [0, 0.07]], 'brass'), 0, 0.16));
  k.add('display', put(transmitter(0.3, 'machine'), 0, 0.22));
  // Turned to the south-west, where people come from
  const [turn, dial]: [number, Vec3] = [-Math.PI / 4, [-0.15, 0.34, 0.15]];
  k.add('display', join(put(pressureDial(0.12), ...dial, 0, turn), rod([0, 0.19, 0], [dial[0], 0.21, dial[2]], 0.012, 'steel', 6)));
  const needle = k.add('display', gauge(0.12).needle, { role: 'moving', at: dial });
  needle.rotation.order = 'YXZ';
  needle.rotation.y = turn;
  k.explode('display', [0, 0.45, 0]); k.explode('sensor-head', [0, 0.2, 0]);
  k.label('pressure-tap', [0, 0.06, 0.03]); k.label('sensor-head', [0, 0.2, 0.09]); k.label('display', [0, 0.5, 0.05]);
  return k.finish({ labelAnchor: [0, 0.8, 0], update: (f) => { needle.rotation.z = dialAngle(f.sim.flows.upgradingGas.fraction > 0.004 ? f.sim.controls.vpsaPressure + ATM : ATM); } });
};
