/** Digestion section: boiler, pumps, blower, gas holder. The digesters and what is in them are in digester.ts. */
import * as THREE from 'three';
import { d } from '../../data/design';
import { getItem } from '../../data/equipment';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { roundCorners } from '../core/route';
import { MAT, aim, boltCircle, box, cabinet, casing, cyl, disc, domeProfile, fading, follower, impeller, isHigh, join, lamp, mix, motor, pipeRadius, plinth, polar, put, reliefValve, repeat, revolve, rod, saddle, shade, sheet, sign, skid, tint, tube, wallRing, wrap } from '../parts';
import type { Geo, Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { AddOptions } from './kit';
import { puffs, stream, tone } from './stream';
import type { MachineBuilder } from './types';

/**
 * Fire-tube boiler. The flame burns in the wide tube; its smoke turns in a chamber at the back, comes forward through the lower thin tubes,
 * turns again behind the front door and goes back through the upper ones to the chimney. Water fills all the room between.
 */
export const boiler: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  // Middle line of the drum; radius outside and of the water; from back to front along x
  const [y, z, R, r, back, front] = [1.62, 0.55, 1.05, 0.93, -2.3, 1.5];
  const [fy, fr, turn] = [1.16, 0.34, -1.9]; // fire tube: height, radius, where it ends
  const thin = 0.05;
  const [low, up] = [[1.68, 1.84], [2.08, 2.24]] as const;
  const mid = -0.4; // the cut turns about this point
  const lift: Vec3 = [0, 2.3, 0];
  const alongX = (g: Geo, x: number, h: number, q = z): Geo => put(g, x, h, q, 0, 0, -Math.PI / 2);
  const [hot, cool]: [Paint, Paint] = [MEDIA['hot-water-supply'].colour as Paint, MEDIA['hot-water-return'].colour as Paint];
  /** A rectangle on the cut faces, in plain x and y; each half goes to the face on its side */
  const face = (key: string, paint: Paint | ((h: number) => number), x0: number, x1: number, y0: number, y1: number, o: AddOptions = {}): THREE.Mesh[] => [[1, x0, x1], [-1, x0, x1]].flatMap(([s, a, b], i) => {
    const [p, q] = s! > 0 ? [Math.max(a!, mid) - mid, b! - mid] : [mid - Math.min(b!, mid), mid - a!];
    if (q - p < 0.005) return [];
    const g = sheet([[p, y0], [q, y0], [q, y1], [p, y1]], typeof paint === 'function' ? 'white' : paint);
    if (typeof paint === 'function') shade(g, cool, mix(hot, 'white', 0.12), (_x, h) => paint(h));
    return [k.add(key, g, { role: 'inside', material: MAT.shell, to: k.edges(key)[i]!, ...o })];
  });
  k.add('base', join(plinth(6, 0.12, 4), put(skid(4.6, 2, 0.18), -0.5, 0.12, z), put(saddle(R, y - 0.3), -1.7, 0.3, z), put(saddle(R, y - 0.3), 0.9, 0.3, z)));

  // ---- drum with its warm coat, and a smoke box at each end
  k.add('shell', join(alongX(wallRing(R, front - back, 0.02, 'cladding'), back, y), ...[-1.9, -0.6, 0.7].map((x) => alongX(wallRing(R + 0.018, 0.05, 0.018, 'claddingDark'), x, y)), put(sign(ctx.item.tag ?? '', 0.3, 'machineDark'), -0.4, y + 0.02, z + R + 0.01)), { shell: true, explode: lift });
  for (const s of [-1, 1]) face('shell', 'insulation', back, front, y + (s > 0 ? r + 0.03 : -R + 0.02), y + (s > 0 ? R - 0.02 : -r - 0.03), { explode: lift });
  const steel = [1, -1].flatMap((s) => face('shell', 'steelDark', back, front, y + (s > 0 ? r : -r - 0.03), y + (s > 0 ? r + 0.03 : -r), { explode: lift }));
  k.label('shell', [0.9, y + r + 0.07, 0], steel[0]);
  const endBox = (key: string, x0: number, x1: number, by: Vec3) => {
    k.add(key, join(alongX(revolve([[R - 0.03, 0], [R - 0.03, x1 - x0]], 'machineDark'), x0, y), alongX(cyl(R + 0.03, 0.04, 'steel'), by[0] > 0 ? x0 : x1 - 0.04, y), alongX(cyl(R - 0.03, 0.03, 'machineDark'), by[0] > 0 ? x1 - 0.03 : x0, y)), { shell: true, explode: by });
    for (const h of [y - R + 0.03, y + R - 0.06]) face(key, 'steel', x0, x1, h, h + 0.03, { explode: by });
  };
  const [backBy, frontBy]: [Vec3, Vec3] = [[-0.8, 0, 0], [0.75, 0, 0]];
  endBox('smoke-box', back - 0.42, back, backBy);
  endBox('smoke-box', front, front + 0.3, frontBy);

  // ---- water, on the cut faces only: everything that is not a tube
  const warm = fading(mix('water', 'white', 0.25), MAT.shell);
  const heat = (h: number): number => (h - (y - r)) / (2 * r);
  const wet = (x0: number, x1: number, y0: number, y1: number) => face('water-space', heat, x0, x1, y0, y1, { material: warm.material });
  const [top, bottom] = [y + r, y - r];
  wet(back, front, bottom, fy - fr);
  wet(back, turn - 0.32, fy - fr, 1.98);
  wet(turn, front, fy + fr, low[0] - thin);
  wet(turn, front, low[0] + thin, low[1] - thin);
  wet(turn, front, low[1] + thin, 1.98);
  wet(back, front, 1.98, up[0] - thin);
  wet(back, front, up[0] + thin, up[1] - thin);
  k.label('water-space', [1, 2.42, 0], wet(back, front, up[1] + thin, top)[0]);

  // ---- fire tube, turning chamber and thin tubes, sliced along their middle
  const smoky = mix('steelDark', 'steel', 0.35);
  k.add('fire-tube', join(alongX(wallRing(fr + 0.012, front - turn, 0.024, smoky), turn, fy), put(box(0.32, 1.98 - fy + fr, 1.0, smoky), turn - 0.16, fy - fr, z)), { role: 'inside', shell: true });
  for (const h of [fy - fr - 0.012, fy + fr - 0.012]) face('fire-tube', 'steelDark', turn, front, h, h + 0.024);
  for (const [x0, x1, y0, y1] of [[turn - 0.33, turn - 0.31, fy - fr, 1.98], [turn - 0.33, turn, 1.97, 1.99], [turn - 0.33, turn, fy - fr - 0.012, fy - fr + 0.012]] as const) face('fire-tube', 'steelDark', x0, x1, y0, y1);
  k.label('fire-tube', [0.55, fy + fr - 0.05, z - 0.2]); k.label('fire-tube', [-1.7, fy - 0.2, z - 0.3]);
  const rows = [...low, ...up].flatMap((h, row) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n) => [row > 1 ? back : turn, h, n * 0.15] as const).filter(([, h2, q]) => Math.hypot(h2 - y, q) < r - 0.12));
  k.add('smoke-tubes', join(...rows.map(([x, h, q]) => alongX(revolve([[thin, 0], [thin, front - x]], mix('brass', 'steelDark', 0.45), { seg: isHigh() ? 10 : 6 }), x, h, z + q))), { role: 'inside', shell: true });
  const pipes = [...low, ...up].flatMap((h, i) => [h - thin - 0.008, h + thin - 0.008].flatMap((q) => face('smoke-tubes', 'steelDark', i > 1 ? back : turn, front, q, q + 0.016)));
  k.label('smoke-tubes', [0.7, low[1], 0], pipes[0]); k.label('smoke-tubes', [0.4, up[0], 0], pipes[0]);

  // ---- burner, its fan, the flame and what watches it
  const x = front + 0.3;
  k.add('burner', join(alongX(cyl(0.4, 0.05, 'steel'), x, fy), alongX(cyl(0.24, 0.3, 'machineDark'), x + 0.05, fy), put(casing(0.4, 0.5, 0.46, 'fire', 0.06), x + 0.5, fy - 0.25, z)));
  k.explode('burner', [1.5, 0, 0]);
  k.add('burner', join(alongX(cyl(0.17, 0.42, 'steel', 0.2), x - 0.32, fy), alongX(cyl(0.05, 0.5, 'brass'), x - 0.34, fy)), { role: 'inside' });
  k.label('burner', [x + 0.5, fy + 0.26, z]); k.label('burner', [x + 0.5, fy + 0.1, z + 0.24]);
  const fanAt: Vec3 = [x + 0.5, fy, z + 0.42];
  clearHousing(k, 'air-fan', 0.27, 0.16, (g) => put(g, ...fanAt, Math.PI / 2));
  k.explode('air-fan', [1.5, 0, 0.5]);
  const wheel = k.add('air-fan', impeller(0.21, 0.1), { role: 'moving', at: fanAt });
  k.label('air-fan', [fanAt[0] + 0.1, fanAt[1] + 0.15, fanAt[2] + 0.08]);
  k.add('flame-sensor', join(aim(join(cyl(0.028, 0.3, 'brass'), put(cyl(0.05, 0.12, 'safety'), 0, 0.28)), [0.55, 1, 0], [x + 0.02, fy + 0.2, z]), tube([[x + 0.25, fy + 0.6, z], [x + 0.3, fy + 0.7, z - 0.05], [x + 0.4, fy + 0.45, z - 0.2], [x + 0.45, fy + 0.25, z - 0.2]], 0.012, 'rubber', { seg: 5 })));
  k.explode('flame-sensor', [1.5, 0.5, 0]);
  k.label('flame-sensor', [x + 0.2, fy + 0.52, z + 0.04]);
  const lamps = (['lampGreen', 'lampRed'] as const).map((p) => k.add('control-box', put(lamp(0.05, p), 2.5, 1.32, 1.86), { role: 'moving' }));
  k.add('control-box', put(cabinet(0.6, 1.2, 0.26, 'claddingDark'), 2.5, 0.3, 1.72));
  const [blaze, core] = [mix('flame', 'white', 0.05), mix('flameCore', 'white', 0.25)];
  const flame = [k.add('fire-tube', alongX(revolve([[0, 0], [0.16, -0.08], [0.25, -0.5], [0.2, -1.1], [0.08, -1.75], [0, -2.1]].map(([q, l]) => [q!, l!] as const).reverse(), blaze, { crease: 2 }), 0, 0, 0), { role: 'inside', material: MAT.glass, at: [x - 0.3, fy, z] }),
    k.add('fire-tube', alongX(revolve([[0, 0], [0.12, -0.05], [0.15, -0.4], [0.09, -0.95], [0, -1.35]].map(([q, l]) => [q!, l!] as const).reverse(), core, { crease: 2 }), 0, 0, 0), { role: 'inside', at: [x - 0.3, fy, z] })];

  k.lead('fuel-train', 'fuel', [[2.72, 2.5, 0], [2.72, 1.3, 0], [2.72, 1.3, z], [2.49, 1.3, z]], MEDIA['clean-biogas'].colour as Paint);

  // ---- chimney on the back smoke box, water safety valve, gauge
  const cx = back - 0.22;
  k.add('chimney', join(put(cyl(0.2, 3.2, 'galvanised'), cx, y + R - 0.1, z), put(cyl(0.28, 0.1, 'steelDark'), cx, y + R - 0.05, z), put(revolve([[0.36, 0], [0.36, 0.02], [0.05, 0.16], [0, 0.16]], 'steelDark'), cx, 5.95, z), ...[0, 2.1, 4.2].map((a) => rod([cx + 0.18 * Math.cos(a), 5.7, z + 0.18 * Math.sin(a)], [cx + 0.18 * Math.cos(a), 5.96, z + 0.18 * Math.sin(a)], 0.012, 'steel', 5))));
  k.explode('chimney', [-0.8, 1.3, 0]);
  k.label('chimney', [cx, 3.6, z + 0.2]);
  k.add('safety-valve', join(put(reliefValve(0.5, 'safety'), 0.35, y + R - 0.03, z - 0.1), tube([[0.5, y + R + 0.12, z - 0.1], [0.85, y + R + 0.12, z - 0.1], [0.85, y + R + 0.12, -0.62], [0.85, 0.5, -0.62]], 0.03, 'steel', { seg: 7 })));
  k.explode('safety-valve', [0, 3.1, 0]);
  k.label('safety-valve', [0.35, y + R + 0.4, z - 0.05]);

  // ---- water: out near the top, through the pump, into the upper header; back through the lower one
  for (const name of ['supply1', 'return1', 'supply2', 'return2']) { const q = ctx.item.ports[name]!.pos[0]; const s = name.startsWith('s'); k.lead('headers', name, [[q, 1.2, -1.75], [q, s ? 1.55 : 0.75, -1.75], [q, s ? 1.55 : 0.75, -1.55]], s ? hot : cool); }
  const pump = getItem('hot-water-pump');
  const [px, pz] = [pump.position[0] - ctx.item.position[0], pump.position[2] - ctx.item.position[2]];
  const [pl, ph] = pump.size;
  // The pump stands at an angle, so that both its wheel and its motor can be seen
  const tilt = (pump.rotation * Math.PI) / 180;
  const along = (l: number, y: number): Vec3 => [px + l * Math.cos(tilt), y, pz - l * Math.sin(tilt)];
  const [ex, , ez] = along(pl / 2 + 0.35, 0);
  k.add('headers', join(rod([-2.6, 1.55, -1.55], [2.6, 1.55, -1.55], 0.075, hot), rod([-2.6, 0.75, -1.55], [2.6, 0.75, -1.55], 0.075, cool),
    tube(roundCorners([[1.2, 1.95, -0.3], [1.2, 1.95, ez], [ex, 1.95, ez], [ex, ph / 2, ez], along(pl / 2, ph / 2)], 0.16, 5), 0.055, hot), tube(roundCorners([along(pl * 0.26, ph * 0.85), along(pl * 0.26, 1.55), [along(pl * 0.26, 0)[0], 1.55, -1.55]], 0.14, 5), 0.055, hot),
    rod([-0.4, 0.95, -1.55 + 0.02], [-0.4, 0.95, -0.1], 0.055, cool), rod([-0.4, 0.75, -1.55], [-0.4, 0.95, -1.55], 0.055, cool), repeat(box(0.07, 1.42, 0.07, 'galvanised'), [[-2.55, 0.12, -1.55], [0.5, 0.12, -1.55], [2.55, 0.12, -1.55]])));

  const [fresh, tired] = [mix('flame', 'white', 0.25), mix('steel', 'white', 0.35)];
  const smoke = [0, 1].map((i) => stream(k, 'smoke-tubes', [[x - 1.4, fy, z + 0.02], [turn - 0.16, fy, z + 0.02], [turn - 0.16, low[i]!, z + 0.02], [front + 0.15, low[i]!, z + 0.02], [front + 0.15, up[i]!, z + 0.02], [back - 0.22, up[i]!, z + 0.02], [back - 0.22, 2.75, z + 0.02]], { count: 64, size: 0.034, from: fresh, to: tired, change: [0.2, 0.85], spread: [0, 0.012, 0], bend: 0.1, speed: 0.5 }));
  const haze = puffs(k, 'chimney', [cx, 6.1, z], { count: 16, paint: mix('steel', 'white', 0.75), from: 0.05, out: 0.7, rise: 1.8, size: [0.09, 0.22] });
  const [toFire, toWarm] = [follower(1.6), follower(0.5)];
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.1, cutCentre: [mid, 0, z], labelAnchor: [0, 3.6, 0],
    shapes: [{ kind: 'box', x: -0.4, y: 1.5, z, hx: 2.4, hy: 1.2, hz: 1.1 }, { kind: 'cyl', x: cx, y: 2.4, z, r: 0.3, h: 3.7 }, { kind: 'box', x: 0, y: 1.1, z: -1.55, hx: 2.8, hy: 0.6, hz: 0.25 }, { kind: 'box', x: 2.4, y: 1.0, z: 1, hx: 0.5, hy: 0.8, hz: 0.9 }],
    dispose: () => { warm.material.dispose(); haze.material.dispose(); },
    update: (f) => {
      const gas = f.sim.flows.boilerGas.fraction;
      const burning = gas > 0.004;
      const fire = toFire(burning ? 0.75 + 0.25 * Math.min(1.2, gas) : 0, f.dt);
      wheel.rotation.z -= f.dt * (burning ? Math.max(0.4, gas) : 0) * SPIN.fast;
      lamps[0]!.visible = burning; lamps[1]!.visible = !burning;
      haze.update(burning ? 0.7 : 0, f);
      if (!f.inside) return;
      warm.amount.value = toWarm(f.sim.machines['hot-water-pump']!.running ? 0 : 0.8, f.dt);
      // The flame breathes slowly; it never flickers
      flame.forEach((m, i) => { m.visible = fire > 0.02; m.scale.set(Math.max(0.01, fire * (1 + 0.03 * Math.sin(f.time * 1.3 + i))), Math.max(0.01, Math.min(1, fire * 1.1)), Math.max(0.01, Math.min(1, fire * 1.1))); });
      for (const s of smoke) s(gas, f);
    },
  });
};

