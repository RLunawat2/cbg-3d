/** Digestate section: pumps, screw press, stores, loading point. Part keys match src/data/content/explain/digestate.ts. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { d } from '../../data/design';
import { MEDIA } from '../../data/media';
import {
  MAT, auger, ball, bar, beam, box, casing, chance, coneRoof, cyl, disc, drop, follower, funnel, gableRoof, gearbox, handrail, heap, hollow, hoop, isHigh, join, ladder, lyingVessel, manhole, mix, motor,
  place, platform, plinth, polar, portAngle, prism, put, repeat, revolve, rod, runner, shade, sheet, sign, tube, volute, voluteExit, wallRing, wrap,
} from '../parts';
import type { Geo, Paint } from '../parts';
import type { Sim } from '../../sim';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';
import { wheel } from './vehicles';

const LIQUID = MEDIA['recycle-liquid'].colour as Paint;
const DIGESTATE = MEDIA.digestate.colour as Paint;
/** What the thin liquid really looks like; the pipes keep the colour of the diagram */
const THIN = mix(DIGESTATE, 'slurryTop', 0.45);
/** Cut metal, paler than the painted outside */
const CUT = mix('machine', 'white', 0.55);
const TURN = Math.PI * 2;

/** Outline of a rotor with three lobes. Its curves roll on each other, so two of these mesh without touching. One lobe points to +y. */
function lobes(half: number): Array<[number, number]> {
  const [n, steps] = [3, isHigh() ? 9 : 4];
  const g = half / (2 * n);
  return Array.from({ length: 2 * n * steps }, (_, i): [number, number] => {
    const t = (i / steps) * (Math.PI / n);
    const out = Math.floor(i / steps) % 2 === 0;
    const q = out ? half + g : half - g;
    const roll = (q / g) * t;
    const [x, y] = [q * Math.cos(t) - (out ? g : -g) * Math.cos(roll), q * Math.sin(t) - g * Math.sin(roll)];
    const a = Math.PI / 2 - Math.PI / (2 * n);
    return [0.97 * (x * Math.cos(a) - y * Math.sin(a)), 0.97 * (x * Math.sin(a) + y * Math.cos(a))];
  });
}
/** Rotary lobe pump: the pipes run straight through along z, two rotors turn on level shafts, the drive is to the east. */
export const digestatePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [y, half] = [ctx.item.ports.in!.pos[1], 0.14];
  const tip = half * 1.35;
  const n = isHigh() ? 12 : 6;
  const oval = [...Array.from({ length: n + 1 }, (_, i): [number, number] => [(tip + 0.03) * Math.cos((Math.PI * i) / n), half + (tip + 0.03) * Math.sin((Math.PI * i) / n)]), ...Array.from({ length: n + 1 }, (_, i): [number, number] => [-(tip + 0.03) * Math.cos((Math.PI * i) / n), -half - (tip + 0.03) * Math.sin((Math.PI * i) / n)])];
  /** From the x-y plane to a piece that faces west */
  const west = (g: Geo, x: number): Geo => put(g, x, y, 0, 0, -Math.PI / 2, 0);
  k.add('base', join(plinth(1.0, 0.08, 1.3), put(box(1.0, 0.14, 0.62, 'steelDark'), 0.18, 0.08), put(box(0.24, 0.12, 0.5, 'machineDark'), 0, 0.2),
    tube([[-0.5, 0.3, 0], [-0.5, 0.12, 0], [-0.5, 0.12, -0.45], [0.62, 0.12, -0.45], [0.62, 0.45, -0.2]], 0.018, 'steelDark', { seg: 6 })));
  k.add('pump-housing', join(west(hollow(oval, 0.025, -0.16, 0.0, 'machine', CUT), 0), west(prism(oval, 0.02, 'machineDark'), 0.155), ...[-1, 1].map((s) => put(cyl(0.13, 0.28, 'machine'), 0, y, s * 0.17, (s * Math.PI) / 2))));
  k.add('pump-housing', join(west(hollow(oval, 0.025, 0, 0.15, 'machine'), 0), west(prism(oval, 0.025, 'machineDark'), -0.16), ...oval.filter((_, i) => i % (isHigh() ? 3 : 6) === 1).map(([a, b]) => put(disc(0.014, 0.02, 'steel'), -0.19, y + b * 0.93, a * 0.93))), { shell: true });
  k.lead('pump-housing', 'in', [[0, y, 0.3]], DIGESTATE);
  k.lead('pump-housing', 'out', [[0, y, -0.3]], DIGESTATE);
  const rotors = [1, -1].map((s, i) => k.add('rotors', join(west(prism(lobes(half), 0.27, i ? 'rubber' : mix('rubber', 'steel', 0.3)), 0).translate(0, -y, 0), put(disc(0.05, 0.31, 'stainless'), -0.16)), { role: 'inside', at: [0, y + s * half, 0], explode: [-0.55, s * 0.12, 0] }));
  k.add('gearbox', put(gearbox(0.2, 0.62, 0.36), 0.17, y));
  k.add('motor', put(motor(0.17, 0.34, 0.37).body, 0.4, y, 0, 0, Math.PI, 0));
  k.explode('gearbox', [0.4, 0, 0]); k.explode('motor', [0.9, 0, 0]);
  k.label('rotors', [-0.15, 0, 0], rotors[0]); k.label('pump-housing', [0, y + half + tip, 0]);
  // Each rotor carries the liquid round the outside in the three pockets between its lobes and the housing
  const PER = isHigh() ? 5 : 3;
  const pockets = k.add('pump-housing', drop(mix(DIGESTATE, 'white', 0.18)), { role: 'inside', count: 6 * PER }) as THREE.InstancedMesh;
  const spin = follower(2);
  let turned = 0;
  return k.finish({
    cutFacing: Math.PI, cutAngle: 3.04, cutCentre: [0.02, 0, 0], labelAnchor: [0, 1.4, 0],
    update: (f) => {
      turned = (turned + f.dt * spin(f.speed, f.dt) * SPIN.medium * 0.6) % TURN;
      rotors[0]!.rotation.x = -turned; rotors[1]!.rotation.x = turned;
      if (!f.inside) return;
      for (let r = 0; r < 2; r++) for (let p = 0; p < 3; p++) for (let i = 0; i < PER; i++) {
        const side = r ? -1 : 1;
        // 0 = middle of the outer side; the liquid enters from the south (+) and leaves to the north (-)
        const a = ((((p * TURN) / 3 - turned + Math.PI) % TURN) + TURN) % TURN - Math.PI + (i / (PER - 1) - 0.5) * 0.75;
        place(pockets, (r * 3 + p) * PER + i, -0.05 - 0.07 * chance(i, r), y + side * (half + 0.15 * Math.cos(a)), 0.15 * Math.sin(a), 0.03 * Math.min(1, Math.max(0, (1.75 - Math.abs(a)) * 3)));
      }
      pockets.instanceMatrix.needsUpdate = true;
    },
  });
};

