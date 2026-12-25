/** Feed preparation: shredder, conveyor, stone trap, reject bin, cotton stalk pretreatment, water tank and mixing tank. */
import * as THREE from 'three';
import { d } from '../../data/design';
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import {
  MAT, around, auger, ball, bar, box, cabinet, casing, chance, coneRoof, cyl, deck, drop, faces, fading, flatTank, follower, frame, funnel, gearbox, handrail, heap, isHigh, join, ladder, lay, manhole, mix, motor,
  place, plinth, prism, put, repeat, revolve, rod, sheet, sightGlass, sign, tube, wallRing,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { STOPPED } from '../flow';
import { Kit, SPIN } from './kit';
import { clamp, Pieces, runLamp, some } from './pieces';
import type { MachineBuilder } from './types';

const TURN = Math.PI * 2;
/** Four plates round an opening: a box without top and bottom, standing on y = 0 */
const walls = (w: number, h: number, d2: number, paint: Paint, t = 0.05): Geo => join(...[-1, 1].flatMap((s) => [put(box(w, h, t, paint), 0, 0, s * (d2 - t) / 2), put(box(t, h, d2 - 2 * t, paint), s * (w - t) / 2)]));

export const shredder: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [AX, GAP] = [1.62, 0.37]; // height of the shafts, and how far each stands from the middle
  k.add('housing', join(plinth(4, 0.08, 3), put(frame(2.3, 1.12, 1.95, 'machineDark', 0.14), -0.1, 0.08), ...[-1, 1].map((s) => put(box(0.5, 0.16, 0.03, 'white'), 0.55, 1.5, s * 0.945)), ...[-1, 1].map((s) => put(sign(ctx.item.tag ?? '', 0.1, 'machineDark'), 0.55, 1.53, s * 0.965, 0, s > 0 ? 0 : Math.PI, 0))));
  k.add('housing', join(put(walls(2.1, 0.86, 1.86, 'machine'), -0.1, 1.2), ...[-1, 1].map((s) => put(box(2.2, 0.08, 0.1, 'machineDark'), -0.1, 1.98, s * 0.95))), { shell: true });
  // Bearings stand on the frame, so they stay when the housing is cut
  k.add('housing', join(put(box(0.1, 0.2, 1.7, 'machineDark'), 1.03, 1.2), ...[-1, 1].map((s) => join(put(casing(0.13, 0.34, 0.3, 'machineDark', 0.03), 1.04, 1.44, s * GAP), rod([1.08, AX, s * GAP], [1.14, AX, s * GAP], 0.07, 'steel')))));
  k.label('housing', [0.95, 1.9, -0.7]); k.label('housing', [-1.1, 1.9, -0.93]); k.label('housing', [0.5, 1.7, 0.95]);
  // Hopper: the south side is low, where the belt from the bunker throws the feed in
  const [y0, y1] = [2.06, 3.2];
  const c = (x: number, z: number, t: number): Vec3 => [-0.1 + x * (1 + 0.27 * t), y0 + (y1 - y0) * t, z * (0.86 + 0.36 * t)];
  k.add('hopper', join(faces([[c(1, -1, 0), c(-1, -1, 0), c(-1, -1, 1), c(1, -1, 1)], [c(1, 1, 0), c(1, -1, 0), c(1, -1, 1), c(1, 1, 1)], [c(-1, -1, 0), c(-1, 1, 0), c(-1, 1, 1), c(-1, -1, 1)], [c(-1, 1, 0), c(1, 1, 0), c(1, 1, 0.3), c(-1, 1, 0.3)],
    [c(-1, 1, 0.3), [-0.55, c(0, 1, 0.3)[1], c(0, 1, 0.3)[2]], [-0.55, y1, 1.22], c(-1, 1, 1)], [[0.55, c(0, 1, 0.3)[1], c(0, 1, 0.3)[2]], c(1, 1, 0.3), c(1, 1, 1), [0.55, y1, 1.22]]], 'machine', true),
  put(box(1.1, 0.03, 0.62, 'machine'), 0, 2.4, 1.24, 0.12), ...[-1, 1].map((s) => put(box(0.03, 0.65, 0.5, 'machine'), s * 0.55, 2.4, 1.3))), { shell: true });
  k.add('hopper', join(put(box(2.56, 0.07, 0.07, 'safety'), -0.1, y1, -1.22), ...[-1, 1].map((s) => put(box(0.07, 0.07, 2.5, 'safety'), -0.1 + s * 1.27, y1))), { shell: true });
  k.label('hopper', [-1.2, 2.9, -0.4]); k.label('hopper', [0.8, 2.9, -0.9]);

  // Hooked discs. Seen from the outlet end the front shaft turns one way and the back shaft the other, so both pull down in the middle
  const hooks = 5;
  const outline = Array.from({ length: hooks }, (_, i) => [[0, 0.33], [0.42, 0.36], [0.8, 0.455], [0.9, 0.455], [0.86, 0.33]].map(([t, r]) => { const a = ((i + t!) * TURN) / hooks; return [r! * Math.cos(a), r! * Math.sin(a)] as const; })).flat();
  const flip = [...outline].reverse().map(([x, y]) => [-x, y] as const);
  const N = 8;
  const pitch = 0.236;
  const shafts = [1, -1].map((s) => {
    const at: Vec3 = [-0.1, AX, s * GAP];
    const shaft = k.add('cutter-shafts', join(rod([-1.35, 0, 0], [1.1, 0, 0], 0.09, 'stainless'), rod([-0.98, 0, 0], [0.98, 0, 0], 0.17, 'steel')), { role: 'moving', at });
    const disc = prism(s > 0 ? outline : flip, 0.095, 'steelDark');
    const discs = k.add('cutter-discs', join(...Array.from({ length: N }, (_, i) => put(put(disc.clone(), 0, 0, 0, 0, 0, i * 0.35 * s), -0.94 + i * pitch + (s < 0 ? pitch / 2 : 0), 0, 0, 0, Math.PI / 2))), { role: 'moving', at });
    disc.dispose();
    return { s, turning: [shaft, discs] as const };
  });
  k.label('cutter-shafts', [0.84, AX + 0.17, -GAP]); k.label('cutter-shafts', [0.84, AX + 0.17, GAP]); k.label('cutter-discs', [0.7, 0.4, 0], shafts[1]!.turning[1]); k.label('cutter-discs', [0.6, 0.4, 0], shafts[0]!.turning[1]);
  k.add('side-combs', join(...[-1, 1].flatMap((s) => [put(box(2, 0.1, 0.06, 'brass'), -0.1, 1.5, s * 0.87), repeat(box(0.09, 0.07, 0.24, 'brass'), Array.from({ length: N }, (_, i): Vec3 => [-1.04 + i * pitch + (s < 0 ? 0 : pitch / 2), 1.52, s * 0.73]))])), { role: 'inside' });
  k.label('side-combs', [0.85, 1.6, -0.85]);
  k.add('gearbox', join(put(casing(0.34, 0.74, 1.4, 'machineDark', 0.05), -1.38, 1.25), ...[-1, 1].map((s) => rod([-1.57, AX, s * GAP], [-1.18, AX, s * GAP], 0.15, 'steelDark')), put(box(0.34, 0.1, 1.2, 'machineDark'), -1.38, 1.15)));
  k.add('motor', join(put(motor(0.23, 0.5, 0.28).body, -1.56, AX, GAP), put(box(0.55, 1.26, 0.4, 'galvanised'), -1.8, 0.08, GAP)));
  k.add('motor', put(cabinet(0.34, 0.62, 0.3, 'cladding'), 1.83, 0.08, 0.95));
  const lamp = runLamp(k, 'motor', 1.83, 0.86, 1.02);
  // Below the discs a belt takes the pieces out
  k.add('outlet', join(put(box(3.0, 0.03, 0.62, 'rubber'), 0.52, 0.85), put(box(3.0, 0.03, 0.56, 'rubber'), 0.52, 0.62), ...[-1, 1].flatMap((s) => [put(box(3.0, 0.24, 0.04, 'galvanised'), 0.52, 0.8, s * 0.35), put(box(2, 0.03, 0.6, 'galvanised'), -0.1, 1.08, s * 0.63, s * -0.4)]), ...[-0.95, 0.5, 1.95].map((x) => put(cyl(0.1, 0.6, 'steel'), x, 0.75, -0.3, Math.PI / 2))));
  k.add('outlet', put(box(0.8, 0.5, 0.86, 'galvanised'), 1.56, 0.98), { shell: true });
  k.label('outlet', [1.6, 1.48, 0]); k.label('outlet', [1.9, 0.95, 0.3]);
  // Discs and stalks also show from above, through the open hopper
  const [long, short] = [new Pieces(k, 'hopper', some(110), { role: 'moving' }), new Pieces(k, 'outlet', some(170))];
  k.explode('hopper', [0, 2.7, 0]); k.explode('cutter-shafts', [0, 1.45, 0], 0.15); k.explode('cutter-discs', [0, 1.45, 0], 0.15); k.explode('side-combs', [0, 0.72, 0], 0.3); k.explode('motor', [-0.9, 0, 0]); k.explode('gearbox', [-0.45, 0, 0], 0.2); k.explode('outlet', [0.9, 0, 0], 0.2);
  k.label('motor', [-1.8, AX + 0.3, GAP]);
  const falling = follower(2);
  let gone = 0;
  return k.finish({
    cutFacing: -0.5, cutAngle: 2.5, labelAnchor: [0, 3.6, 0],
    shapes: [{ kind: 'box', x: -0.1, y: 1.05, z: 0, hx: 1.15, hy: 1.05, hz: 0.98 }, { kind: 'box', x: -0.1, y: 2.65, z: 0, hx: 1.25, hy: 0.55, hz: 1.15 }, { kind: 'box', x: -1.75, y: 1, z: 0, hx: 0.4, hy: 1, hz: 0.7 }, { kind: 'box', x: 1.6, y: 0.75, z: 0, hx: 0.45, hy: 0.75, hz: 0.6 }],
    update: (f) => {
      lamp(f.speed > 0.01);
      const step = f.dt * f.speed;
      for (const { s, turning } of shafts) for (const o of turning) o.rotation.x -= s * step * SPIN.slow * 1.3;
      gone += step * 0.16;
      const air = falling(f.speed > 0.01 ? 1 : 0, f.dt); // nothing hangs in the air when the feed stops
      long.mesh.visible = short.mesh.visible = k.parts.hopper!.position.y < 0.01;
      long.recipe(f.sim.controls); short.recipe(f.sim.controls);
      for (let i = 0; i < long.n; i++) {
        const u = (chance(i, 1) + gone) % 1;
        // In from the belt, down the slope, then pulled upright into the bite between the shafts
        const fall = clamp(u / 0.6);
        const bite = clamp((u - 0.55) / 0.45);
        const turn = (chance(i, 3) - 0.5) * 2.6 * (1 - bite);
        const x = 0.8 * (chance(i, 2) - 0.5) * (1 - fall) + fall * (-0.1 + 1.75 * (chance(i, 4) - 0.5));
        const z = 1.35 * (1 - fall) ** 1.3 + (chance(i, 5) - 0.5) * (0.9 * fall * (1 - bite) + 0.12);
        const y = 2.52 - 0.32 * fall - bite * 0.72 + 0.28 * chance(i, 6) * (1 - bite);
        const up = -clamp(bite * 1.4 + 0.15 * (chance(i, 7) - 0.5), -1, 1);
        const flat = Math.sqrt(1 - up * up);
        long.set(i, x, y, z, 1.25 * air * Math.min(1, u * 12), 0.42 * (1 - 0.75 * clamp(bite * 1.6 - 0.6)), flat * Math.cos(turn), up, flat * Math.sin(turn));
      }
      long.done();
      if (!f.inside) return;
      for (let i = 0; i < short.n; i++) {
        const u = (chance(i, 11) + gone * 0.9) % 1;
        const x0 = -0.1 + 1.8 * (chance(i, 12) - 0.5);
        const down = clamp(u / 0.3);
        short.set(i, x0 + (2 - x0) * clamp((u - 0.3) / 0.7), 1.42 - 0.5 * down * down + 0.07 * chance(i, 13), (chance(i, 14) - 0.5) * (0.5 + 0.35 * Math.sin(down * 3)), down < 1 ? 1.2 * air : 1.2, 0.055, Math.cos(i), 0.3 * (1 - down), Math.sin(i));
      }
      short.done();
    },
  });
};

