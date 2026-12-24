/**
 * Progressive cavity pump. The rotor is a round bar wound into a helix of pitch P; the rubber hole around it is a slot (two half circles joined
 * by straight sides) twisted with twice that pitch. The rotor turns one way while its axis runs round a small circle the other way, so at every
 * place along the pump the bar slides to and fro in the slot. Where it fills an end of the slot it seals: closed pockets lie in between, and they
 * wander from inlet to outlet.
 */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { MAT, alongX, ball, bar, boltCircle, box, casing, chance, colourOf, cyl, disc, drop, faces, gearbox, guard, isHigh, join, mix, motor, nozzle, pipeRadius, place, put, revolve, rod, saddle, sheet, sign, skid, tube } from '../parts';
import type { Geo, Paint } from '../parts';
import { Kit, SPIN } from './kit';
import { clamp, runLamp, some } from './pieces';
import type { MachineBuilder } from './types';

/** Radius of the bar, its distance from the rotor axis (drawn larger than real, to be seen), and pitch of the rotor */
export const [BAR, OFF, PITCH] = [0.06, 0.032, 0.3];
/** Turn of the slot at x */
const slot = (x: number): number => (Math.PI * x) / PITCH;
/** Where the bar is along the slot at x, with the rotor turned by `turn`: from -2 OFF to +2 OFF */
export const slide = (x: number, turn: number): number => 2 * OFF * Math.cos((Math.PI * x) / PITCH + turn);
/** From the pump axis to the rubber at x, in direction a (0 = up, PI/2 = to the front) */
export function bore(x: number, a: number): number {
  const [c, s] = [Math.abs(Math.cos(a - slot(x))), Math.abs(Math.sin(a - slot(x)))];
  return (BAR * c) / Math.max(s, 1e-6) <= 2 * OFF ? BAR / s : 2 * OFF * c + Math.sqrt(Math.max(0, BAR * BAR - (2 * OFF * s) ** 2));
}
/** Which pocket lies at x on that side of the axis: a whole number that steps by one from pocket to pocket and moves along with them */
export const pocket = (x: number, a: number, turn: number): number => { const far = Math.cos(a - slot(x)) < 0; return Math.floor((slot(x) + turn + (far ? Math.PI : 0)) / (2 * Math.PI)); };

const Y = 0.6; // height of the shaft
const [X0, X1] = [-0.02, 1.18]; // ends of the stator
const [RUBBER, TUBE] = [0.17, 0.195];