/** Screw press on a high steel frame, so the fibre can fall and the liquid can drain by itself. The screw pushes to the west. */
export const separator: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { in: inlet, solids, liquid } = ctx.item.ports;
  const [belt, out] = [solids!.pos[1], liquid!.pos[1]];
  const y = belt + 0.75; // axis of the press
  const floor = out - 0.3;
  const high = isHigh();
  const lying = (g: Geo, x: number): Geo => put(g, x, y, 0, 0, 0, -Math.PI / 2);
  k.add('frame', join(plinth(3.2, 0.1, 2.6), put(platform(3.0, 2.4, floor, 'e'), 0, 0.05), put(ladder(floor), 1.62, 0.05, -0.8, 0, Math.PI / 2, 0), handrail([[1.46, floor + 0.05, 1.16], [1.46, floor + 0.05, -0.4]]),
    ...[-0.93, 0.62].flatMap((x) => [-0.3, 0.3].map((z) => put(box(0.1, y - floor - 0.36, 0.1, 'machineDark'), x, floor, z))),
    ...[-1.1, 1.1].flatMap((z) => [bar([-1.4, 0.2, z], [1.4, floor * 0.5, z], 0.06, 0.06, 'galvanised'), bar([1.4, floor * 0.5, z], [-1.4, floor - 0.2, z], 0.06, 0.06, 'galvanised'), bar([-1.45, floor * 0.5, z], [1.45, floor * 0.5, z], 0.09, 0.09, 'galvanised')]),
    put(box(1.3, 0.42, 0.03, 'cladding'), 0, floor * 0.5 - 0.21, 1.17), put(sign(ctx.item.tag ?? '', 0.26, 'machineDark'), 0, floor * 0.5 - 0.13, 1.19)));
  k.label('frame', [1.4, floor * 0.75, 1.1]);

  // ---- housing: a drum, open below where the liquid leaves
  k.add('housing', join(lying(revolve([[0.39, 0], [0.42, 0], [0.42, 1.9], [0.39, 1.9], [0.39, 0]], 'machine'), -1), ...[-1.0, 0.28, 0.86].map((x) => lying(revolve([[0.4, 0], [0.47, 0], [0.47, 0.05], [0.4, 0.05]], 'machineDark'), x))), { shell: true });
  k.add('housing', join(...[0.39, -0.425].map((dy) => put(box(1.9, 0.035, 0.012, CUT), -0.05, y + dy, 0.05)), put(box(0.02, 0.78, 0.012, CUT), 0.89, y - 0.39, 0.05)), { role: 'inside' });
  k.add('housing', put(disc(0.42, 0.03, 'machineDark'), 0.89, y));
  k.label('housing', [0.5, y - 0.4, 0.08]);

  // ---- sieve: bars side by side with narrow slots between them, held by rings
  const [s0, sl, bars] = [-0.95, 1.2, high ? 30 : 20];
  const drum = (from: number, l: number): Geo => put(join(
    ...Array.from({ length: bars }, (_, i) => { const a = (TURN * i) / bars; return put(box(l, 0.014, ((TURN * 0.3) / bars) * 0.5, mix('stainless', 'white', 0.3)), 0, 0.3 * Math.cos(a), 0.3 * Math.sin(a), a); }),
    ...[-0.5, 0, 0.5].map((t) => put(hoop(0.318, 0.012, 'steel'), t * l - 0.012, 0, 0, 0, 0, -Math.PI / 2))), from + l / 2, y);
  // The first part stays whole, so that the slots show; the rest is opened to show the screw
  const whole = 0.5;
  const sieve = k.add('sieve', drum(s0, whole), { role: 'inside', explode: [0, 0, 1.0] });
  k.add('sieve', drum(s0 + whole, sl - whole), { role: 'inside', shell: true, explode: [0, 0, 1.0] });
  k.label('sieve', [s0 + 0.25, y + 0.05, 0.31], sieve);
  // Digestate on the right, pressed to fibre on its way to the left
  const wet = (x: number): number => Math.min(1, Math.max(0, (x + 0.9) / 1.1));
  k.add('screw', shade(lying(revolve([[0, 0], [0.285, 0], [0.285, 1.85], [0, 1.85]].reverse() as Array<[number, number]>, 'white', { seg: high ? 28 : 14 }), -0.98), 'fibre', DIGESTATE, wet), { role: 'inside', shell: true });
  const screw = k.add('screw', auger(1.85, 0.27, 5, 'stainless'), { role: 'inside', at: [-0.98, y, 0], explode: [0, 0, 2.0] });
  k.label('screw', [1.2, 0.27, 0], screw);

  // ---- outlet: a plate on two sprung rods holds the plug back
  const plate = k.add('outlet-plate', join(put(revolve([[0, 0], [0.36, 0], [0.36, 0.03], [0.2, 0.13], [0, 0.13]], 'safety', { crease: 0.4 }), 0, 0, 0, 0, 0, -Math.PI / 2), ...[-0.4, 0.4].map((z) => join(rod([0.1, 0, z], [-0.3, 0, z], 0.018, 'stainless', 8), bar([0, 0, z * 0.8], [0, 0, z * 1.08], 0.1, 0.03, 'safety'), ...Array.from({ length: high ? 6 : 3 }, (_, i) => put(hoop(0.035, 0.009, 'steelDark', { seg: 10 }), -0.05 - i * (high ? 0.035 : 0.07), 0, z, 0, 0, Math.PI / 2))))), { role: 'moving', at: [-1.16, y, 0] });
  k.explode('outlet-plate', [-0.9, 0, 0]);
  k.label('outlet-plate', [0, 0.34, 0.05], plate);
  k.add('outlet-plate', join(...[-0.47, 0.47].map((z) => put(prism([[-1.62, belt + 0.06], [-1.0, belt + 0.32], [-1.0, y + 0.45], [-1.62, y + 0.45]], 0.02, 'galvanised'), 0, 0, z)), put(box(0.64, 0.02, 0.96, 'galvanised'), -1.31, y + 0.45), put(box(0.02, y + 0.45 - belt - 0.35, 0.96, 'galvanised'), -1.62, belt + 0.35)), { shell: true });
  k.add('outlet-plate', bar([-1.62, belt + 0.06, 0], [-1.0, belt + 0.32, 0], 0.94, 0.02, 'galvanised'));

  // ---- inlet box with the pipe coming in at the back
  const [bx, by] = [inlet!.pos[0], y + 0.42];
  k.lead('inlet-box', 'in', [[bx, inlet!.pos[1], -0.16]], DIGESTATE);
  k.add('inlet-box', join(put(casing(0.7, 0.95, 0.78, 'machine', 0.03), bx, by + 0.12), put(box(0.78, 0.05, 0.86, 'machineDark'), bx, by + 1.06), put(funnel(0.5, 0.5, 0.7, 0.7, 0.2, 'machine'), bx, by - 0.06)), { shell: true });
  k.add('inlet-box', join(put(box(0.6, 0.5, 0.36, DIGESTATE), bx, by + 0.14, -0.2), put(box(0.42, 0.2, 0.22, DIGESTATE), bx, by - 0.06, -0.13), put(box(0.6, 0.012, 0.37, mix(DIGESTATE, 'white', 0.2)), bx, by + 0.64, -0.2)), { role: 'inside' });
  k.label('inlet-box', [bx, by + 1.1, 0]);
  k.explode('inlet-box', [0, 1.3, 0]);
  k.add('gearbox', join(put(gearbox(0.26, 0.6, 0.56), 0.93, y), put(box(0.24, y - floor - 0.3, 0.3, 'machineDark'), 1.06, floor)));
  k.add('motor', put(motor(0.18, 0.4, 0.2).body, 1.2, y + 0.02, 0, 0, Math.PI, 0));
  k.explode('gearbox', [0.8, 0, 0]); k.explode('motor', [1.6, 0, 0]);

  // ---- liquid outlet: a hopper under the sieve
  const hx = s0 + sl / 2;
  k.add('liquid-outlet', put(funnel(0.24, 0.24, 1.2, 0.6, y - 0.38 - out - 0.16, 'galvanised'), hx, out + 0.16), { shell: true });
  k.lead('liquid-outlet', 'liquid', [[hx, out, 0], [hx, out + 0.2, 0]], DIGESTATE);
  k.label('liquid-outlet', [hx + 0.2, out + 0.3, 0.06]);

  const feed = k.swarm('inlet-box', drop(mix(DIGESTATE, 'white', 0.25)), 12, 0.045, (u, i, at) => { at[0] = bx + 0.3 * (chance(i, 1) - 0.5); at[1] = inlet!.pos[1] - 0.02 - u * u * 0.95; at[2] = -0.14 + 0.2 * Math.min(1, u * 1.4) + 0.1 * chance(i, 2); });
  const lumps = k.swarm('screw', shade(drop('fibre'), 'fibre', mix('fibre', 'straw', 0.5), (_x, v) => v * 0.5 + 0.5), 34, 0.036, (u, i, at) => { const a = Math.PI * (1.02 + 0.96 * chance(i, 3)); const r = 0.17 + 0.1 * chance(i, 4); at[0] = 0.8 - 1.86 * u; at[1] = y + r * Math.cos(a); at[2] = 0.03 + r * Math.sin(a) * 0.5; });
  const wetDrops = k.swarm('liquid-outlet', drop(mix(DIGESTATE, 'white', 0.35)), 44, 0.017, (u, i, at) => { const x = s0 + sl * chance(i, 5); const pull = Math.max(0, u * 1.8 - 0.8); at[0] = x + (hx - x) * pull; at[1] = y - 0.31 - u * (y - 0.31 - out - 0.1); at[2] = 0.16 * (chance(i, 6) - 0.3) * (1 - pull) + 0.02; });
  const crumbs = k.swarm('outlet-plate', drop(mix('fibre', 'straw', 0.3)), 22, 0.04, (u, i, at) => { at[0] = -1.05 - 0.1 * chance(i, 7) - 0.45 * u; at[1] = y - 0.34 - (y - 0.42 - belt - 0.06) * Math.min(1, u * u * 1.6) - 0.12 * u; at[2] = 0.4 * (chance(i, 8) - 0.5); });
  const [turn, solid, thin] = [follower(1.5), follower(1.5), follower(1.5)];
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.06, labelAnchor: [0, 9.3, 0], focus: { kind: 'box', x: 0, y: y + 0.2, z: 0.1, hx: 1.65, hy: 1.35, hz: 0.6 },
    shapes: [{ kind: 'box', x: 0, y: floor + 1.5, z: 0, hx: 1.5, hy: 1.6, hz: 1.2 }, { kind: 'box', x: 0, y: floor / 2, z: 0, hx: 1.4, hy: floor / 2, hz: 1.1 }],
    update: (f) => {
      const speed = turn(f.speed, f.dt);
      const [s, l] = [solid(f.sim.flows.separatedSolids.fraction, f.dt), thin(f.sim.flows.separatedLiquid.fraction, f.dt)];
      if (!f.inside) return;
      screw.rotation.x += f.dt * speed * SPIN.slow * 1.5;
      // The plug pushes the plate open a little
      plate.position.x = -1.13 - 0.05 * Math.min(1, s);
      feed(f.dt * 0.45 * l, l * 2); lumps((f.dt * speed * SPIN.slow * 1.5 * 0.37) / TURN / 1.86, s * 2); wetDrops(f.dt * 0.4 * l, l * 2); crumbs(f.dt * 0.35 * s, s * 2);
    },
  });
};