export const feedConveyor: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [a, b]: [Vec3, Vec3] = [[-5.5, 0.82, 0], [5.55, 5.75, 0]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tilt = Math.atan2(b[1] - a[1], b[0] - a[0]);
  // Pieces of the sloping part stand in a frame that lies along the belt: x up the slope, y away from it
  const tilted = (key: string): THREE.Group => { const g = new THREE.Group(); g.position.set(...a); g.rotation.z = tilt; k.part(key).add(g); return g; };
  const R = 0.21;
  const strand = (y: number): Geo => put(box(l, 0.025, 0.8, 'rubber'), l / 2, y - 0.0125);
  const bend = (x: number, from: number): Geo => put(revolve([[R - 0.012, -0.4], [R + 0.012, -0.4], [R + 0.012, 0.4], [R - 0.012, 0.4], [R - 0.012, -0.4]], 'rubber', { from, sweep: Math.PI, seg: isHigh() ? 14 : 7 }), x, 0, 0, Math.PI / 2);
  k.add('belt', join(strand(R), strand(-R), bend(0, Math.PI / 2), bend(l, -Math.PI / 2)), { to: tilted('belt') });
  k.label('belt', [-3.2, 1.98, 0.3]);
  const rim = tilted('side-walls');
  k.add('side-walls', join(...[-1, 1].map((s) => join(put(box(l - 0.1, 0.36, 0.03, 'machine'), l / 2, 0.16, s * 0.47), put(box(l - 0.1, 0.03, 0.1, 'machine'), l / 2, 0.52, s * 0.49)))), { shell: true, to: rim });
  // Beams that carry the rollers and drums
  k.add('frame', join(...[-1, 1].map((s) => put(box(l + 0.1, 0.2, 0.07, 'galvanised'), l / 2, -0.12, s * 0.5))), { shell: true, to: tilted('frame') });
  // The upper half is hooded against wind and rain
  k.add('side-walls', join(put(revolve([[0.55, 0], [0.57, 0], [0.57, l * 0.5], [0.55, l * 0.5], [0.55, 0]], 'cladding', { from: -Math.PI / 2, sweep: Math.PI, seg: 12 }), l * 0.96, 0.5, 0, 0, 0, Math.PI / 2), ...[0.47, 0.7, 0.955].map((t) => put(revolve([[0.55, -0.03], [0.6, -0.03], [0.6, 0.03], [0.55, 0.03]], 'claddingDark', { from: -Math.PI / 2, sweep: Math.PI, seg: 12 }), l * t, 0.5, 0, 0, 0, Math.PI / 2))), { shell: true, to: rim });
  k.label('side-walls', [-2, 2.9, 0.47]); k.label('side-walls', [1.5, 4.6, 0]); k.label('side-walls', [-3.4, 2.2, -0.45]);
  k.add('rollers', join(...Array.from({ length: 9 }, (_, i) => join(put(cyl(0.055, 0.8, 'galvanised'), 0.75 + i * 1.32, R - 0.085, -0.4, Math.PI / 2), i % 2 === 0 && put(cyl(0.05, 0.8, 'galvanised'), 0.75 + i * 1.32, -R - 0.075, -0.4, Math.PI / 2)))), { to: tilted('rollers') });
  k.label('rollers', [a[0] + 2.07 * Math.cos(tilt), a[1] + 2.07 * Math.sin(tilt) + 0.1, 0.42]);
  const drum = (key: string, at: Vec3): THREE.Mesh => k.add(key, join(put(cyl(R - 0.02, 0.84, 'steel'), 0, 0, -0.42, Math.PI / 2), rod([0, 0, -0.56], [0, 0, 0.56], 0.04, 'steelDark'), ...[0, 1, 2, 3, 4, 5].map((i) => put(box(0.04, 0.02, 0.85, 'steelDark'), (R - 0.02) * Math.cos(i * 1.047), (R - 0.02) * Math.sin(i * 1.047) - 0.01, 0))), { role: 'moving', at });
  const [tail, drive] = [drum('tail-drum', a), drum('drive-drum', b)];
  k.label('tail-drum', [a[0], a[1], 0.46]); k.label('drive-drum', [b[0], b[1], 0.46]);
  k.add('motor', join(put(casing(0.4, 0.5, 0.34, 'machineDark', 0.04), b[0], b[1] - 0.25, -0.76), put(motor(0.17, 0.45).body, b[0] - 0.02, b[1] - 0.02, -0.93, 0, -Math.PI / 2, 0)), { explode: [0, 0, -0.9] });
  k.add('scraper', join(bar([b[0] - 0.05, b[1] - R - 0.03, 0], [b[0] + 0.1, b[1] - R - 0.2, 0], 0.8, 0.03, 'warnRed'), rod([b[0] + 0.1, b[1] - R - 0.2, -0.5], [b[0] + 0.1, b[1] - R - 0.2, 0.5], 0.025, 'steelDark')));
  k.label('scraper', [b[0] + 0.03, b[1] - R - 0.12, 0.4]);
  k.add('pull-cord', join(rod([0.2, 0.66, 0.58], [l * 0.45, 0.66, 0.58], 0.014, 'warnRed', 5), ...[0.02, 0.15, 0.3, 0.45].map((t) => rod([l * t + 0.1, 0.5, 0.52], [l * t + 0.1, 0.68, 0.58], 0.012, 'steel', 5)), put(casing(0.14, 0.2, 0.12, 'safety', 0.02), l * 0.46, 0.55, 0.58)), { to: tilted('pull-cord') });
  k.label('pull-cord', [-3, 2.62, 0.58]);
  const lamp = runLamp(k, 'pull-cord', a[0] + l * 0.46 * Math.cos(tilt) - 0.66 * Math.sin(tilt), a[1] + l * 0.46 * Math.sin(tilt) + 0.95, 0.58);
  const leg = (x: number): Geo => { const y = a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]) - 0.2; return join(...[-1, 1].map((s) => bar([x, 0, s * 0.68], [x, y, s * 0.48], 0.12, 0.12, 'galvanised')), ...[0.25, 0.75].slice(y < 2 ? 1 : 0).map((t) => bar([x, y * t, 0.68 - 0.2 * t], [x, y * t, -0.68 + 0.2 * t], 0.08, 0.08, 'galvanised')), y > 2 && bar([x, y * 0.25, 0.63], [x, y * 0.75, -0.53], 0.05, 0.05, 'galvanised'), repeat(box(0.4, 0.12, 0.4, 'plinth'), [[x, 0, 0.68], [x, 0, -0.68]])); };
  k.add('frame', join(leg(-4), leg(0.4), leg(4.4)));
  // Feed box at the bottom and head box at the top meet the two belts
  k.add('side-walls', join(put(funnel(0.7, 0.7, 0.9, 0.9, 0.4, 'galvanised'), -5.5, 1.02), put(walls(0.85, 1.0, 1.06, 'machine'), 5.65, 5.3), put(box(0.85, 0.03, 1.06, 'machine'), 5.65, 6.3)), { shell: true });
  k.explode('side-walls', [0, 1.9, 0]); k.explode('belt', [0, 0.6, 0], 0.2); k.explode('cleats', [0, 0.6, 0], 0.2); k.explode('pull-cord', [0, 0.6, 1.0], 0.1); k.explode('scraper', [0, -0.6, 0], 0.3);

  // Cleats run the whole loop; between two of them lies a small heap
  const loop = 2 * l + TURN * R;
  const n = Math.round(loop / 0.62);
  const gap = loop / n;
  const cleats = k.add('cleats', box(0.035, 0.12, 0.74, 'timber'), { role: 'moving', count: n, to: tilted('cleats') }) as THREE.InstancedMesh;
  k.label('cleats', [-4.4, 1.6, 0]); k.label('cleats', [-2.4, 2.45, 0]);
  const onTop = Math.floor(l / gap) + 1;
  const ride = tilted('belt');
  const heaps = new Pieces(k, 'belt', onTop, { role: 'moving', to: ride }, heap(2, 2, 1.15, 'white', 3));
  const loose = new Pieces(k, 'belt', some(150), { role: 'moving', to: ride });
  const falling = follower(2);
  let run = 0;
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05, labelAnchor: [0, 4.6, 0],
    shapes: Array.from({ length: 6 }, (_, i) => { const x = -5 + i * 2; return { kind: 'box', x, y: a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]) + 0.1, z: 0, hx: 1, hy: 0.75, hz: 0.6 } as const; }),
    update: (f) => {
      const step = f.dt * f.speed * 0.8;
      lamp(f.speed > 0.01);
      run += step;
      const air = falling(f.speed > 0.01 ? 1 : 0, f.dt);
      tail.rotation.z -= step / R; drive.rotation.z -= step / R;
      const m = cleats.instanceMatrix.array;
      const bent = Math.PI * R;
      for (let i = 0; i < n; i++) {
        const s = (i * gap + run) % loop;
        let [x, y, q] = [s, R, 0];
        if (s > l && s <= l + bent) { q = -(s - l) / R; [x, y] = [l - R * Math.sin(q), R * Math.cos(q)]; }
        else if (s > l + bent && s <= 2 * l + bent) [x, y, q] = [2 * l + bent - s, -R, Math.PI];
        else if (s > 2 * l + bent) { q = Math.PI - (s - 2 * l - bent) / R; [x, y] = [-R * Math.sin(q), R * Math.cos(q)]; }
        const [c, z] = [Math.cos(q), Math.sin(q)];
        m.set([c, z, 0, 0, -z, c, 0, 0, 0, 0, 1, 0, x, y, 0, 1], i * 16);
      }
      cleats.instanceMatrix.needsUpdate = true;
      heaps.recipe(f.sim.controls); loose.recipe(f.sim.controls);
      const shift = run % gap;
      // Which heap is which follows the belt, so none changes colour on the way
      const turn = Math.floor(run / gap);
      for (let i = 0; i < onTop; i++) {
        const x = i * gap + shift + gap / 2 - 0.05;
        const w = 0.27 * clamp((x - 0.15) * 4) * clamp((l - x) * 4);
        place(heaps.mesh, (((i - turn) % onTop) + onTop) % onTop, x, R, 0, w, w * 0.75);
      }
      for (let i = 0; i < loose.n; i++) {
        const x = (chance(i, 1) * (l + 0.35) + run) % (l + 0.35);
        const over = clamp((x - l) / 0.35);
        const middle = 1 - 1.7 * Math.abs((((x - shift + 0.05) / gap) % 1 + 1) % 1 - 0.5);
        loose.set(i, x, R + 0.02 + 0.2 * middle * chance(i, 2) - 0.45 * over * over, 0.5 * (chance(i, 3) - 0.5), 1.3 * clamp(x * 5) * (over ? air : 1), 0.06, Math.cos(i * 2), 0.4 * Math.sin(i * 3), Math.sin(i * 2));
      }
      heaps.done(); loose.done();
    },
  });
};