/** Round housing with a clear front, lying along +x: ring, back plate and pane, so the wheel inside can be seen turning. */
const clearHousing = (k: Kit, key: string, R: number, w: number, set: (g: Geo) => Geo, to?: THREE.Object3D): void => {
  const o = to ? { to } : {};
  k.add(key, set(join(put(wallRing(R, w, R * 0.09, 'machine'), 0, -w / 2), put(cyl(R, 0.02, 'machineDark'), 0, -w / 2), put(boltCircle(R * 0.95, w / 2, 8, 0.008), 0, 0), put(wallRing(R * 1.05, 0.02, R * 0.16, 'machine'), 0, w / 2 - 0.02))), o);
  k.add(key, set(put(cyl(R * 0.92, 0.01, 'white'), 0, w / 2 - 0.015)), { material: MAT.glass, ...o });
};

/** Centrifugal pump: water enters in the middle of the wheel at +x and is thrown out through the top. */
export const smallPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [l, h, w] = ctx.item.size;
  const axis = h * 0.5;
  const R = Math.min(axis - 0.1, w * 0.38);
  const x = l * 0.26;
  const deep = R * 0.62;
  const m = motor(R * 0.7, l * 0.4, axis - 0.1);
  k.add('base', join(skid(l * 0.96, w * 0.8, 0.1), put(box(R * 0.4, axis - R * 0.8 - 0.1, R * 1.2, 'machineDark'), x, 0.1)));
  k.add('motor', put(m.body, -l * 0.04, axis), { explode: [-0.5, 0, 0] });
  const housing = ctx.item.parentId === 'boiler' ? 'pump-housing' : 'casing';
  clearHousing(k, housing, R, deep, (g) => put(g, x, axis, 0, 0, 0, -Math.PI / 2));
  // Suction in the middle of the pane, discharge up from the rim
  k.add(housing, join(rod([x + deep / 2 - 0.02, axis, 0], [l * 0.5, axis, 0], 0.042, 'machine'), rod([x, axis + R * 0.9, 0], [x, axis + R + 0.05, 0], 0.045, 'machine')));
  k.add('shaft-seal', join(put(disc(0.05, 0.03, 'brass'), x - deep / 2 - 0.035, axis), put(disc(0.035, 0.02, 'safety'), x - deep / 2 - 0.055, axis)));
  const wheel = k.add('impeller', join(put(m.shaft, -(x + l * 0.04)), rod([-(x + l * 0.04), 0, 0], [0, 0, 0], 0.016, 'stainless', 8), impeller(R * 0.8, deep * 0.6).rotateY(Math.PI / 2)), { role: 'moving', at: [x, axis, 0] });
  return k.finish({ update: (f) => { wheel.rotation.x += f.dt * f.speed * SPIN.fast; } });
};