/** At a day per second a visit lasts a blink, and a vehicle coming and going like that would flicker: leave it out then. */
const calmEnough = (s: Sim): boolean => s.controls.timeSpeed < 40_000;
/** Something that stands here only now and then: it fades in and out calmly. Drawn as a swarm of one, so outlines and sizes ignore it. */
function visitor(k: Kit, key: string, g: Geo, at: Vec3, turn: number): { show: (here: boolean, dt: number) => void; dispose: () => void } {
  const material = MAT.solid.clone();
  material.transparent = true;
  const m = k.add(key, put(g, at[0], at[1], at[2], 0, turn, 0), { role: 'always', count: 1, material }) as THREE.InstancedMesh;
  const seen = follower(1.2);
  return {
    show: (here, dt) => { if (here) place(m, 0, 0, 0, 0, 1); material.opacity = seen(here ? 1 : 0, dt); m.visible = material.opacity > 0.02; material.depthWrite = material.opacity > 0.6; },
    dispose: () => material.dispose(),
  };
}
const axle = (x: number, r = 0.5, track = 2.0): Geo => repeat(wheel(r, 0.34), [[x, r, track / 2], [x, r, -track / 2]]);
/** Cab and chassis of a road lorry facing west (-x); the load goes behind x = -1.9 */
const chassis = (): Geo => join(axle(-2.7), axle(1.5), axle(2.7), put(box(7.4, 0.24, 0.9, 'steelDark'), 0.1, 0.72), put(casing(1.6, 2.0, 2.3, 'truck', 0.12), -2.85, 0.75), put(box(0.04, 0.72, 2.0, 'window'), -3.66, 1.72),
  ...[-1.16, 1.16].map((z) => put(box(0.8, 0.62, 0.03, 'window'), -2.95, 1.78, z)), put(box(0.12, 0.36, 2.2, 'steelDark'), -3.66, 0.62));