export const stoneMetalTrap: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const BASE = 3.9; // foot of the housing
  k.add('housing', join(frame(2.3, BASE, 2.3, 'galvanised', 0.16), put(box(2.5, 0.08, 2.5, 'plinth'), 0, 0), put(ladder(BASE), -0.6, 0, -1.22, 0, Math.PI, 0), ...[-1, 1].map((s) => bar([-1.05, 0.2, s * 1.06], [1.05, BASE - 0.3, s * 1.06], 0.05, 0.05, 'galvanised'))));
  k.add('housing', join(put(walls(2.2, 2.6, 2.2, 'machine', 0.06), 0, BASE), put(box(2.24, 0.05, 2.24, 'machineDark'), 0, BASE + 2.58), put(box(1.4, 0.45, 0.02, 'white'), -0.1, BASE + 1.9, 1.105), put(sign(ctx.item.tag ?? '', 0.28, 'machineDark'), -0.1, BASE + 1.98, 1.12)), { shell: true });
  k.section('housing', join(sheet([[1.04, BASE], [1.1, BASE], [1.1, BASE + 2.6], [1.04, BASE + 2.6]], 'machineDark'), sheet([[0, BASE + 2.55], [1.1, BASE + 2.55], [1.1, BASE + 2.63], [0, BASE + 2.63]], 'machineDark')));
  k.label('housing', [-0.95, BASE + 2.62, -0.4]);
  // Feed comes in over a lip, falls as a thin curtain past the magnet, and lands on the paddles
  k.add('housing', join(put(walls(0.35, 0.8, 0.86, 'galvanised'), -1.12, 5.55), bar([-1.12, 5.72, 0], [-0.6, 5.55, 0], 1.7, 0.04, 'galvanised'), bar([-1.05, 5.05, 0], [-0.78, 4.75, 0], 2.0, 0.04, 'galvanised'), put(box(0.04, 0.85, 2.0, 'galvanised'), -0.78, BASE), put(box(0.05, 1.2, 2.0, 'galvanised'), 0.52, BASE)), { role: 'inside' });
  const MX = -0.02;
  k.add('magnet', join(put(cyl(0.2, 1.8, 'warnRed'), MX, 5.88, -0.9, Math.PI / 2), ...[-0.92, 0.88].map((z) => put(cyl(0.23, 0.04, 'steelDark'), MX, 5.88, z, Math.PI / 2)), rod([MX, 5.88, -1.06], [MX, 5.88, 1.02], 0.05, 'steelDark'),
    // Nails, screws and bits of wire that it holds
    ...Array.from({ length: some(34) }, (_, i) => { const q = 2.2 + 2.2 * chance(i, 1); const r = 0.225 + 0.03 * chance(i, 2); const z = 1.7 * (chance(i, 3) - 0.5); const t = 0.09 * (chance(i, 4) - 0.5); const p: Vec3 = [MX + r * Math.cos(q), 5.88 + r * Math.sin(q), z]; return rod([p[0] - Math.sin(q) * t, p[1] + Math.cos(q) * t, z - 0.05], [p[0] + Math.sin(q) * t, p[1] - Math.cos(q) * t, z + 0.05], 0.008 + 0.006 * chance(i, 5), i % 3 ? 'steelDark' : 'brass', 4); })), { role: 'inside' });
  k.label('magnet', [MX - 0.1, 6.06, 0.88]);
  const D: Vec3 = [0.04, 4.92, 0];
  const drum = k.add('paddle-drum', join(put(cyl(0.17, 1.84, 'stainless'), 0, 0, -0.92, Math.PI / 2), rod([0, 0, -1.2], [0, 0, 1.0], 0.05, 'steelDark'), ...Array.from({ length: 6 }, (_, i) => { const q = (i * TURN) / 6; return join(bar([0.15 * Math.cos(q), 0.15 * Math.sin(q), 0], [0.38 * Math.cos(q), 0.38 * Math.sin(q), 0], 1.8, 0.03, 'safety'), bar([0.38 * Math.cos(q), 0.38 * Math.sin(q), 0], [0.41 * Math.cos(q - 0.16), 0.41 * Math.sin(q - 0.16), 0], 1.8, 0.03, 'safety')); })), { role: 'inside', at: D });
  k.label('paddle-drum', [D[0] + 0.05, D[1] + 0.12, 0.93]);
  k.add('drum-motor', join(put(casing(0.36, 0.36, 0.2, 'machineDark', 0.03), D[0], D[1] - 0.18, -1.2), put(motor(0.16, 0.4).body, D[0], D[1], -1.3, 0, -Math.PI / 2, 0)), { explode: [0, 0, -0.9] });
  k.label('drum-motor', [D[0], D[1] + 0.2, -1.4]);
  const lamp = runLamp(k, 'housing', 0.8, 2.2, 1.12);
  k.add('housing', join(put(casing(0.26, 0.4, 0.14, 'cladding', 0.02), 0.8, 1.76, 1.08), rod([0.8, 2.2, 1.1], [0.8, BASE - 0.1, 1.1], 0.02, 'steelDark', 6)));
  k.add('drop-gap', join(...[-1, 1].map((s) => put(box(0.46, 0.05, 0.05, 'safety'), -0.56, 4.62, s * 0.95)), put(box(0.04, 0.05, 1.95, 'safety'), -0.77, 4.62), put(box(0.04, 0.05, 1.95, 'safety'), -0.35, 4.3)), { role: 'inside' });
  k.label('drop-gap', [-0.56, 4.64, 0.95]);
  k.add('reject-shaft', join(put(funnel(0.52, 0.52, 2.0, 2.0, 1.1, 'galvanised'), 0, BASE - 1.1), put(walls(0.52, BASE - 1.1 - 1.36, 0.52, 'galvanised'), 0, 1.36), put(revolve([[0.23, 0.2], [0.25, 0.2], [0.25, 1.25], [0.23, 1.25]], 'galvanised', { from: 0, sweep: Math.PI, seg: 10 }), 0, 1.6, 0, Math.PI / 2), put(box(0.5, 0.04, 0.5, 'galvanised'), 0, 1.34), put(motor(0.12, 0.3).body, 0, 1.6, -0.27, 0, -Math.PI / 2, 0)), { shell: true });
  k.label('reject-shaft', [0.3, BASE - 0.75, 0.1]); k.label('reject-shaft', [-0.27, 2.2, 0]);
  // The two screws reach along their open troughs, which belong to the lines, to the bin and the mixing tank
  const lift = new THREE.Group();
  lift.position.set(0, 1.6, 0); lift.rotation.y = -Math.PI / 2;
  k.part('reject-shaft').add(lift);
  const pushOut = k.add('reject-shaft', put(auger(3.3, 0.13, 13, 'steel'), -0.2), { role: 'moving', to: lift });
  const screw = k.add('outlet-screw', auger(2.9, 0.215, 8, 'steel'), { role: 'moving', at: [0.6, 5.1, 0] });
  k.add('outlet-screw', join(...[-1, 1].map((s) => bar([0.83, 5.65, s * 1.0], [0.83, 5.02, s * 0.28], 0.56, 0.03, 'galvanised')), put(revolve([[0.24, 0], [0.265, 0], [0.265, 0.6], [0.24, 0.6]], 'galvanised', { from: 0, sweep: Math.PI, seg: 12 }), 0.56, 5.1, 0, Math.PI / 2, 0, -Math.PI / 2)), { role: 'inside' });
  k.add('outlet-screw', put(walls(0.32, 0.72, 0.76, 'galvanised'), 1.1, 4.78), { shell: true });
  k.label('outlet-screw', [1.7, 5.3, 0]);
  // On the side that stays when the front is cut away
  k.add('inspection-door', join(put(box(0.05, 0.9, 0.72, 'claddingDark'), -1.13, 4.35, -0.55), put(box(0.05, 0.05, 0.16, 'steelDark'), -1.18, 4.8, -0.3), ...[4.45, 5.05].map((y) => put(cyl(0.025, 0.12, 'steelDark'), -1.14, y, -0.93))), { explode: [-0.9, 0, 0] });
  k.label('inspection-door', [-1.17, 4.9, -0.24]);
  k.explode('magnet', [0, 1.5, 0], 0.1); k.explode('outlet-screw', [1.0, 0, 0], 0.2); k.explode('reject-shaft', [0, -0.2, 0], 0.3); k.explode('drop-gap', [-0.2, -0.9, 0], 0.3); k.explode('paddle-drum', [0, 0, 1.9], 0.1);
  const stream = new Pieces(k, 'housing', some(230));
  const stones = k.add('housing', ball(1, 'white', 6), { role: 'inside', count: 9 }) as THREE.InstancedMesh;
  for (let i = 0; i < 9; i++) stones.setColorAt(i, new THREE.Color(['#9a9488', '#8b8378', '#a39a86'][i % 3]));
  const nails = k.add('housing', drop('steelDark'), { role: 'inside', count: 3 }) as THREE.InstancedMesh;
  const falling = follower(2);
  let gone = 0;
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05,
    shapes: [{ kind: 'box', x: 0, y: BASE + 1.3, z: 0, hx: 1.12, hy: 1.3, hz: 1.12 }, { kind: 'box', x: 0, y: 2.7, z: 0, hx: 0.6, hy: 1.2, hz: 0.6 }, ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ kind: 'box' as const, x: x * 1.07, y: 1.9, z: z * 1.07, hx: 0.09, hy: 1.9, hz: 0.09 })))],
    update: (f) => {
      const step = f.dt * f.speed;
      lamp(f.speed > 0.01);
      screw.rotation.x -= step * 2.2; pushOut.rotation.x -= step * 1.6;
      if (!f.inside) return;
      drum.rotation.z -= step * 1.5;
      gone += step * 0.3;
      const air = falling(f.speed > 0.01 ? 1 : 0, f.dt); // on the lip and in the screw feed stays lying, in between it falls on
      stream.mesh.visible = stones.visible = nails.visible = k.parts.magnet!.position.y < 0.01; // nothing falls through a trap in pieces
      stream.recipe(f.sim.controls);
      for (let i = 0; i < stream.n; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const side = 1.7 * (chance(i, 2) - 0.5);
        const [j, v] = [chance(i, 3) - 0.5, chance(i, 4)];
        let [x, y, z] = [0, 0, side];
        if (u < 0.2) { const t = u / 0.2; [x, y, z] = [-1.2 + 0.62 * t, 5.82 - 0.2 * t + 0.09 * v, side * (0.4 + 0.6 * t)]; }
        else if (u < 0.42) { const t = (u - 0.2) / 0.22; [x, y] = [-0.56 + 0.12 * Math.sin(t * 1.5) + 0.07 * j, 5.62 - 0.62 * t * t]; }
        else if (u < 0.72) { const q = 2.95 - 2 * ((u - 0.42) / 0.3); const r = 0.36 + 0.1 * v; [x, y] = [D[0] + r * Math.cos(q), D[1] + r * Math.sin(q)]; }
        else { const t = (u - 0.72) / 0.28; const q = clamp(t / 0.35); [x, y, z] = [D[0] + 0.24 + 0.52 * q + 0.5 * clamp((t - 0.35) / 0.65), D[1] + 0.36 + 0.12 * Math.sin(q * 3.1) - 0.24 * q + 0.08 * v, side * (1 - q) + 0.34 * j * q]; }
        stream.set(i, x, y, z, u > 0.2 && u < 0.82 ? 1.35 * air : 1.35, 0.06, Math.cos(i + u * 9), Math.sin(i + u * 9), 0.4 * Math.sin(i));
      }
      stream.done();
      for (let i = 0; i < 9; i++) {
        const u = (i / 9 + gone * 0.55) % 1;
        const z = 1.4 * (chance(i, 6) - 0.5);
        const [t, fall, q] = [clamp(u / 0.18), clamp((u - 0.18) / 0.37), clamp((u - 0.55) / 0.3)];
        const [x, y] = u < 0.18 ? [-1.2 + 0.64 * t, 5.86 - 0.2 * t] : u < 0.55 ? [-0.56, 5.66 - 1.6 * fall * fall] : [-0.56 * (1 - q), 4.06 - 2.3 * q];
        const big = (0.05 + 0.03 * chance(i, 7)) * (u > 0.95 ? (1 - u) * 20 : 1) * (u > 0.18 ? air : 1);
        place(stones, i, x, y, z * (1 - 0.85 * q), big, big * 0.8, 0.3, 0.9, 0.3);
      }
      stones.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 3; i++) {
        const u = (i / 3 + gone * 0.21) % 1;
        const [t, s] = [clamp(u / 0.3), clamp((u - 0.3) / 0.15)];
        place(nails, i, u < 0.3 ? -1.2 + 0.66 * t : -0.54 + 0.3 * s, u < 0.3 ? 5.86 - 0.2 * t : 5.66 + 0.16 * s, (i - 1) * 0.45, 0.013 * clamp((1 - u) * 12) * (u > 0.3 && u < 0.45 ? air : 1), 0.07, 0.4, 0.5, 0.7);
      }
      nails.instanceMatrix.needsUpdate = true;
    },
  });
};