/** Small air blower with a flap in its outlet that only opens while air is pushed through. */
export const airDosingBlower: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [axis, R, z] = [0.52, 0.27, 0.16];
  k.add('base', join(plinth(1.3, 0.06, 1.1), put(skid(1.1, 0.9, 0.1), 0, 0.06), put(box(0.24, 0.16, 0.2, 'machineDark'), -0.1, 0.14, z)));
  clearHousing(k, 'blower-housing', R, 0.2, (g) => put(g, -0.1, axis, z, Math.PI / 2));
  k.add('motor', put(motor(0.14, 0.34, axis - 0.16).body, -0.1, axis, z - 0.14, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.6] });
  const wheel = k.add('impeller', impeller(R * 0.8, 0.12), { role: 'moving', at: [-0.1, axis, z] });
  k.add('blower-housing', rod([-0.1, 0.7, z], [0.18, 0.7, z], 0.04, 'machine'));
  k.lead('outlet', 'out', [[0.5, 0.7, 0], [0.5, 0.7, z], [0.38, 0.7, z]], MEDIA.air.colour as Paint);
  // Clear piece of pipe with the flap inside
  k.add('non-return-flap', join(...[0.18, 0.36].map((x) => put(disc(0.075, 0.02, 'steelDark'), x, 0.7, z)), rod([0.23, 0.745, z - 0.05], [0.23, 0.745, z + 0.05], 0.008, 'steelDark', 6)));
  k.add('non-return-flap', rod([0.2, 0.7, z], [0.36, 0.7, z], 0.056, 'white'), { material: MAT.glass });
  const flap = k.add('non-return-flap', put(disc(0.044, 0.01, 'safety'), 0, -0.046), { role: 'moving', at: [0.23, 0.745, z] });
  // Filter beside the wheel: air goes in at its middle
  k.add('air-filter', join(rod([-0.1, axis, z + 0.1], [-0.1, axis, z + 0.24], 0.04, 'steel'), put(cyl(0.11, 0.2, 'claddingDark'), -0.1, axis, z + 0.24, Math.PI / 2), ...[0.27, 0.32, 0.37, 0.42].map((q) => put(cyl(0.12, 0.012, 'steelDark'), -0.1, axis, z + q, Math.PI / 2))));
  const open = follower(3);
  return k.finish({ update: (f) => { wheel.rotation.z -= f.dt * f.speed * SPIN.fast; flap.rotation.z = 1.25 * open(f.speed > 0.01 ? 1 : 0, f.dt); } });
};