const tanker = (): Geo => join(chassis(), put(lyingVessel(1.0, 5.5, mix('cladding', 'white', 0.3)), 1.0, 1.95), ...[-0.8, 1, 2.8].map((x) => put(disc(1.02, 0.08, 'steelDark'), x, 1.95)), put(cyl(0.3, 0.16, 'steel'), 1, 2.9),
  ...[-0.4, 2.4].map((x) => put(box(0.3, 0.4, 1.5, 'steelDark'), x, 0.85)), rod([1, 0.95, -1.1], [1, 0.95, -0.4], 0.07, 'steel'));
const tipper = (): Geo => join(chassis(), put(box(5.4, 0.1, 2.3, 'trailer'), 1.05, 0.98), ...[-1.13, 1.13].map((z) => put(box(5.4, 1.2, 0.07, 'trailer'), 1.05, 1, z)), ...[-1.62, 3.72].map((x) => put(box(0.07, 1.2, 2.3, 'trailer'), x, 1)), put(heap(5.2, 2.1, 0.9, 'fibre', 3), 1.05, 1.35));
/** Small wheel loader facing west */
const loader = (): Geo => join(axle(-0.9, 0.55, 1.5), axle(0.9, 0.55, 1.5), put(casing(1.5, 0.8, 1.1, 'safety', 0.08), 0.85, 0.75), put(casing(1.0, 1.25, 1.1, 'window', 0.06), -0.25, 1.1), put(box(1.15, 0.08, 1.25, 'safety'), -0.25, 2.35), put(box(1.6, 0.35, 0.7, 'steelDark'), -0.4, 0.55),
  ...[-0.45, 0.45].map((z) => bar([-0.8, 1.15, z], [-2.0, 0.45, z], 0.1, 0.14, 'safety')), put(prism([[-2.75, 0.08], [-1.95, 0.08], [-1.95, 0.85], [-2.1, 0.85], [-2.15, 0.25]], 1.9, 'steelDark')));