export const rejectBin: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const rib = (x: number, s: number): Geo => bar([x, 0.05, s * 0.62], [x, 1.2, s * 0.72], 0.07, 0.04, 'machineDark');
  k.add('bin-body', join(funnel(1.5, 1.2, 2, 1.4, 1.25, 'safety'), box(1.5, 0.08, 1.2, 'steelDark'), ...[-1, 1].flatMap((s) => [put(box(2.06, 0.08, 0.08, 'steelDark'), 0, 1.2, s * 0.7), put(box(0.08, 0.08, 1.4, 'steelDark'), s * 1.0, 1.2), rib(0.45, s), rib(-0.45, s)]),
    // Head of the reject screw: a hood that turns the stones down into the bin
    put(walls(0.42, 0.42, 0.44, 'galvanised'), 0, 1.4, -0.5), put(box(0.44, 0.03, 0.46, 'galvanised'), 0, 1.82, -0.5), ...[-0.2, 0.2].map((x) => put(box(0.05, 0.22, 0.05, 'steelDark'), x, 1.2, -0.68))));
  const pile = (x: number, z: number): number => 0.3 * Math.exp(-(x * x + (z + 0.3) ** 2) * 2.4);
  const stones = Array.from({ length: some(60) }, (_, i) => { const [x, z] = [1.45 * (chance(i, 1) - 0.5), 0.95 * (chance(i, 2) - 0.5)]; return put(ball(0.05 + 0.07 * chance(i, 3), (['concreteDark', 'plinth', 'steelDark'] as const)[i % 3]!, 6).scale(1, 0.75, 1.2), x, 0.86 + pile(x, z), z, 0, i); });
  const metal = Array.from({ length: some(16) }, (_, i) => { const [x, z] = [1.2 * (chance(i, 5) - 0.5), 0.8 * (chance(i, 6) - 0.5)]; const a = i * 2.4; const y = 0.98 + pile(x, z); return rod([x - 0.1 * Math.cos(a), y, z - 0.1 * Math.sin(a)], [x + 0.1 * Math.cos(a), y + 0.05, z + 0.1 * Math.sin(a)], 0.011, i % 2 ? 'warnRed' : 'steel', 5); });
  k.add('rejects', join(put(heap(1.72, 1.24, 0.3, 'concreteDark', 5), 0, 0.72), ...stones, ...metal));
  k.add('lifting-lugs', repeat(join(put(cyl(0.05, 0.16, 'steelDark'), 0, 0, 0, 0, 0, Math.PI / 2), put(cyl(0.085, 0.03, 'steelDark'), -0.14, 0, 0, 0, 0, Math.PI / 2)), [[-0.92, 0.8, 0.35], [-0.92, 0.8, -0.35], [0.92, 0.8, 0.35, Math.PI], [0.92, 0.8, -0.35, Math.PI]]));
  return k.finish();
};