export const feedPump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const r = pipeRadius(150);
  k.add('base', join(skid(3.1, 0.62, 0.12), ...[0.2, 0.96].map((x) => put(saddle(TUBE, Y - 0.12), x, 0.12)), put(box(0.3, 0.26, 0.3, 'steelDark'), -0.36, 0.12), put(box(0.4, 0.2, 0.28, 'steelDark'), -1.34, 0.12), put(box(0.2, 0.2, 0.26, 'steelDark'), -0.95, 0.12), put(box(0.62, 0.2, 0.02, 'white'), 0.58, 0.12, 0.29), put(sign(ctx.item.tag ?? '', 0.13, 'machineDark'), 0.58, 0.155, 0.3)));
  // ---- drive
  const m = motor(0.17, 0.48, 0.28);
  k.add('motor', put(m.body, -1.1, Y)); k.label('motor', [-1.36, Y + 0.19, 0]);
  k.add('gearbox', join(put(gearbox(0.22, 0.42, 0.36), -1.08, Y), put(disc(0.15, 0.05, 'machineDark'), -0.85, Y))); k.label('gearbox', [-0.97, Y + 0.23, 0.05]);
  k.add('gearbox', put(guard(0.11, 0.09), -0.8, Y));
  // ---- suction side: the slurry comes in from the side and surrounds the joint shaft
  const suction: ReadonlyArray<readonly [number, number]> = [[0.05, -0.7], [0.24, -0.7], [0.24, -0.02], [RUBBER, -0.02]];
  const at = (g: Geo): Geo => put(alongX(g), 0, Y);
  k.add('inlet-housing', join(at(revolve(suction, 'machine')), ...[-0.7, -0.05].map((x) => at(put(revolve([[0.23, 0], [0.275, 0], [0.275, 0.03], [0.23, 0.03]], 'steel'), 0, x))), at(put(boltCircle(0.257, 0.03, 10, 0.012), 0, -0.05))), { shell: true });
  k.add('inlet-housing', nozzle(ctx.item.ports.in!, ctx.lines.in?.dn ?? 200, 0.3));
  k.label('inlet-housing', [-0.45, Y + 0.24, -0.02]);
  const flat = (pts: ReadonlyArray<readonly [number, number]>, paint: Paint): Geo => sheet(pts.map(([x, y]) => [x, y + Y] as const), paint);
  const cutSteel = mix('machine', 'white', 0.5);
  k.add('inlet-housing', join(...[1, -1].map((s) => flat(s > 0 ? [[-0.7, 0.215], [-0.02, 0.215], [-0.02, 0.24], [-0.7, 0.24]] : [[-0.7, -0.24], [-0.02, -0.24], [-0.02, -0.215], [-0.7, -0.215]], cutSteel)), flat([[-0.7, 0.07], [-0.675, 0.07], [-0.675, 0.22], [-0.7, 0.22]], cutSteel), flat([[-0.7, -0.22], [-0.675, -0.22], [-0.675, -0.07], [-0.7, -0.07]], cutSteel)), { role: 'inside', material: MAT.shell });
  k.add('shaft-seal', join(at(put(revolve([[0.045, 0], [0.085, 0], [0.085, 0.07], [0.045, 0.07], [0.045, 0]], 'brass'), 0, -0.745)), at(put(cyl(0.105, 0.018, 'steelDark'), 0, -0.725))));
  k.label('shaft-seal', [-0.71, Y + 0.08, 0.03]);
  // ---- stator: steel tube, thick rubber, twisted slot
  const [NX, NA] = isHigh() ? [56, 26] : [24, 14];
  const wall = (x: number, a: number, q: number): Vec3 => [x, Y + q * Math.cos(a), q * Math.sin(a)];
  const grid: Array<readonly [Vec3, Vec3, Vec3, Vec3]> = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) {
    const [xa, xb] = [X0 + ((X1 - X0) * i) / NX, X0 + ((X1 - X0) * (i + 1)) / NX];
    const [a, b] = [(2 * Math.PI * j) / NA, (2 * Math.PI * (j + 1)) / NA];
    grid.push([wall(xa, a, bore(xa, a)), wall(xa, b, bore(xa, b)), wall(xb, b, bore(xb, b)), wall(xb, a, bore(xb, a))]);
  }
  const ends = [X0, X1].flatMap((x, e) => Array.from({ length: NA }, (_, j) => { const [a, b] = [(2 * Math.PI * j) / NA, (2 * Math.PI * (j + 1)) / NA]; const q = [wall(x, a, bore(x, a)), wall(x, a, RUBBER), wall(x, b, RUBBER), wall(x, b, bore(x, b))] as const; return e ? ([q[3], q[2], q[1], q[0]] as const) : q; }));
  const rubber = mix('rubber', 'machineDark', 0.2);
  k.add('stator', join(faces(grid, rubber, true), faces(ends, rubber, true)), { role: 'inside', shell: true });
  k.add('stator', join(at(revolve([[RUBBER, X0], [TUBE, X0], [TUBE, X1], [RUBBER, X1]], 'steelDark')), ...[X0, X1 - 0.03].map((x) => at(put(revolve([[TUBE, 0], [0.24, 0], [0.24, 0.03], [TUBE, 0.03]], 'steel'), 0, x))), ...[0, 1, 2, 3].map((i) => { const a = 0.785 + i * 1.571; return rod([X0, Y + 0.222 * Math.cos(a), 0.222 * Math.sin(a)], [X1, Y + 0.222 * Math.cos(a), 0.222 * Math.sin(a)], 0.011, 'galvanised', 6); })), { shell: true });
  const M = isHigh() ? 120 : 60;
  const step = (X1 - X0) / M;
  k.add('stator', join(faces(Array.from({ length: M }, (_, i) => X0 + i * step).flatMap((x) => [0, 1].map((side) => { const s = side ? -1 : 1; const [p, q] = [bore(x, side * Math.PI) * s, bore(x + step, side * Math.PI) * s]; const o = RUBBER * s; const f = [[x, Y + p, 0], [x + step, Y + q, 0], [x + step, Y + o, 0], [x, Y + o, 0]] as const; return side ? ([f[3], f[2], f[1], f[0]] as const) : f; })), mix(rubber, 'white', 0.14)),
    ...[1, -1].map((s) => flat(s > 0 ? [[X0, RUBBER], [X1, RUBBER], [X1, TUBE], [X0, TUBE]] : [[X0, -TUBE], [X1, -TUBE], [X1, -RUBBER], [X0, -RUBBER]], cutSteel))), { role: 'inside', material: MAT.shell });
  k.label('stator', [0.42, Y + 0.155, 0.01]); k.label('stator', [0.42, Y + 0.19, 0.05]);
  // ---- outlet
  const out: ReadonlyArray<readonly [number, number]> = [[0.2, X1], [0.2, X1 + 0.05], [r, X1 + 0.24], [r, 1.6]];
  k.add('outlet-flange', join(at(revolve(out, 'machine')), at(put(revolve([[0.2, 0], [0.24, 0], [0.24, 0.03], [0.2, 0.03]], 'steel'), 0, X1))), { shell: true });
  k.add('outlet-flange', nozzle(ctx.item.ports.out!, ctx.lines.out?.dn ?? 150, 0.08));
  k.label('outlet-flange', [X1 + 0.3, Y + r, 0]);
  // ---- turning parts
  const n = isHigh() ? 110 : 44;
  const from = X0 - 0.03;
  const rotor = k.add('rotor', join(tube(Array.from({ length: n + 1 }, (_, i) => { const x = from + ((X1 - 0.01 - from) * i) / n; const a = (2 * Math.PI * x) / PITCH; return [x, OFF * Math.cos(a), OFF * Math.sin(a)] as const; }), BAR, 'stainless', { seg: isHigh() ? 18 : 9 }), rod([from - 0.05, 0, 0], [from + 0.02, 0, 0], 0.05, 'stainless')), { role: 'inside', at: [0, Y, 0] });
  k.label('rotor', [0.72, 0, 0.05], rotor); k.label('rotor', [0.3, 0, 0.06], rotor);
  const [J0, J1] = [-0.6, from - 0.07];
  // Swings round with its far end while its near end runs true
  const joint = k.add('joint-shaft', join(rod([0, 0, 0], [J1 - J0, 0, 0], 0.028, 'galvanised'), ...[0, J1 - J0].map((x) => join(put(ball(0.052, 'brass', 12), x), put(box(0.03, 0.13, 0.03, 'steelDark'), x, -0.065)))), { role: 'inside', at: [J0, Y, 0] });
  k.label('joint-shaft', [(J1 - J0) / 2, 0.03, 0.02], joint);
  const shaft = k.add('gearbox', join(rod([-0.86, 0, 0], [J0 + 0.01, 0, 0], 0.045, 'stainless'), put(box(0.05, 0.1, 0.03, 'safety'), -0.78, -0.05)), { role: 'moving', at: [0, Y, 0] });

  // ---- slurry on the cut plane; neighbouring pockets have two tones, so that one can be followed
  const [pale, dark] = [mix('slurryTop', 'white', 0.22), mix('slurryTop', 'slurry', 0.55)];
  const still = join(flat([[-0.675, -0.215], [X0, -0.215], [X0, 0.215], [-0.675, 0.215]], 'slurryTop'), flat([[X1, -0.195], [X1 + 0.05, -0.195], [X1 + 0.24, -r + 0.004], [1.58, -r + 0.004], [1.58, r - 0.004], [X1 + 0.24, r - 0.004], [X1 + 0.05, 0.195], [X1, 0.195]], 'slurryTop'));
  const pool = k.add('cavities', still, { role: 'inside', material: MAT.shell, at: [0, 0, -0.003] });
  const flow = k.add('cavities', faces(Array.from({ length: M }, (_, i) => X0 + i * step).flatMap((x) => [0, 1].map((side) => { const s = side ? -1 : 1; const f = [[x, Y, 0], [x + step, Y, 0], [x + step, Y + bore(x + step, side * Math.PI) * s, 0], [x, Y + bore(x, side * Math.PI) * s, 0]] as const; return side ? ([f[3], f[2], f[1], f[0]] as const) : f; })), pale), { role: 'inside', material: MAT.shell, at: [0, 0, -0.003] });
  k.label('cavities', [0.95, Y - 0.08, 0.004], flow);
  const tones = [pale, dark].map((p) => colourOf(p));
  const N = some(90);
  const bits = k.add('cavities', drop('white'), { role: 'inside', count: N }) as THREE.InstancedMesh;
  for (let i = 0; i < N; i++) bits.setColorAt(i, colourOf((['grass', 'straw', 'fibre', 'crust'] as const)[i % 4]!));
  k.add('base', join(put(casing(0.28, 0.36, 0.14, 'cladding', 0.02), -1.34, 0.95, -0.36), rod([-1.34, 0.12, -0.36], [-1.34, 0.95, -0.36], 0.025, 'galvanised', 6), bar([-1.34, 0.98, -0.32], [-1.34, 0.8, -0.1], 0.02, 0.02, 'rubber')));
  const lamp = runLamp(k, 'base', -1.34, 1.13, -0.27);
  // Housings lift off the turning parts, clear of the pipes on both sides
  k.explode('outlet-flange', [0, 1.05, 0]); k.explode('inlet-housing', [0, 1.05, 0]); k.explode('stator', [0, 0.55, 0], 0.3); k.explode('motor', [-0.75, 0, 0]); k.explode('gearbox', [-0.35, 0, 0], 0.2); k.explode('shaft-seal', [-0.12, 0, 0], 0.3);
  let turn = 0;
  let gone = 0;
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.12, labelAnchor: [0, 1.4, 0],
    shapes: [{ kind: 'box', x: 0.2, y: 0.42, z: 0, hx: 1.4, hy: 0.42, hz: 0.28 }, { kind: 'box', x: -1.25, y: 0.45, z: 0, hx: 0.36, hy: 0.45, hz: 0.2 }],
    update: (f) => {
      lamp(f.speed > 0.01, f.sim.state.feedTrip);
      if (!f.inside) return;
      // Turning backwards about x moves the pockets forwards
      const by = f.dt * f.speed * SPIN.medium * 0.8;
      turn -= by;
      rotor.rotation.x = shaft.rotation.x = turn;
      const [oy, oz] = [OFF * Math.cos(turn), -OFF * Math.sin(turn)];
      rotor.position.y = Y + oy; rotor.position.z = oz;
      joint.rotation.set(turn, -Math.atan2(oz, J1 - J0), Math.atan2(oy, J1 - J0), 'ZYX');
      const apart = k.parts.stator!.position.y > 0.01;
      pool.visible = flow.visible = bits.visible = !apart;
      if (apart) return;
      const c = flow.geometry.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < M; i++) for (const side of [0, 1]) {
        const t = tones[Math.abs(pocket(X0 + (i + 0.5) * step, side * Math.PI, turn)) % 2]!;
        for (let v = 0; v < 4; v++) c.setXYZ((i * 2 + side) * 4 + v, t.r, t.g, t.b);
      }
      c.needsUpdate = true;
      gone += (by * PITCH) / Math.PI;
      const L = 2.2;
      for (let i = 0; i < N; i++) {
        const x = -0.62 + ((chance(i, 1) * L + gone) % L);
        const up = i % 2 ? 1 : -1;
        const w = chance(i, 2);
        let [y, s] = [0, 1];
        if (x < X0) y = up * (0.04 + 0.16 * w) * (0.6 + 0.4 * clamp((X0 - x) * 4));
        else if (x < X1) {
          // Between the bar and the rubber, where there is room
          const middle = slide(x, turn) * Math.cos(slot(x));
          const across = slide(x, turn) * Math.sin(slot(x));
          const half = Math.sqrt(Math.max(0, BAR * BAR - across * across));
          const [lo, hi] = [up * middle + half + 0.006, bore(x, up > 0 ? 0 : Math.PI) - 0.006];
          y = up * (lo + (hi - lo) * w);
          s = clamp((hi - lo - 0.012) * 60);
        } else y = up * w * 0.9 * Math.max(r, 0.195 - Math.max(0, x - X1 - 0.05) * 0.62);
        place(bits, i, Math.min(x, 1.56), Y + y, 0.004, 0.0055 * s * clamp((1.56 - x) * 12), 0.022 * s, Math.cos(i), 0.6 * Math.sin(i * 2), 0);
      }
      bits.instanceMatrix.needsUpdate = true;
    },
  });
};