export const solidsStore: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [w, , deep] = ctx.item.size;
  const [x1, z1] = [w / 2 - 0.15, deep / 2 - 0.15];
  k.add('push-walls', join(box(w, 0.1, deep, 'concrete'), put(box(w, 2.4, 0.3, 'concrete'), 0, 0.1, -z1), ...[-1, 1].map((s) => put(box(0.3, 2.4, deep - 0.3, 'concrete'), s * x1, 0.1, 0.05)), put(box(w + 0.04, 0.1, 0.34, 'safety'), 0, 2.45, -z1),
    put(sign(ctx.item.tag ?? '', 0.5, 'machineDark'), x1 + 0.17, 1.2, -2.5, 0, Math.PI / 2, 0)));
  k.label('push-walls', [-x1, 2.5, 2]);
  const cols: Vec3[] = [-6.8, 0, 6.8].flatMap((x): Vec3[] => [[x, 0, 4.75], [x, 0, -4.75]]);
  k.add('roof', join(repeat(box(0.2, 4.0, 0.2, 'galvanised'), cols), ...[-6.8, 0, 6.8].flatMap((x) => [beam([x, 3.95, -4.8], [x, 3.95, 4.8]), bar([x, 4, -4.8], [x, 4.9, 0], 0.1, 0.12, 'galvanised'), bar([x, 4, 4.8], [x, 4.9, 0], 0.1, 0.12, 'galvanised')]), bar([-6.9, 3.98, 4.75], [6.9, 3.98, 4.75], 0.12, 0.16, 'galvanised'), bar([-6.9, 3.98, -4.75], [6.9, 3.98, -4.75], 0.12, 0.16, 'galvanised')));
  const roof = gableRoof(w + 0.4, deep + 0.5, 0.9, 'roof');
  for (const g of [roof.south, roof.north, roof.gables]) k.add('roof', put(g, 0, 4.05), { shell: true });
  k.explode('roof', [0, 4, 0]);
  k.label('roof', [0, 4.95, -0.3]);
  k.add('floor-drain', join(put(box(13, 0.02, 0.36, 'steelDark'), 0, 0.095, 4.55), repeat(box(0.05, 0.03, 0.36, 'steel'), Array.from({ length: isHigh() ? 52 : 16 }, (_, i): Vec3 => [-6.4 + (i * 12.8) / (isHigh() ? 51 : 15), 0.1, 4.55]))));
  k.label('floor-drain', [2.5, 0.14, 4.6]);
  // Damp dark fibre: a lumpy mound with clods and strands lying on it
  const mound = shade(heap(10, 7.4, 1, 'fibre', 6), mix('dung', 'pressMud', 0.4), mix('dung', 'fibre', 0.45), (x, _y, z) => 0.5 + 0.5 * Math.sin(x * 2.3 + z) * Math.cos(z * 2.9 - x));
  const spot = mound.getAttribute('position');
  const loose = Array.from({ length: isHigh() ? 260 : 60 }, (_, i): Geo => {
    // Somewhere between two neighbouring points of the mound
    const [a, u] = [Math.floor(chance(i, 11) * (spot.count - 1)), chance(i, 12)];
    const b = Math.abs(spot.getX(a + 1) - spot.getX(a)) < 1 ? a + 1 : a;
    const at = (f: 'getX' | 'getY' | 'getZ'): number => spot[f](a) * (1 - u) + spot[f](b) * u;
    const [paint, turn] = [mix('dung', (['pressMud', 'fibre', 'straw'] as const)[i % 3]!, 0.45), i * 2.4];
    return i % 2 ? put(ball(0.1 + 0.12 * chance(i, 13), paint, 6).scale(1.3, 0.5, 1), at('getX'), at('getY'), at('getZ'), 0, turn) : put(rod([-0.28, 0, 0], [0.28, 0.03, 0.06], 0.02, paint, 3), at('getX'), at('getY') + 0.03, at('getZ'), 0, turn);
  });
  const pile = k.add('fibre-heap', join(mound, ...loose), { role: 'always', at: [1.65, 0.1, -0.8] });
  k.label('fibre-heap', [-1.5, 0.8, 1.6], pile);
  k.add('inlet-chute', join(put(casing(0.7, 0.6, 0.7, 'galvanised', 0.03), 6.6, 3.15, 2), bar([6.4, 3.2, 2], [5.5, 2.75, 1.7], 0.5, 0.35, 'galvanised')));
  k.add('loader', put(loader(), -5.35, 0.1, 2.5, 0, -Math.PI / 2, 0));
  const lorry = visitor(k, 'lorry', tipper(), [-3.4, 0, 9.4], Math.PI / 2);
  const [full, coming] = [follower(1.5), follower(1.5)];
  let top = 1;
  const falling = k.swarm('fibre-heap', drop(mix('fibre', 'straw', 0.3)), 14, 0.07, (u, i, at) => { at[0] = 5.4 - 0.5 * u - 0.2 * chance(i, 1); at[1] = 2.7 - (2.7 - Math.min(2.4, top)) * u * u; at[2] = 1.65 + 0.4 * (chance(i, 2) - 0.5); });
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05, dispose: lorry.dispose,
    shapes: [{ kind: 'box', x: 0, y: 4.5, z: 0, hx: 7.2, hy: 0.5, hz: 5.2 }, { kind: 'box', x: 0, y: 1.2, z: -0.5, hx: 7, hy: 1.2, hz: 4.5 }],
    update: (f) => {
      const level = full(Math.min(1, f.sim.readings.solidsStoreLevel / 100), f.dt);
      pile.scale.set(0.72 + 0.28 * level, 0.25 + 2.5 * level, 0.72 + 0.28 * level);
      top = 0.1 + (0.25 + 2.5 * level) * 0.5;
      lorry.show(f.sim.state.solidsLoading && calmEnough(f.sim), f.dt);
      const flow = coming(f.sim.flows.separatedSolids.fraction, f.dt);
      if (f.inside) falling(f.dt * 0.5 * flow, flow * 2);
    },
  });
};