export const processWaterTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const wall = mix('water', 'cladding', 0.55);
  k.add('tank-wall', join(flatTank(1.95, 5.95, wall, { rings: 4, band: mix(wall, 'steelDark', 0.4) }), put(cyl(2.05, 0.1, 'plinth'), 0, 0), put(ladder(5.95), 0, 0, 2.12).rotateY(2.4), manhole(0.34, [1.36, 0.95, 1.36], [1, 0, 1]), put(sign(ctx.item.tag ?? '', 0.4, 'machineDark'), 0, 4.0, 1.96).rotateY(0.9)));
  k.add('lid', put(coneRoof(1.95, 0.4, mix(wall, 'steelDark', 0.2)), 0, 5.95), { explode: [0, 1.4, 0] });
  // Tube of the gauge: blue as far as the water stands, on a scale
  k.add('level-gauge', join(put(sightGlass(1.95, 0.6, 5.5), 0, 0), put(cyl(0.028, 4.5, 'water'), 2.03, 0.65), put(box(0.02, 4.9, 0.16, 'white'), 1.97, 0.6), ...Array.from({ length: 10 }, (_, i) => put(box(0.012, 0.025, i % 2 ? 0.05 : 0.09, 'steelDark'), 1.985, 0.95 + i * 0.5, 0.05))).rotateY(-Math.PI / 2 + 0.55));
  k.nozzles('outlet-pipe', 0.3);
  return k.finish();
};