/** Height of a dome on a base of radius b that holds the share `level` of what a dome of height `most` holds. */
export function domeHeight(level: number, b: number, most: number): number {
  const v = (h: number): number => h * (3 * b * b + h * h);
  let [lo, hi] = [0, most];
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (v(m) < level * v(most)) lo = m; else hi = m; }
  return hi;
}

/** The ball of the gas holder: radius, height of its middle, where the sheets are clamped (height rim, radius b), and the most the inner sheet can rise. */
function holderShape() {
  const R = getItem('gas-holder').size[0] / 2;
  const cy = getItem('lt-holder').position[1] - R; // the level meter stands on top of the ball
  const rim = 0.98;
  const at = (r: number, h: number): number => Math.sqrt(r * r - (h - cy) ** 2);
  return { R, cy, rim, at, b: at(R, rim) - 0.12, top: cy + R - 0.35 - rim };
}
/** Height of the inner sheet above its clamp for a holder that is `level` (0..1) full. */
export const bagHeight = (level: number): number => { const { b, top } = holderShape(); return domeHeight(Math.min(1.02, Math.max(0, level)), b, top) + 0.12; };

/** Balloon in a balloon. The outer skin is kept round by a small fan; the inner sheet rises and sinks with the gas below it. */
export const gasHolder: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { ports } = ctx.item;
  const { R, cy, rim, at, b } = holderShape();
  const [facing, angle] = [1.15, 1.9];
  const high = isHigh();
  const [seg, steps] = high ? [72, 30] : [36, 15];
  const skin = mix('membraneInner', 'white', 0.55);
  const inner = mix('membrane', 'white', 0.12);
  /** Outline of the outer skin at radius r between two steps of its height */
  const arc = (r: number, from = 0, to = steps): Array<[number, number]> => { const a0 = Math.acos((rim - cy) / r); return Array.from({ length: to - from + 1 }, (_, i) => { const a = a0 * (1 - (from + i) / steps); return [r * Math.sin(a), cy + r * Math.cos(a)]; }); };

  // ---- base: concrete ring, floor sheet, and the steel ring that clamps all three sheets
  k.add('base-ring', join(wallRing(R, 0.95, 1.1, 'concrete'), cyl(R + 0.35, 0.1, 'plinth'), wrap(put(sign(ctx.item.tag ?? '', 0.55, 'machineDark'), 0, 0.2), R + 0.01, 0.95)), { shell: true });
  k.add('base-ring', join(put(revolve([[b - 0.16, 0], [b + 0.2, 0], [b + 0.2, 0.07], [b - 0.16, 0.07], [b - 0.16, 0]], 'steelDark', { seg }), 0, 0.95), put(boltCircle(b + 0.13, 1.02, 48, 0.035), 0, 0)), { shell: true });
  k.section('base-ring', join(sheet([[R - 1.1, 0], [R, 0], [R, 0.95], [R - 1.1, 0.95]], mix('concrete', 'white', 0.25)), sheet([[b - 0.16, 0.95], [b + 0.2, 0.95], [b + 0.2, 1.04], [b - 0.16, 1.04]], 'steel')));
  for (const e of k.edges('base-ring')) k.label('base-ring', [b, 1.02, 0], e);
  k.add('floor-membrane', put(cyl(R - 1.1, 0.5, 'sand'), 0, 0.05), { role: 'inside' });
  k.add('floor-membrane', join(put(cyl(R - 1.1, 0.05, 'carbon'), 0, 0.55), ...Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * 2.1; const l = Math.sqrt((R - 1.12) ** 2 - x * x); return put(box(0.1, 0.012, 2 * l, 'steelDark'), x, 0.6); })), { role: 'inside' });
  k.label('floor-membrane', polar(facing, 5.6, 0.6));

  // ---- outer skin with weld seams and one clear panel
  const wide = high ? 3 : 2;
  const [w0, wt] = [2.25, (wide * Math.PI * 2) / seg];
  const [h0, h1] = high ? [4, 8] : [2, 4];
  const cloth = (r: number, paint: Paint) => join(revolve(arc(r), paint, { crease: 1.2, seg: seg - wide, from: w0 + wt, sweep: Math.PI * 2 - wt }), ...[[0, h0], [h1, steps]].map(([a, c]) => revolve(arc(r, a, c), paint, { crease: 1.2, seg: wide, from: w0, sweep: wt })));
  k.add('outer-membrane', cloth(R - 0.02, skin), { shell: true });
  if (high) k.add('outer-membrane', join(...Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8 + 0.1).filter((a) => a < w0 - 0.02 || a > w0 + wt + 0.02).map((a) => tube(arc(R - 0.01).map(([r, y]) => polar(a, r, y)), 0.03, mix('membraneInner', 'tankBand', 0.35), { seg: 4, open: true }))), { shell: true });
  const rind = arc(R);
  for (const m of k.section('outer-membrane', sheet([...rind, ...arc(R - 0.13).reverse()], mix('membraneInner', 'tankBand', 0.5)))) { k.label('outer-membrane', [at(R, 8.4), 8.4, 0], m); k.label('outer-membrane', [at(R, 5), 5, 0], m); }
  k.explode('outer-membrane', [0, 6.5, 0]);
  const pane = arc(R, h0, h1);
  k.add('window', revolve(pane, 'white', { crease: 1.2, seg: wide, from: w0, sweep: wt }), { shell: true, material: MAT.glass });
  const side = (a: number) => tube(pane.map(([r, y]) => polar(a, r, y)), 0.07, 'tankBand', { seg: 6 });
  k.add('window', join(side(w0), side(w0 + wt), ...[pane[0]!, pane[pane.length - 1]!].map(([r, y]) => tube(Array.from({ length: wide + 1 }, (_, i) => polar(w0 + (wt * i) / wide, r, y)), 0.07, 'tankBand', { seg: 6 }))), { shell: true });
  k.label('window', polar(w0 + wt / 2, pane[2]![0] + 0.05, pane[2]![1]));
  k.explode('window', [0, 6.5, 0]);

  // ---- inner sheet: its points are set again whenever the level changes
  const [N, T] = high ? [18, 56] : [10, 28];
  const line: Array<[number, number]> = Array.from({ length: N + 1 }, () => [0, 0]);
  const flat = Array.from({ length: N + 1 }, (_, i): [number, number] => [b * (1 - i / N) + 0.001 * (N - i), 0.01 * i]);
  const bag = k.add('inner-membrane', revolve(flat, inner, { crease: 3, seg: T }), { role: 'moving', shell: true });
  /** Loose cloth hangs in soft folds; a full bag is smooth */
  const fold = (a: number, i: number, slack: number): number => slack * 0.28 * Math.sin(7 * a) * Math.sin((Math.PI * i) / N);
  const fan = (paint: Paint, inside: number): Geo => {
    // Between the outline and the middle of the floor, or a band along the outline
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 6), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: (N + 1) * 6 }, (_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    g.setIndex(Array.from({ length: N }, (_, i) => [2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3]).flat());
    g.userData.inside = inside;
    return tint(g, paint);
  };
  const gasHaze = MAT.glass.clone();
  gasHaze.opacity = 0.5;
  gasHaze.side = THREE.DoubleSide;
  const airHaze = MAT.glass.clone();
  airHaze.opacity = 0.4;
  airHaze.side = THREE.DoubleSide;
  const [cloudy, airy] = [tone('raw-biogas', 0.35), tone('air', 0.35)];
  k.section('air-space', sheet([[0, rim], ...arc(R - 0.14)], airy), { material: airHaze });
  const under = k.section('gas-space', fan(cloudy, 0), { material: gasHaze });
  k.section('gas-space', sheet([[0, 0.6], [R - 1.1, 0.6], [R - 1.1, rim], [0, rim]], cloudy), { material: gasHaze });
  const hem = k.section('inner-membrane', fan(mix(inner, 'steelDark', 0.45), 0.16));
  under.forEach((m, i) => { m.renderOrder = 2; m.position.z += i ? -0.02 : 0.02; }); // after the air behind it
  hem.forEach((m, i) => { m.geometry = i ? m.geometry.clone() : m.geometry; m.position.z += i ? -0.04 : 0.04; });
  under[1]!.geometry = under[1]!.geometry.clone();
  const labels = [0, 1].map((i) => { const o = new THREE.Object3D(); k.edges('inner-membrane')[i]!.add(o); k.label('inner-membrane', [0, 0, 0], o); return o; });
  const airName = [0, 1].map((i) => { const o = new THREE.Object3D(); k.edges('air-space')[i]!.add(o); k.label('air-space', [0, 0, 0], o); return o; });
  for (const e of k.edges('gas-space')) k.label('gas-space', [3.4, 0.95, 0.05], e);
  k.explode('inner-membrane', [0, 3.2, 0]);
  k.explode('gas-space', [0, 1.6, 0], 0.2);
  let drawn = -1;
  const shape = (level: number): void => {
    if (Math.abs(level - drawn) < 0.0004) return;
    drawn = level;
    const h = bagHeight(level);
    const slack = 1 - Math.min(1, level) ** 0.7;
    domeProfile(b, h, rim, N).forEach((q, i) => { line[i]![0] = q[0]; line[i]![1] = q[1]; });
    const c = rim + h - (b * b + h * h) / (2 * h); // centre of the ball it is part of
    const [p, n] = [bag.geometry.getAttribute('position'), bag.geometry.getAttribute('normal')];
    let v = 0;
    for (let i = 0; i < N; i++) for (let s = 0; s <= T; s++) for (const j of [i, i + 1]) {
      const a = (s / T) * Math.PI * 2;
      const [r, y] = line[j]!;
      p.setXYZ(v, r * Math.cos(a), Math.max(0.64, y + fold(a, j, slack)), r * Math.sin(a));
      const l = Math.hypot(r, y - c);
      const lean = -slack * 0.28 * 7 * Math.cos(7 * a) * Math.sin((Math.PI * j) / N) / Math.max(1, r); // folds catch the light
      n.setXYZ(v++, (r * Math.cos(a)) / l - lean * Math.sin(a), (y - c) / l, (r * Math.sin(a)) / l + lean * Math.cos(a));
    }
    p.needsUpdate = n.needsUpdate = true;
    [...under, ...hem].forEach((m, e) => {
      const a = facing + (e % 2 ? 1 : -1) * (angle / 2);
      const q = m.geometry.getAttribute('position');
      const inside = m.geometry.userData.inside as number;
      line.forEach(([r, y0], i) => {
        const y = Math.max(0.64, y0 + fold(a, i, slack));
        const l = Math.hypot(r, y0 - c);
        q.setXYZ(2 * i, r, y, 0);
        q.setXYZ(2 * i + 1, inside ? Math.max(0, r - (inside * r) / l) : 0, inside ? y - (inside * (y0 - c)) / l : rim, 0);
      });
      q.needsUpdate = true;
      m.geometry.computeBoundingSphere();
    });
    bag.geometry.computeBoundingSphere();
    const [r, y] = line[Math.round(N * 0.55)]!;
    labels.forEach((o, i) => { o.position.set(r, Math.max(0.7, y + fold(facing + (i ? 1 : -1) * (angle / 2), Math.round(N * 0.55), slack)), i ? -0.08 : 0.08); });
    // Middle of the room that is left between the sheets, a little off the axis
    airName.forEach((o) => { o.position.set(2.4, Math.min(cy + R - 0.6, (y + cy + R) / 2 + 0.8), 0); });
  };

  // ---- gas pipes: through the ring, under the floor sheet, and up through a collar
  const mouths: Record<string, Vec3> = {};
  for (const key of ['in1', 'in2', 'out', 'return', 'flare']) {
    const { pos, dir } = ports[key]!;
    const m: Vec3 = [pos[0] - dir[0] * 2.4, 0.95, pos[2] - dir[2] * 2.4];
    mouths[key] = m;
    const q = pipeRadius(ctx.lines[key]!.dn);
    k.lead('gas-pipes', key, [[m[0], 0.6, m[2]], m]);
    k.add('gas-pipes', join(put(cyl(q + 0.22, 0.05, 'steelDark'), m[0], 0.61, m[2]), put(revolve([[q, 0], [q * 1.8, q * 1.6]], 'steel'), m[0], 0.95, m[2])), { role: 'inside', material: MAT.shell });
  }
  k.label('gas-pipes', [mouths.out![0], 1.1, mouths.out![2]]); k.label('gas-pipes', [mouths.in2![0], 1.1, mouths.in2![2]]);

  // ---- support fan with its duct into the air space, and the flap where the air leaves again
  const [fa, fr] = [2.52, R + 1.9];
  const fanBox = new THREE.Group();
  fanBox.position.set(...polar(fa, fr, 0));
  fanBox.rotation.y = Math.PI / 2 - fa;
  k.part('support-fan').add(fanBox);
  const set = (g: Geo) => put(g, 0, 0.95, 0.2, Math.PI / 2);
  k.add('support-fan', join(box(1.9, 0.1, 1.9, 'plinth'), put(skid(1.6, 1.5, 0.14), 0, 0.1), put(box(0.5, 0.42, 0.24, 'machineDark'), 0, 0.22, 0.2), put(motor(0.2, 0.46, 0.68).body, 0, 0.95, 0, 0, -Math.PI / 2)), { to: fanBox });
  clearHousing(k, 'support-fan', 0.48, 0.3, set, fanBox);
  const wheel = k.add('support-fan', impeller(0.38, 0.2), { role: 'moving', at: [0, 0.95, 0.2], to: fanBox });
  const duct = polar(fa, at(R, 2.3) - 0.1, 2.3);
  k.add('support-fan', join(tube(roundCorners([[...polar(fa, fr, 1.3)], [...polar(fa, fr, 2.3)], duct], 0.4, 6), 0.17, 'galvanised'), aim(cyl(0.36, 0.06, 'tankBand'), polar(fa, 1, 0), duct)));
  k.label('support-fan', [0.2, 1.25, 0.36], fanBox);
  const leave = polar(-0.62, at(R, 2.3), 2.3);
  k.add('support-fan', join(aim(join(cyl(0.3, 0.06, 'tankBand'), put(cyl(0.15, 0.5, 'galvanised'), 0, 0), put(cyl(0.22, 0.05, 'machineDark'), 0, 0.5)), polar(-0.62, 1, 0), leave)));

  // ---- what flows: gas under the inner sheet, air between the two
  const lowGas = (key: string, inward: boolean): Vec3[] => { const m = mouths[key]!; const way: Vec3[] = [m, [m[0] * 0.92, 1.5, m[2] * 0.92], [m[0] * 0.35, 1.7, m[2] * 0.35]]; return inward ? way : way.reverse(); };
  const gasDrop = { count: 26, size: 0.085, from: tone('raw-biogas', 0.1), spread: [0.8, 0.25, 0.8] as Vec3, bend: 0.5, speed: 0.6 };
  const goes = ([['in1', 'rawGasPrimary', true], ['in2', 'rawGasSecondary', true], ['out', 'rawGas', false], ['flare', 'flareGas', false], ['return', 'offSpecGas', true]] as const).map(([key, flow, inward]) => ({ flow, run: stream(k, 'gas-pipes', lowGas(key, inward), { ...gasDrop, ...(key === 'return' ? { from: tone('biomethane', 0.3) } : {}) }) }));
  const over = Array.from({ length: 9 }, (_, i): Vec3 => { const u = i / 8; const h = 2.3 + 4.6 * Math.sin(Math.PI * u); return polar(fa + (Math.PI * 2 - 0.62 - fa) * u, at(R - 0.2, h) - 0.1, h); });
  const wind = stream(k, 'air-space', over, { count: 44, size: 0.08, from: mix(MEDIA.air.colour as Paint, 'white', 0.55), spread: [0.1, 0.35, 0.1], bend: 1.5, speed: 0.7 });
  const [toLevel, firm] = [follower(1.2), follower(1)];
  shape(0.5);
  return k.finish({
    cutFacing: facing, cutAngle: angle, labelAnchor: [0, cy + R + 1.2, 0], dispose: () => { gasHaze.dispose(); airHaze.dispose(); },
    shapes: [{ kind: 'ball', x: 0, y: cy, z: 0, r: R, minY: 0.6 }, { kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: 0.95 }],
    update: (f) => {
      shape(toLevel(f.sim.readings.holderLevel / 100, f.dt));
      // The support air is what presses on the gas, so the pressure tells how the fan is doing
      const air = firm(Math.min(1, Math.max(0, f.sim.readings.holderPressure / d('gasHolderPressure'))), f.dt);
      wheel.rotation.z -= f.dt * air * SPIN.medium;
      wind(air, f);
      for (const g of goes) g.run(f.sim.flows[g.flow].fraction, f);
    },
  });
};