export const liquidTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { ports } = ctx.item;
  const R = ctx.item.size[0] / 2;
  const [h, t, floor] = [d('liquidTankDepth') + 0.35, 0.28, 0.18];
  // Opened to the north: both cut faces lie on the line through the inlet, the recycle outlet and the export outlet, and nothing stands in front
  const mid = -Math.PI / 2;
  k.add('floor', join(cyl(R + 0.35, 0.12, 'plinth'), put(cyl(R + 0.02, 0.06, 'concrete'), 0, 0.12)));
  k.add('floor', put(cyl(R - t, 0.05, 'concreteDark'), 0, 0.15), { role: 'inside' });
  k.label('floor', polar(mid, R * 0.62, 0.22));
  k.add('wall', put(revolve([[R - t - 0.01, h - floor], [R - t - 0.01, 0]], mix('concrete', 'white', 0.6)), 0, floor), { role: 'inside', shell: true }); // pale coat inside, clearly not the liquid
  k.add('wall', join(put(wallRing(R, h - floor, t, 'concrete'), 0, floor), ...[1.4, 2.8, 4.2, h - 0.35].map((y) => put(revolve([[R, 0], [R + 0.05, 0.02], [R + 0.05, 0.12], [R, 0.14]], 'tankBand'), 0, y)), wrap(put(sign(ctx.item.tag ?? '', 1.0, 'machineDark'), 0, 3.0), R + 0.02, 1.45)), { shell: true });
  k.section('wall', sheet([[R - t, floor], [R, floor], [R, h], [R - t, h]], mix('concrete', 'white', 0.3)));
  k.label('wall', [R - t / 2, 4.6, 0], k.edges('wall')[1]); k.label('wall', polar(mid, R, 3.6));

  // ---- fabric cover on a mast, held down by straps
  const rise = ctx.item.size[1] - h;
  const cover = join(put(coneRoof(R + 0.02, rise, 'membrane'), 0, h + 0.03), ...Array.from({ length: isHigh() ? 16 : 8 }, (_, i) => { const a = (TURN * i) / (isHigh() ? 16 : 8); return rod(polar(a, 0.4, h + 0.06 + rise * 0.99), polar(a, R + 0.08, h + 0.06), 0.03, 'tankBand', 5); }));
  k.add('cover', cover, { shell: true });
  k.section('cover', sheet([[0, h + rise - 0.03], [0.25, h + rise - 0.03], [R, h - 0.02], [R, h + 0.05], [0.25, h + rise + 0.05], [0, h + rise + 0.05]], mix('membrane', 'white', 0.35)));
  k.add('cover', join(put(cyl(0.16, h + rise - floor - 0.1, 'galvanised'), 0, floor), put(cyl(0.5, 0.1, 'concrete'), 0, floor), put(cyl(0.7, 0.07, 'steelDark', 0.25), 0, h + rise - 0.16)), { role: 'inside' });
  k.explode('cover', [0, 4, 0]);
  k.label('cover', polar(mid + Math.PI, R * 0.45, h + rise * 0.6));
  const va = 1.3;
  k.add('vent', put(join(cyl(0.12, 0.95, 'galvanised'), put(cyl(0.2, 0.05, 'steel'), 0, 0.16), put(tube([[0, 0.9, 0], [0, 1.05, 0], [0.12, 1.16, 0], [0.26, 1.12, 0], [0.3, 0.98, 0]], 0.11, 'galvanised'), 0, 0)), ...polar(va, 4.4, h + 0.14)));
  k.explode('vent', [0, 5.4, 0]);

  const set = k.liquid('liquid', R - t, THIN, floor + 0.02);
  k.label('liquid', [R * 0.6, 1.9, 0], k.edges('liquid')[1]);
  // Marks on the cut wall: tankers start loading at the upper one and stop at the lower one
  k.section('liquid', join(...[0.7, 0.6].map((s) => put(box(0.9, 0.06, 0.03, s === 0.7 ? 'lampAmber' : 'lampGreen'), R - t - 0.45, floor + s * d('liquidTankDepth')))));
  const la = 0.7;
  k.add('ladder', join(put(ladder(h), 0, 0, R + 0.2), ...[1.5, 3.2, 4.9].map((y) => put(box(0.5, 0.05, 0.24, 'safety'), 0, y, R + 0.1)),
    ...[revolve([[R + 0.04, 0], [R + 0.95, 0], [R + 0.95, 0.05], [R + 0.04, 0.05]], 'steel', { from: Math.PI / 2 + 0.03, sweep: 0.22, seg: 6 })].map((g) => put(g, 0, h - 0.75)), handrail([0.03, 0.14, 0.25].map((q) => polar(Math.PI / 2 + q, R + 0.92, h - 0.7)))).rotateY(Math.PI / 2 - la));
  k.add('ladder', manhole(0.4, polar(la - 0.32, R - 0.02, 1.2), polar(la - 0.32, 1, 0)), { shell: true });
  k.label('ladder', polar(la + 0.14, R + 0.92, h));
  for (const [key, port] of [['inlet-pipe', 'in'], ['recycle-outlet', 'recycle'], ['export-outlet', 'out'], ['inlet-pipe', 'condensate']] as const) {
    const p = ports[port]!;
    const dir = polar(portAngle(p), 1, 0);
    // The condensate pipe comes in square to the site, not to the wall
    const end: Vec3 = port === 'condensate' ? [p.pos[0], p.pos[1], p.pos[2] - 1.1] : [p.pos[0] - dir[0] * 0.95, p.pos[1], p.pos[2] - dir[2] * 0.95];
    k.lead(key, port, port === 'in' ? [end, [end[0], end[1] - 0.9, end[2]]] : [end]);
  }
  k.label('inlet-pipe', [-R + 0.95, 2.62, 0]); k.label('recycle-outlet', [-R + 0.95, 0.66, 0]); k.label('export-outlet', [R - 0.95, 0.66, 0]); k.label('export-outlet', ports.out!.pos);
  const pale = mix(THIN, 'white', 0.45);
  const arriving = k.swarm('inlet-pipe', drop(mix(DIGESTATE, 'white', 0.25)), 18, 0.12, (u, i, at) => { at[0] = -R + 0.95 + 3.2 * u * chance(i, 1); at[1] = 1.7 - 0.9 * u; at[2] = -0.12 - 0.5 * u * chance(i, 2); });
  const leaving = k.swarm('export-outlet', drop(pale), 16, 0.12, (u, i, at) => { const v = (1 - u) ** 1.5; at[0] = R - 0.95 - 3.4 * v; at[1] = 0.6 + 1.6 * v * chance(i, 3); at[2] = -0.12 - 0.3 * v; });
  const back = k.swarm('recycle-outlet', drop(pale), 14, 0.1, (u, i, at) => { const v = (1 - u) ** 1.5; at[0] = -R + 0.95 + 2.6 * v; at[1] = 0.6 + 0.7 * v * chance(i, 4); at[2] = -0.12 - 0.5 * v * chance(i, 5); });
  const [level, a, b, c] = [follower(1.5), follower(1.5), follower(1.5), follower(1.5)];
  return k.finish({
    cutFacing: mid, cutAngle: 3.1, labelAnchor: [0, 7.2, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: 6 }],
    update: (f) => {
      const { flows, readings } = f.sim;
      const now = level(floor + (Math.min(105, readings.liquidTankLevel) / 100) * d('liquidTankDepth'), f.dt);
      const [i, o, r] = [a(flows.separatedLiquid.fraction, f.dt), b(flows.surplusLiquid.value > 0 ? Math.min(1, flows.surplusLiquid.fraction) : 0, f.dt), c(flows.recycle.fraction, f.dt)];
      if (!f.inside) return;
      set(now, f);
      arriving(f.dt * 0.12 * i, i); leaving(f.dt * 0.25 * o, o); back(f.dt * 0.18 * r, r);
    },
  });
};