/** Top of the mixing tank, above all inlets */
const TOP = 5.5;
export const mixingTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2;
  const RI = R - 0.25;
  k.add('wall', join(wallRing(R, TOP - 0.1, 0.25, 'concrete'), put(revolve([[R, 0], [R + 0.06, 0], [R + 0.06, 0.14], [RI, 0.14]], 'tankBand'), 0, TOP - 0.2), ...[1.3, 2.6, 3.9].map((y) => put(revolve([[R, 0], [R + 0.03, 0.02], [R + 0.03, 0.08], [R, 0.1]], 'tankBand'), 0, y)),
    put(sign(ctx.item.tag ?? '', 0.6, 'machineDark'), 0, 2.95, R + 0.01).rotateY(-0.7)), { shell: true });
  k.section('wall', join(sheet([[RI, 0.1], [R, 0.1], [R, TOP - 0.1], [RI, TOP - 0.1]], mix('concrete', 'white', 0.25)), sheet([[RI, TOP - 0.1], [R + 0.06, TOP - 0.1], [R + 0.06, TOP - 0.04], [RI, TOP - 0.04]], 'tankBand')));
  k.label('wall', [(R + RI) / 2, 2.9, 0], k.edges('wall')[1]); k.label('wall', [-R, 3, 0.5]);
  k.add('wall', join(cyl(R + 0.15, 0.1, 'plinth'), put(cyl(RI, 0.02, 'concreteDark'), 0, 0.1)));
  // Solid cover with a walkway on one half; over the other half a grating, so the slurry can be seen
  k.add('cover', put(revolve([[0, 0], [R - 0.05, 0], [R - 0.05, 0.05], [0, 0.05]], 'tank', { from: Math.PI * 0.95, sweep: Math.PI * 0.62, seg: 18 }), 0, TOP - 0.07), { shell: true });
  const grid = isHigh() ? 0.42 : 0.84;
  const bars: Geo[] = [];
  for (let c = -RI + 0.2; c < RI - 0.1; c += grid) {
    const w = Math.sqrt(RI * RI - c * c);
    bars.push(rod([c, TOP - 0.05, c < 0.2 ? 0.5 : -w], [c, TOP - 0.05, w], 0.012, 'galvanised', 4));
    if (Math.abs(c) > 0.5) bars.push(rod([c > 0 ? -w : 0.2, TOP - 0.05, c], [w, TOP - 0.05, c], 0.012, 'galvanised', 4));
  }
  k.add('cover', join(...bars), { shell: true });
  k.add('cover', join(deck(2 * R + 0.2, 1.0, TOP), handrail([[-R, TOP, -0.48], [R, TOP, -0.48]]), handrail([[-R + 1.2, TOP, 0.48], [R, TOP, 0.48]]), put(box(0.06, 0.1, 1.2, 'galvanised'), 2, TOP - 0.14, -1.05), put(box(0.5, 0.05, 0.5, 'steel'), 2, TOP - 0.05, -1.5),
    put(ladder(TOP, 'safety'), 0, 0, R + 0.12).rotateY(-1.72)));
  k.label('cover', [-1.2, TOP - 0.02, -2.4]); k.label('cover', [1.4, TOP, 0]);
  k.add('inspection-hatch', join(put(box(0.9, 0.08, 0.9, 'steelDark'), -1.6, TOP - 0.02, -1.7), put(box(0.3, 0.05, 0.05, 'safety'), -1.6, TOP + 0.08, -1.45), ...[-0.3, 0.3].map((x) => put(cyl(0.03, 0.14, 'steel'), -1.67 + x, TOP + 0.03, -2.13, 0, 0, -Math.PI / 2))));
  k.label('inspection-hatch', [-1.6, TOP + 0.1, -1.45]);

  // The open surface is always drawn; the cut faces only when the tank is open. Thick slurry turns darker
  const heavy = fading(mix('dung', 'slurryTop', 0.2), MAT.shell);
  const surface = k.add('slurry', cyl(RI - 0.02, 0.05, 'slurryTop', RI - 0.02, around(R)), { role: 'always', shell: true, at: [0, 4.4, 0], material: heavy.material });
  const slurry = k.liquid('slurry', RI - 0.01, 'slurryTop', 0.12, heavy.material);
  k.label('slurry', [RI * 0.5, 2.2, 0], k.edges('slurry')[0]); k.label('slurry', [1.6, 4.5, 1.6]);
  // Marks on the wall: normal level, and the level at which filling pauses
  const normal = d('mixingTankLiquidDepth');
  k.section('slurry', join(put(box(RI, 0.06, 0.03, 'lampGreen'), RI / 2, normal - 0.03), put(box(0.9, 0.06, 0.03, 'lampAmber'), RI - 0.45, normal * 1.09 - 0.03)));

  // Inlets end above the highest level; what comes in falls to the surface
  const chute = (): Geo => join(put(walls(0.72, 0.7, 0.78, 'galvanised'), 0, 4.76), put(box(0.76, 0.04, 0.82, 'galvanised'), 0, 5.44));
  k.add('feed-inlet', put(chute(), -R + 0.16)); k.add('feed-inlet', put(chute(), 0, 0, R - 0.16));
  k.label('feed-inlet', [-R + 0.4, 5.1, 0.3]); k.label('feed-inlet', [-R - 0.1, 5.48, 0]);
  const [zr, zw] = [-R + 0.55, -2.35];
  k.lead('recycle-inlet', 'recycle', [[0, 5.1, zr], [0, 5.0, zr]]); k.label('recycle-inlet', [0, 5.16, zr]);
  k.lead('water-inlet', 'water', [[-2, 5.1, zw], [-2, 5.0, zw]]); k.label('water-inlet', [-2, 5.13, zw]);
  k.lead('outlet', 'out', [[RI - 0.2, 0.6, 0]]); k.label('outlet', [RI - 0.2, 0.68, 0]);
  const pours = ([['recycle-inlet', 'recycle', 0, zr, 0.05, 'recycle-liquid'], ['water-inlet', 'freshWater', -2, zw, 0.026, 'process-water']] as const).map(([key, flow, x, z, r, medium]) => ({ flow, m: k.add(key, put(cyl(r * 0.8, 1, mix(MEDIA[medium].colour as Paint, 'white', 0.25), r, 8), 0, -1), { role: 'moving', at: [x, 5.02, z] }) }));
  k.explode('cover', [0, 1.8, 0]); k.explode('inspection-hatch', [0, 2.6, 0]); k.explode('feed-inlet', [0, 0.9, 0], 0.4); k.explode('recycle-inlet', [0, 0, -1.2], 0.3); k.explode('water-inlet', [0, 0, -1.2], 0.3); k.explode('outlet', [1.2, 0, 0], 0.3);

  // Feed falling in and floating until it is stirred under; without stirring a mat of grass closes over
  const float = new Pieces(k, 'slurry', some(150), { role: 'moving' });
  const PLATES = some(90);
  const mat = k.add('slurry', revolve([[1, 0], [0.86, 1], [0, 1]], 'white', { seg: 7 }), { role: 'moving', count: PLATES }) as THREE.InstancedMesh;
  for (let i = 0; i < PLATES; i++) mat.setColorAt(i, new THREE.Color(['#8d9058', '#97905c', '#7f7f4c'][i % 3]));
  // On the cut faces: loose bits go round, down at the shaft and up along the wall. Fresh feed starts whole and dissolves
  const STREAKS = some(80);
  const drift = k.section('slurry', drop('white'), { count: STREAKS, material: MAT.solid }) as THREE.InstancedMesh[];
  const tones = ['#9aa45f', '#b0a567', '#7d6c45', '#a3a070'].map((t) => new THREE.Color(t));
  for (const m of drift) for (let i = 0; i < STREAKS; i++) m.setColorAt(i, tones[i % 4]!);
  const [toStill, toThick, toStir, toLevel] = [follower(0.25), follower(1), follower(1), follower(1.5)];
  let [gone, stirred] = [0, 0];
  return k.finish({
    // One cut face runs through the outlet, the other through the cotton stalk inlet
    cutFacing: Math.PI / 4, cutAngle: Math.PI / 2, labelAnchor: [0, TOP + 1.9, 0],
    shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: TOP }], dispose: () => heavy.material.dispose(),
    update: (f) => {
      const { readings, flows, machines } = f.sim;
      const y = Math.max(0.2, toLevel(readings.mixingLevel / 20, f.dt)); // 100% = 5 m
      surface.position.y = y - 0.05;
      slurry(y, f);
      const runs = machines['mixing-agitator']!.running;
      const [still, thick, stir] = [toStill(runs ? 0 : 1, f.dt), toThick(clamp((readings.slurryTS - 12) / 2), f.dt), toStir(runs ? 1 : 0, f.dt)];
      heavy.amount.value = 0.75 * thick;
      const feed = flows.feed.fraction > STOPPED ? flows.feed.fraction : 0;
      gone += f.dt * 0.11 * feed;
      stirred += f.dt * stir * (1 - 0.45 * thick);
      for (const p of pours) { const w = flows[p.flow].fraction; p.m.visible = w > STOPPED; p.m.scale.set(0.6 + 0.4 * w, 5.02 - y, 0.6 + 0.4 * w); }
      float.recipe(f.sim.controls);
      for (let i = 0; i < float.n; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const fall = clamp(u / 0.1);
        const swim = clamp((u - 0.1) / 0.9);
        const q = Math.PI - swim * (0.7 + 2.2 * chance(i, 2)) + (chance(i, 3) - 0.5) * 0.25;
        const r = RI - 0.5 - swim * (0.4 + 1.9 * chance(i, 4));
        float.set(i, r * Math.cos(q), u < 0.1 ? 4.9 - (4.9 - y) * fall * fall : y + 0.015, r * Math.sin(q) + (1 - fall) * 0.3 * (chance(i, 5) - 0.5), (feed || u > 0.1 ? 2.2 : 0) * (1 - swim) ** 0.6, 0.1, Math.cos(i * 2.4 + swim * 3), 0, Math.sin(i * 2.4 + swim * 3));
      }
      float.done();
      for (let i = 0; i < PLATES; i++) {
        const r = Math.sqrt((i + 0.5) / PLATES) * (RI - 0.35);
        const q = i * 2.39996 + (stirred * 0.35) / (1 + r);
        const s = clamp(still * 2.2 - 1.2 * chance(i, 6)) * (0.34 + 0.2 * chance(i, 7));
        lay(mat, i, r * Math.cos(q), y, r * Math.sin(q), s, 0.09 * Math.min(1, s * 3) * (0.6 + 0.6 * chance(i, 8)), i);
      }
      mat.instanceMatrix.needsUpdate = true;
      if (!f.inside) return;
      drift.forEach((m, e) => {
        for (let i = 0; i < STREAKS; i++) {
          const s = i + e * 100;
          const size = 0.2 + 0.76 * chance(s, 5);
          const q = TURN * chance(s, 6) + (stirred * 0.32) / (0.4 + size);
          const soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.75;
          const [a, b] = [RI * 0.42 * size, (y - 0.1) * 0.44 * size];
          const [vx, vy] = [-a * Math.sin(q), b * Math.cos(q)];
          const v = Math.hypot(vx, vy) || 1;
          const fresh = clamp(Math.cos(q - 1.9) * 1.4); // big lumps near the top, where the feed comes in
          place(m, i, RI * 0.53 + a * soft(Math.cos(q)), (y + 0.1) / 2 + b * soft(Math.sin(q)), (e ? -1 : 1) * 0.05, (0.016 + 0.03 * fresh) * (1 + 0.8 * thick), 0.05 + 0.13 * chance(s, 7) * (1 + thick) + 0.05 * fresh, vx / v, vy / v);
        }
        m.instanceMatrix.needsUpdate = true;
      });
    },
  });
};

export const mixingAgitator: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const top = TOP - ctx.item.position[1];
  k.add('bridge', join(put(box(1.0, 0.08, 0.95, 'steelDark'), 0, top), ...[-1, 1].map((s) => put(box(2.6, 0.16, 0.1, 'galvanised'), 0, top - 0.17, s * 0.4))));
  k.add('gearbox', join(put(casing(0.5, 0.42, 0.5, 'machineDark', 0.04), 0, top + 0.08), put(cyl(0.32, 0.05, 'steel'), 0, top + 0.06), put(cyl(0.26, 0.05, 'steel'), 0, top + 0.5)), { explode: [0, 0.8, 0] });
  k.add('motor', put(motor(0.19, 0.72, 0.19).body, 0, top + 0.55, 0, 0, 0, -Math.PI / 2), { explode: [0, 1.6, 0] });
  const blades = (w: number, h: number) => join(put(cyl(0.12, 0.2, 'steel'), 0, -0.1), ...[0, 1, 2, 3].map((i) => put(bar([0.1, 0, 0], [w, 0, 0], h, 0.025, 'stainless').rotateX(0.6), 0, 0, 0, 0, (i * Math.PI) / 2, 0)));
  const turning = [
    k.add('shaft', rod([0, 0.3, 0], [0, top, 0], 0.05, 'stainless'), { role: 'moving' }),
    k.add('upper-blades', blades(0.75, 0.24), { role: 'moving', at: [0, 2.9, 0] }),
    k.add('lower-blades', blades(0.88, 0.28), { role: 'moving', at: [0, 0.6, 0] }),
  ];
  k.label('shaft', [0.05, 1.8, 0]); k.label('upper-blades', [0.5, 0.1, 0], turning[1]); k.label('lower-blades', [0.6, 0.1, 0], turning[2]);
  k.add('bridge', rod([0.42, top, 0.27], [0.42, top + 0.72, 0.27], 0.025, 'galvanised', 6));
  const lamp = runLamp(k, 'bridge', 0.42, top + 0.8, 0.3);
  return k.finish({ shapes: [{ kind: 'box', x: 0, y: top + 0.65, z: 0, hx: 0.4, hy: 0.65, hz: 0.4 }], update: (f) => { lamp(f.speed > 0.01); for (const o of turning) o.rotation.y += f.dt * f.speed * SPIN.medium * 0.6; } });
};