/** Upright centrifugal pump: liquid turns up into the eye of the wheel from below, is thrown outwards, and leaves on the west side. */
export const recyclePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r0, grow, t] = [0.15, 0.15, 0.015];
  const y = ctx.item.ports.in!.pos[1];
  const z = voluteExit(r0, grow, t); // the shaft stands beside the pipe, so that the outlet meets it
  const line = volute(r0, grow, 0.42, t);
  /** From the x-y plane to a level piece with its outlet to the west */
  const level = (g: Geo, dy = 0): Geo => put(put(g, 0, 0, 0, -Math.PI / 2), 0, y + dy, z, 0, Math.PI, 0);
  k.add('base', join(put(plinth(1.5, 0.1, 1.0), 0.05), ...[-0.22, 0.22].map((x) => put(box(0.05, y - 0.17, 0.36, 'machineDark'), x, 0.1, z)), put(box(0.6, 0.03, 0.5, 'steelDark'), 0, 0.1, z)));
  k.add('pump-housing', level(prism(line, 0.02, 'machineDark'), -0.08));
  k.add('pump-housing', join(level(hollow(line, t, -0.07, 0.07, 'machine')), level(prism(line, 0.02, 'machineDark'), 0.08), put(cyl(0.16, 0.08, 'machine', 0.11), 0, y + 0.09, z)), { shell: true, explode: [0, 0.35, 0] });
  // Cut metal on both sides of the wheel
  k.add('pump-housing', join(...[[0.228, 1], [0.266, -1]].flatMap(([r, s]) => [put(box(0.02, 0.18, 0.012, CUT), -s! * (r! - 0.005), y - 0.09, z + 0.004), ...[0.075, -0.095].map((dy) => put(box(r! - 0.05, 0.02, 0.012, CUT), (-s! * (r! + 0.05)) / 2, y + dy, z + 0.004))])), { role: 'inside' });
  k.lead('pump-housing', 'out', [[-0.4, y, 0]], LIQUID);
  k.lead('pump-housing', 'in', [[0.55, y, 0], [0.55, 0.26, 0], [0.55, 0.26, z], [0, 0.26, z], [0, y - 0.09, z]], LIQUID);
  const w = k.add('impeller', put(runner(0.14, 0.09, 3, 'stainless'), 0, 0, 0, Math.PI / 2), { role: 'inside', at: [0, y, z], explode: [0, 0.14, 0.42] });
  for (const a of [0, 2.1, 4.2]) k.label('impeller', polar(a, 0.1, 0.068), w); // it turns: one of them is always in sight
  k.add('shaft-seal', join(put(cyl(0.055, 0.05, 'brass'), 0, y + 0.17, z), put(cyl(0.08, 0.025, 'steel'), 0, y + 0.215, z)));
  k.label('shaft-seal', [0.05, y + 0.2, z + 0.02]);
  k.add('motor', join(put(motor(0.16, 0.42, 0.16).body, 0, y + 0.42, z, 0, 0, -Math.PI / 2), rod([0, y + 0.16, z], [0, y + 0.44, z], 0.02, 'stainless'), put(cyl(0.17, 0.025, 'machineDark'), 0, y + 0.4, z), ...[0.785, 2.356, 3.927, 5.498].map((a) => rod([0.13 * Math.cos(a), y + 0.09, z + 0.13 * Math.sin(a)], [0.13 * Math.cos(a), y + 0.4, z + 0.13 * Math.sin(a)], 0.014, 'steelDark', 6))));
  k.explode('shaft-seal', [0, 0.55, 0]); k.explode('motor', [0, 0.95, 0]);
  k.label('motor', [0, y + 0.85, z]); k.label('pump-housing', [-0.36, y + 0.09, 0.03]); k.label('pump-housing', [0, y + 0.08, z + 0.25]);
  // In through the bend, up into the eye, round and out
  const run = k.swarm('impeller', drop(mix(LIQUID, 'white', 0.35)), 30, 0.016, (u, i, at) => {
    const off = 0.03 * (chance(i, 1) - 0.5);
    if (u < 0.2) { at[0] = 0; at[1] = y - 0.12 + u * 0.4; at[2] = z + off; return; }
    const v = (u - 0.2) / 0.8;
    const turn = Math.min(1, v / 0.85);
    const [a, r] = [Math.PI * (1.5 - 2.2 * (1 - turn)), 0.03 + 0.2 * turn];
    at[0] = -r * Math.cos(a) - Math.max(0, v - 0.85) * 2.2; at[1] = y + off; at[2] = z + r * Math.sin(a);
  });
  const spin = follower(2);
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.05, cutCentre: [0, 0, z], labelAnchor: [0, 1.7, 0],
    update: (f) => { const s = spin(f.speed, f.dt); w.rotation.y += f.dt * s * SPIN.fast; if (f.inside) run(f.dt * 0.35 * s, s * 2); },
  });
};

export const digestateLoading: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const y = ctx.item.ports.in!.pos[1];
  k.add('standpipe', join(put(plinth(1.8, 0.1, 1.4), 0.2), repeat(cyl(0.07, 0.95, 'safety'), [[0.95, 0.05, 0.6], [0.95, 0.05, -0.6]]), put(box(0.12, 2.5, 0.12, 'galvanised'), -0.2, 0.1, 0), ...[1.2, 2.3].map((h) => put(box(0.2, 0.05, 0.2, 'steelDark'), -0.1, h))));
  k.lead('standpipe', 'in', [[0, y, 0], [0, 2.7, 0], [0.62, 2.7, 0], [0.62, 1.5, 0]], DIGESTATE);
  k.label('standpipe', [0, 2.2, 0]);
  k.add('loading-valve', join(put(cyl(0.11, 0.04, 'steel'), 0.62, 1.96), put(cyl(0.085, 0.16, 'machineDark'), 0.62, 1.8), put(cyl(0.11, 0.04, 'steel'), 0.62, 1.76), rod([0.62, 1.88, 0], [0.62, 1.88, 0.13], 0.018, 'stainless', 8)));
  // Lever along the pipe = open
  const lever = k.add('loading-valve', put(box(0.045, 0.34, 0.02, 'warnRed'), 0, -0.04), { role: 'moving', at: [0.62, 1.88, 0.14] });
  k.label('loading-valve', [0.62, 1.88, 0.15]);
  k.add('hose-coupling', join(put(cyl(0.085, 0.14, 'brass'), 0.62, 1.38), ...[-1, 1].map((s) => rod([0.62 + s * 0.085, 1.5, 0], [0.62 + s * 0.15, 1.38, 0], 0.013, 'steelDark', 6))));
  k.add('drip-tray', join(put(box(0.8, 0.03, 0.8, 'steel'), 0.62, 0.1), ...[-1, 1].flatMap((s) => [put(box(0.8, 0.12, 0.04, 'steelDark'), 0.62, 0.1, s * 0.4), put(box(0.04, 0.12, 0.8, 'steelDark'), 0.62 + s * 0.4, 0.1, 0)])));
  k.label('drip-tray', [0.62, 0.2, 0.4]);
  // The tanker faces the back road; its hose hangs from the coupling to the side of the tank
  const truck = visitor(k, 'tanker', join(put(tanker(), 3.4, 0, 1.0, 0, -Math.PI / 2, 0), tube(Array.from({ length: 13 }, (_, i): Vec3 => { const u = i / 12; return [0.62 + 1.7 * u, 1.4 - 0.45 * u - 0.75 * Math.sin(Math.PI * u) * (1 - 0.3 * u), 2 * u]; }), 0.06, 'rubber', { seg: 8 })), [0, 0, 0], 0);
  const open = follower(2);
  return k.finish({
    labelAnchor: [0, 3.3, 0], shapes: [{ kind: 'box', x: 0.2, y: 1.45, z: 0, hx: 0.75, hy: 1.45, hz: 0.4 }], dispose: truck.dispose,
    update: (f) => { const here = f.sim.state.liquidLoading && calmEnough(f.sim); truck.show(here, f.dt); lever.rotation.z = (1 - open(here ? 1 : 0, f.dt)) * (Math.PI / 2); },
  });
};