export const cottonPretreatment: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const HX = -3.7; // middle of hopper and mill; the soaking tank stands at x = 0
  const [TR, TH, LEVEL] = [1.35, 2.5, 2.15];
  k.add('soaking-tank', plinth(10, 0.12, 5));
  // Hopper and magnet over the mill
  k.add('hopper', put(funnel(0.8, 0.8, 1.9, 1.7, 0.95, 'machine'), HX, 2.4), { shell: true });
  k.add('hopper', join(put(frame(1.7, 2.35, 1.6), HX, 0.12), ...[-1, 1].flatMap((s) => [put(box(1.96, 0.07, 0.07, 'safety'), HX, 3.35, s * 0.86), put(box(0.07, 0.07, 1.75, 'safety'), HX + s * 0.96, 3.35)])));
  k.label('hopper', [HX - 0.7, 3.2, -0.5]); k.label('hopper', [HX, 3.42, -0.86]);
  k.add('magnet', join(put(cyl(0.12, 0.84, 'warnRed'), HX, 2.42, -0.42, Math.PI / 2), ...Array.from({ length: some(18) }, (_, i) => { const q = 0.4 + 2.4 * chance(i, 1); const z = 0.7 * (chance(i, 2) - 0.5); const r = 0.14; return rod([HX + r * Math.cos(q), 2.42 + r * Math.sin(q), z - 0.035], [HX + r * Math.cos(q + 0.3), 2.42 + r * Math.sin(q + 0.3), z + 0.035], 0.007, i % 3 ? 'steelDark' : 'brass', 4); })));
  k.label('magnet', [HX, 2.54, 0.3]);
  // Hammer mill: hammers swing on a fast rotor above a screen, and only small splinters fall through
  const MY = 1.55;
  k.add('hammer-mill', join(put(walls(1.2, 1.35, 0.95, 'machineDark'), HX, 0.95), put(funnel(0.4, 0.5, 1.15, 0.9, 0.45, 'machineDark'), HX, 0.52)), { shell: true });
  k.add('hammer-mill', put(revolve([[0.5, -0.42], [0.53, -0.42], [0.53, 0.42], [0.5, 0.42], [0.5, -0.42]], 'brass', { from: 0, sweep: Math.PI, seg: 18 }), HX, MY, 0, Math.PI / 2), { role: 'inside', shell: true });
  const hammers = join(...[0, 1, 2, 3].flatMap((i) => { const q = (i * Math.PI) / 2; const z = (j: number): number => -0.32 + (j + (i % 2) * 0.5) * 0.14; return [rod([0.2 * Math.cos(q), 0.2 * Math.sin(q), -0.38], [0.2 * Math.cos(q), 0.2 * Math.sin(q), 0.38], 0.022, 'brass', 6), ...[0, 1, 2, 3, 4].map((j) => bar([0.17 * Math.cos(q), 0.17 * Math.sin(q), z(j)], [0.44 * Math.cos(q), 0.44 * Math.sin(q), z(j)], 0.045, 0.09, 'steel'))]; }));
  const rotor = k.add('hammer-mill', join(rod([0, 0, -0.75], [0, 0, 0.47], 0.055, 'stainless'), ...[-0.39, 0, 0.36].map((z) => put(cyl(0.25, 0.03, 'machine'), 0, 0, z, Math.PI / 2)), hammers), { role: 'inside', at: [HX, MY, 0] });
  k.label('hammer-mill', [HX + 0.4, MY + 0.35, 0]); k.label('hammer-mill', [HX, 2.3, 0.3]);
  const MX = HX - 0.95; // beside the mill, in sight
  k.add('mill-motor', join(put(motor(0.24, 0.62, 0.3).body, MX, 0.85, -0.6, 0, Math.PI / 2, 0), put(box(0.5, 0.44, 0.66, 'galvanised'), MX, 0.12, -0.28),
    // Guard over the belt that drives the mill
    bar([MX, 0.85, -0.68], [HX, MY, -0.68], 0.12, 0.4, 'safety')));
  k.label('mill-motor', [MX, 1.1, -0.2]);
  k.add('soaking-tank', put(cabinet(0.4, 1.1, 0.3, 'cladding'), -2.35, 0.12, -1.6));
  const lamp = runLamp(k, 'soaking-tank', -2.35, 1.34, -1.5);
  // Sloping screw: a round trough, sliced by the cut, with the spiral inside
  const screw = (key: string, a: Vec3, b: Vec3, r: number, turns: number): { g: THREE.Group; spiral: THREE.Mesh; l: number } => {
    const g = new THREE.Group();
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.position.set(...a); g.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    k.part(key).add(g);
    k.add(key, tube([[0, 0, 0], [l, 0, 0]], r + 0.03, 'galvanised', { open: true }), { shell: true, to: g });
    k.add(key, put(motor(0.14, 0.4).body, -0.02, 0, 0), { to: g });
    return { g, spiral: k.add(key, auger(l - 0.05, r, turns, 'steel'), { role: 'inside', to: g }), l };
  };
  const up = screw('hammer-mill', [HX - 0.25, 0.4, 0], [-0.75, 2.95, 0], 0.13, 14);
  const lift = screw('lift-screw', [0.35, 0.42, 0], [4.65, 2.62, 0], 0.18, 14);
  k.add('lift-screw', join(put(walls(0.72, 0.75, 0.6, 'galvanised'), 4.65, 2.2), put(box(0.74, 0.04, 0.62, 'galvanised'), 4.65, 2.95)), { shell: true });
  k.add('lift-screw', join(put(frame(0.8, 2.05, 0.7), 4.2, 0.12), put(frame(0.5, 0.85, 0.7), 2.25, 0.12)));
  k.label('lift-screw', [3.1, 1.95, 0.1]);
  // Soaking tank
  const brew = mix('slurryTop', 'straw', 0.35);
  k.add('soaking-tank', put(flatTank(TR, TH, 'stainless', { band: 'steel' }), 0, 0.12), { shell: true });
  const liquid = k.liquid('soaking-tank', TR - 0.055, brew, 0.18);
  k.add('soaking-tank', cyl(TR - 0.055, 0.02, brew), { shell: true, at: [0, LEVEL - 0.03, 0] });
  k.label('soaking-tank', [-0.9, 1.1, 0]); k.label('soaking-tank', [0, TH, TR]); k.label('soaking-tank', [-TR, 2, 0]);
  k.add('stirrer', join(put(bar([-1.42, 0, 0], [1.42, 0, 0], 0.3, 0.12, 'galvanised'), 0, 2.76, -0.02), put(gearbox(0.26, 0.3, 0.3), 0, 2.84, 0, 0, 0, Math.PI / 2), put(motor(0.16, 0.45, 0.16).body, 0, 3.12, 0, 0, 0, -Math.PI / 2)));
  const stir = k.add('stirrer', join(rod([0, 0.25, 0], [0, 2.75, 0], 0.04, 'stainless'), ...[0.5, 1.3].map((y, i) => join(...[0, 1].map((j) => bar([-0.75, y, 0], [0.75, y, 0], 0.05, 0.2, 'stainless').rotateY(j * 1.571 + i * 0.785))))), { role: 'inside', at: [0, 0.12, 0] });
  k.label('stirrer', [0, 3.3, 0.16]);
  // Chemical in small doses
  const acid = mix('safety', 'white', 0.35);
  const CX = 3.1; // seen below the lift screw, between its two frames
  k.add('chemical-tank', join(put(cyl(0.52, 1.35, acid), CX, 0.24, -1.7), put(cyl(0.2, 0.1, 'steelDark'), CX, 1.59, -1.7), put(walls(1.35, 0.3, 1.35, 'concrete', 0.08), CX, 0.12, -1.7), put(box(0.3, 0.2, 0.012, 'warnRed'), CX, 0.95, -1.175), put(casing(0.24, 0.3, 0.2, 'machine', 0.02), 1.15, 0.12, -1.7), tube([[CX - 0.5, 0.45, -1.7], [1.15, 0.45, -1.7], [1.15, 2.95, -1.7], [0.45, 2.95, -0.75], [0.45, 2.72, -0.72]], 0.028, 'safety', { seg: 6 })));
  k.label('chemical-tank', [CX, 0.7, -1.17]); k.label('chemical-tank', [CX, 1.69, -1.7]);
  k.explode('hopper', [0, 1.7, 0]); k.explode('magnet', [0, 1.0, 0], 0.15); k.explode('mill-motor', [-1.1, 0, 0]); k.explode('stirrer', [0, 1.5, 0]); k.explode('lift-screw', [1.0, 0.5, 0], 0.2); k.explode('chemical-tank', [0, 0, -0.9], 0.2);

  const N = some(210);
  const stalk = k.add('hopper', drop('white'), { role: 'inside', count: N }) as THREE.InstancedMesh;
  const [dry, wet, tone] = [new THREE.Color(mix('straw', 'white', 0.1)), new THREE.Color(mix('fibre', 'dung', 0.35)), new THREE.Color()];
  const doses = k.add('chemical-tank', ball(1, acid, 8), { role: 'inside', count: 3 }) as THREE.InstancedMesh;
  const toSoft = follower(0.4);
  let [gone, dosed] = [0, 0];
  const along = ({ g, l }: { g: THREE.Group; l: number }, t: number, off: number): [number, number] => { const [c, s] = [Math.cos(g.rotation.z), Math.sin(g.rotation.z)]; return [g.position.x + c * l * t - s * off, g.position.y + s * l * t + c * off]; };
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05, labelAnchor: [0, 4.2, 0],
    shapes: [{ kind: 'box', x: HX, y: 1.7, z: 0, hx: 0.95, hy: 1.7, hz: 0.85 }, { kind: 'cyl', x: 0, y: 0, z: 0, r: TR, h: 3 }, { kind: 'box', x: CX, y: 0.85, z: -1.7, hx: 0.65, hy: 0.85, hz: 0.65 }, { kind: 'seg', a: [0.6, 0.6, 0], b: [4.65, 2.62, 0], r: 0.3 }, { kind: 'seg', a: [-3.7, 0.6, 0], b: [-0.75, 2.95, 0], r: 0.2 }],
    update: (f) => {
      const works = f.speed > 0.01;
      const { cottonPretreat } = f.sim.controls;
      const step = f.dt * f.speed;
      lamp(works);
      if (!f.inside) return;
      liquid(LEVEL, f);
      rotor.rotation.z -= step * SPIN.fast;
      if (cottonPretreat) stir.rotation.y += step * SPIN.slow;
      up.spiral.rotation.x -= step * 2.4; lift.spiral.rotation.x -= step * 1.8;
      gone += step * 0.055;
      stalk.visible = doses.visible = k.parts.hopper!.position.y < 0.01;
      const soft = toSoft(cottonPretreat ? 1 : 0, f.dt);
      for (let i = 0; i < N; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const [j, v, w] = [chance(i, 2) - 0.5, chance(i, 3), chance(i, 4) - 0.5];
        let [x, y, z, l, s, q, change] = [0, 0, 0, 0.05, works ? 1 : 0, i * 2.4, 0];
        if (u < 0.16) { const t = u / 0.16; [x, y, z, l, q] = [HX + j * (1.5 - t) + (Math.abs(j) < 0.3 ? Math.sign(j) * 0.16 : 0) * t, 3.45 - 1.05 * t, w * (1.2 - 0.6 * t), 0.34 - 0.12 * t, 1.5 * w + t]; }
        else if (u < 0.26) { const t = (u - 0.16) / 0.1; q = 1.9 - 5 * t; const r = 0.28 + 0.2 * v; [x, y, z, l] = [HX + r * Math.cos(q), MY + r * Math.sin(q), 0.7 * w, 0.14 - 0.1 * t]; }
        else if (u < 0.32) { const t = (u - 0.26) / 0.06; [x, y, z] = [HX + 0.6 * j * (1 - 0.5 * t), 1.02 - 0.5 * t, 0.5 * w]; }
        else if (u < 0.5) { [x, y] = along(up, 0.08 + 0.92 * ((u - 0.32) / 0.18), 0.1 * j); z = 0.16 * w; }
        else if (u < 0.82) {
          // Round the tank, sinking slowly while the liquid soaks in
          const t = (change = (u - 0.5) / 0.32);
          const a = 2.6 + i + gone * 14 * (cottonPretreat ? 1 : 0.3);
          const r = (0.25 + 0.95 * v) * (1 - 0.35 * t);
          [x, y, z] = [r * Math.cos(a), t < 0.04 ? 2.9 - (2.9 - LEVEL) * (t / 0.04) : LEVEL - (LEVEL - 0.45) * t ** 1.4 * (0.35 + 0.65 * chance(i, 6)), r * Math.sin(a)];
          if (y < LEVEL) z = 0.03; // slurry is not see-through: show them on the cut face
        } else { const t = (u - 0.82) / 0.18; [x, y] = along(lift, 0.06 + 0.94 * t, 0.16 * j); z = 0.22 * w; change = 1; if (t > 0.97) s = 0; }
        place(stalk, i, x, y, z, 0.016 * s, l * s, Math.cos(q), Math.sin(q) * 0.8, 0.5 * w);
        stalk.setColorAt(i, tone.copy(dry).lerp(wet, change * soft));
      }
      stalk.instanceMatrix.needsUpdate = stalk.instanceColor!.needsUpdate = true;
      dosed += cottonPretreat ? step * 0.35 : 0;
      for (let i = 0; i < 3; i++) { const u = (i / 3 + dosed) % 1; place(doses, i, 0.45, 2.7 - (2.7 - LEVEL) * u * u, -0.72, works && cottonPretreat ? 0.035 : 0); }
      doses.instanceMatrix.needsUpdate = true;
    },
  });
};
