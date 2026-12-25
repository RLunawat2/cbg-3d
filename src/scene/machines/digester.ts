/** The two digesters, their submerged agitators and heating coils. */
import * as THREE from 'three';
import { d } from '../../data/design';
import type { EquipmentItem, Vec3 } from '../../data/equipment';
import { getItem } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import {
  MAT, aim, ball, bar, boltCircle, box, casing, chance, colourOf, cyl, disc, dome, domeProfile, drop, fading, follower, handrail, hoop, isHigh, join, ladder, lay, manhole, mix, pipeRadius,
  place, polar, pond, portAngle, propeller, put, repeat, revolve, ribbedSheet, ringRail, rod, shade, sheet, sign, strappedDome, tube, wallRing, wrap,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { markerStep } from '../flow';
import { Kit, SPIN } from './kit';
import { stream, tone } from './stream';
import type { MachineBuilder } from './types';

const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));
const TURN = Math.PI * 2;
/** Turn a piece that faces +z so it faces outward at angle a, r metres from the tank centre. */
const outward = (g: Geo, a: number, r: number, y = 0): Geo => put(g, r * Math.cos(a), y, r * Math.sin(a), 0, Math.PI / 2 - a);
/** The wall from inside to outside, metres back from the outer face. Insulation is drawn about twice as thick as real, to be seen. */
const WALL = { inside: 0.75, concrete: 0.3 } as const;
const FLOOR = 0.3;

/** Height of the roof: as listed, or lower so that valves standing on the middle of the roof touch it. */
function roofRise(item: EquipmentItem, onRoof: readonly EquipmentItem[], wall: number): number {
  const R = item.size[0] / 2;
  return Math.min(item.size[1] - wall, ...onRoof.map((c) => {
    const r2 = (c.position[0] - item.position[0]) ** 2 + (c.position[2] - item.position[2]) ** 2;
    return (c.position[1] - wall) / (1 - r2 / (R * R)) + 0.05;
  }));
}

/** Roof beam from r0 to r1 metres from the centre; beams slope down a little from the column to the wall. */
const beamAt = (a: number, r0: number, r1: number): Geo => bar(polar(a, r0, d('digesterWallHeight') + 0.03 - r0 * 0.015), polar(a, r1, d('digesterWallHeight') + 0.03 - r1 * 0.015), 0.14, 0.24, 'timber');

export const digester: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { item, children } = ctx;
  const { ports } = item;
  const high = isHigh();
  const primary = item.id === 'primary-digester';
  const R = item.size[0] / 2;
  const [RC, RI] = [R - WALL.inside, R - WALL.concrete];
  const wall = d('digesterWallHeight');
  const place2 = (c: EquipmentItem) => ({ a: Math.atan2(c.position[2] - item.position[2], c.position[0] - item.position[0]), r: Math.hypot(c.position[2] - item.position[2], c.position[0] - item.position[0]), y: c.position[1] });
  const fitted = children.map(place2);
  const upHigh = children.filter((c) => c.position[1] > wall + 0.5);
  const onRoof = upHigh.filter((c) => place2(c).r < R - 2);
  const atRim = upHigh.length > onRoof.length;
  const rise = roofRise(item, onRoof, wall);
  const roofAt = (r: number): number => wall + rise * (1 - (r / R) ** 2);
  // Cut faces pass right through pipes, so it is easy to see where they enter: the gas outlet above the slurry, feed and overflow below. The secondary opens wider, on the north side: through its inlet and its gas outlet, with the outlet near the floor standing free
  const [cutFrom, cutTo] = primary ? [portAngle(ports.overflow!), portAngle(ports.feed!)] : [portAngle(ports.inlet!), portAngle(ports.gas!) + 2 * Math.PI];
  const cutMid = (cutFrom + cutTo) / 2;
  const service = primary ? 2.234 : 2;
  const [left, right] = [1, 0] as const; // cut faces as seen by the camera

  // ---- ground and floor
  k.add('floor', join(cyl(R + 0.55, 0.22, 'plinth'), put(cyl(R + 0.2, 0.12, 'concrete'), 0, 0.2)));
  const bank = (x: number, _y: number, z: number): number => 0.55 + 0.45 * Math.sin(Math.atan2(z, x) * 5 + 1) * Math.cos(Math.atan2(z, x) * 3);
  const settled = revolve([[RC, 0.75], [RC - 1.3, 0.42], [RC - 3.4, 0.02]], 'sand', { crease: 1.5, seg: high ? 48 : 24 });
  const sp = settled.getAttribute('position');
  for (let i = 0; i < sp.count; i++) sp.setY(i, 0.02 + (sp.getY(i) - 0.02) * bank(sp.getX(i), 0, sp.getZ(i)));
  k.add('floor', join(put(cyl(RC, 0.06, 'concreteDark'), 0, FLOOR - 0.05), put(settled, 0, FLOOR), put(cyl(3.4, 0.34, 'sand', 0.6, high ? 22 : 12), 0, FLOOR)), { role: 'inside' });
  k.label('floor', polar(0.7, RC * 0.42, FLOOR), k.edges('floor')[right]);
  k.label('floor', polar(cutMid, R + 0.4, 0.3));

  // ---- wall, insulation, cladding
  const clamps = high ? repeat(box(0.12, 0.16, 0.34, 'steelDark'), Array.from({ length: 40 }, (_, i) => { const a = (TURN * i) / 40; return [(R - 0.36) * Math.cos(a), wall + 0.02, (R - 0.36) * Math.sin(a), Math.PI / 2 - a] as const; })) : null;
  k.add('wall', join(put(wallRing(RI, wall - FLOOR, RI - RC, 'concrete'), 0, FLOOR), put(revolve([[R - 0.12, 0], [R - 0.12, 0.09], [RC + 0.1, 0.09], [RC + 0.1, 0]], 'galvanised'), 0, wall), clamps), { shell: true });
  k.section('wall', sheet([[RC, FLOOR], [RI, FLOOR], [RI, wall], [RC, wall]], mix('concrete', 'white', 0.25)));
  k.label('wall', [(RC + RI) / 2, wall * 0.4, 0], k.edges('wall')[right]);
  k.label('wall', polar(cutMid, RI, wall * 0.8));
  const [coat0, coat] = [FLOOR + 0.12, wall - 0.75];
  const ring = (y: number, out: number, h: number): Geo => put(revolve([[R - 0.08, 0], [R + out, 0.02], [R + out, h], [R - 0.08, h + 0.02]], 'tankBand'), 0, y);
  k.add('insulation', join(
    put(wallRing(R - 0.09, coat, R - 0.09 - RI - 0.01, 'insulation'), 0, coat0), put(ribbedSheet(R, coat, 'tank'), 0, coat0),
    ring(coat0 - 0.04, 0.04, 0.2), ring(coat0 + coat / 2 - 0.08, 0.02, 0.14), put(revolve([[R - 0.02, 0], [R + 0.07, 0], [R + 0.07, 0.22], [RI + 0.01, 0.36]], 'tankBand'), 0, coat0 + coat - 0.12),
    wrap(put(sign(item.tag ?? '', 1.5, 'machineDark'), 0, 6), R + 0.02, primary ? 0.78 : 0.9),
  ), { shell: true });
  k.section('insulation', join(sheet([[RI + 0.01, coat0], [R - 0.09, coat0], [R - 0.09, coat0 + coat], [RI + 0.01, coat0 + coat]], 'insulation'), sheet([[R - 0.09, coat0], [R + 0.02, coat0], [R + 0.02, coat0 + coat], [R - 0.09, coat0 + coat]], 'claddingDark')));
  k.label('insulation', [R - 0.15, wall * 0.35, 0], k.edges('insulation')[left]);
  for (const a of [0, 1.4, -1.4, Math.PI]) k.label('insulation', polar(cutMid + a, R, wall * 0.6)); // for a look from outside
  k.explode('insulation', [0, wall + 1.6, 0], 0.12);

  // ---- roof: one gas-tight membrane held up by the gas; its lining is paler
  const roof = k.add('membrane-roof', join(
    strappedDome(R - 0.12, rise, 'membrane', mix('membrane', 'tankBand', 0.7), 12),
    put(dome(R - 0.2, rise - 0.08, 'membraneInner', { steps: 5, seg: high ? 44 : 24 }), 0, -0.02), put(cyl(0.8, 0.14, 'tankBand', 0.7), 0, rise - 0.03),
  ), { role: 'moving', shell: true, at: [0, wall + 0.06, 0] });
  const skin = domeProfile(R - 0.12, rise);
  const roofCut = k.section('membrane-roof', sheet([...skin, ...[...skin].reverse().map(([r, y]) => [r, y - 0.16] as const)], 'tankBand'), { at: [0, wall + 0.06, 0] });
  k.label('membrane-roof', polar(cutMid + Math.PI, R * 0.35, roofAt(R * 0.35)));
  k.explode('membrane-roof', [0, wall + 5.5, 0]);
  if (onRoof.length) k.add('membrane-roof', join(...onRoof.map((c) => { const p = place2(c); return put(cyl(0.45, 0.4, 'tankBand', 0.34), p.r * Math.cos(p.a), p.y - 0.36, p.r * Math.sin(p.a)); })), { shell: true });

  // ---- gas space: a faint warm haze, so the room above the slurry reads as full of gas
  const haze = fading(MEDIA['off-gas'].colour as Paint, MAT.glass);
  haze.material.opacity = 0.3;
  const amber = mix(MEDIA['raw-biogas'].colour as Paint, 'white', 0.35);
  const under = domeProfile(RC - 0.06, rise - 0.35, wall - 0.05);
  k.add('gas-space', revolve([[RC - 0.06, 8.4], ...under], amber, { crease: 1.4, seg: high ? 48 : 24 }), { role: 'inside', shell: true, material: haze.material });
  k.section('gas-space', sheet([[0, 8.4], [RC - 0.06, 8.4], ...under], amber), { material: haze.material }).forEach((m, i) => { m.position.z = i ? 0.04 : -0.04; });
  k.label('gas-space', [RC * 0.62, wall + 0.5, 0], k.edges('gas-space')[left]);
  k.explode('gas-space', [0, 1, 0], 0.3);

  // ---- column with beams and net that catch the roof
  k.add('centre-post', join(put(cyl(0.45, wall - FLOOR - 0.1, 'concrete'), 0, FLOOR), put(cyl(1.1, 0.25, 'concrete'), 0, wall - 0.35)), { role: 'inside' });
  k.add('centre-post', join(
    // A beam that holds an agitator is drawn by the agitator as far as its mast, so the mast keeps its support in the opened part
    ...Array.from({ length: 12 }, (_, i) => (i * TURN) / 12).map((a) => { const held = fitted.find((p) => p.r > 5 && p.r < R - 2 && p.y < 1 && Math.cos(p.a - a) > 0.99); return beamAt(held?.a ?? a, held ? held.r + 0.4 : 0.9, RC + 0.05); }),
    ...(high ? [3.5, 6.5, 9.5, 12.5] : []).map((r) => put(revolve([[r, 0], [r + 0.09, 0]].reverse() as Array<[number, number]>, mix('timber', 'steelDark', 0.4), { seg: 48 }), 0, wall + 0.16 - r * 0.014)),
  ), { role: 'inside', shell: true });
  k.label('centre-post', [0, wall - 0.4, 0]);

  // ---- way up, service box at the roof edge, door, cables
  const deckY = wall - 1;
  const [d0, d1] = [service - 0.17, service + 0.17];
  const up = d1 - 0.028;
  k.add('walkway', join(
    revolve([[R + 0.02, deckY - 0.06], [R + 1.35, deckY - 0.06], [R + 1.35, deckY], [R + 0.02, deckY]], 'steel', { from: d0, sweep: d1 - d0, seg: 8 }),
    ...[0.08, 0.36, 0.64, 0.92].flatMap((t) => { const a = d0 + (d1 - d0) * t; return [bar(polar(a, R, deckY - 1.2), polar(a, R + 1.25, deckY - 0.1), 0.08, 0.08, 'galvanised'), bar(polar(a, R, deckY - 0.12), polar(a, R + 1.35, deckY - 0.12), 0.08, 0.1, 'galvanised')]; }),
    ringRail(R + 1.3, deckY, 'safety', d0, up - 0.026 - d0), handrail([polar(d0, R + 0.1, deckY), polar(d0, R + 1.3, deckY)]), handrail([polar(d1, R + 0.1, deckY), polar(d1, R + 1.3, deckY)]),
    outward(ladder(deckY), up, R + 1.46), ...[2.5, 5, 7.5].map((y) => bar(polar(up, R, y), polar(up, R + 1.44, y), 0.05, 0.05, 'safety')),
    // Stiff steel box on the wall: the relief valve and sensors stand on it, because a soft roof cannot carry them
    atRim && revolve([[R - 0.04, wall], [R - 0.04, wall + 0.75], [R - 1.95, wall + 0.75], [R - 1.95, wall + 0.1]], 'cladding', { from: d0, sweep: d1 - d0, seg: 8 }),
    ...(atRim ? [d0, d1] : []).map((a) => put(sheet([[R - 1.95, wall], [R - 0.04, wall], [R - 0.04, wall + 0.75], [R - 1.95, wall + 0.75]], 'cladding'), 0, 0, 0, 0, -a)),
  ), { shell: true });
  k.label('walkway', polar(service - 0.1, R + 1.3, deckY));
  if (atRim) {
    const a = service - 0.05;
    k.add('sight-glass', aim(join(cyl(0.29, 0.07, 'steel'), put(cyl(0.2, 0.05, 'window'), 0, 0.05), put(boltCircle(0.245, 0.07, 10, 0.018), 0, 0), put(bar([-0.26, 0.09, 0], [-0.26, 0.09, 0.02], 0.05, 0.05, 'steelDark'), 0, 0)), polar(a, 1, 0), polar(a, R - 0.04, wall + 0.4)), { shell: true });
    k.explode('sight-glass', polar(a, 0.9, 0), 0.4);
  }
  const door = primary ? 2.085 : cutTo; // in the secondary the cut runs through the door
  k.add('manhole', manhole(0.6, polar(door, R - 0.02, 1.45), polar(door, 1, 0)), { shell: true });
  k.explode('manhole', polar(door, 1.8, 0), 0.4);
  const probes = fitted.filter((p) => p.y < wall && p.r > R - 1);
  if (probes.length) {
    const angles = probes.map((p) => p.a);
    const [lo, hi] = [Math.min(...angles), Math.max(...angles) + 0.06];
    k.add('junction-box', join(...probes.map((p) => rod(polar(p.a + 0.012, R + 0.05, 1.2), polar(p.a + 0.012, R + 0.05, p.y), 0.03, 'steelDark', 6)),
      tube(Array.from({ length: 7 }, (_, i) => polar(lo + ((hi - lo) * i) / 6, R + 0.05, 1.2)), 0.03, 'steelDark', { seg: 6 }), outward(put(casing(0.6, 0.8, 0.22, 'cladding', 0.02), 0, 0, 0.1), hi, R, 0.8)), { shell: true });
  }
  const power = ports.power?.pos;
  if (power) k.add('junction-box', join(put(casing(0.7, 1, 0.3, 'cladding', 0.02), power[0], 0.22, power[2] - 0.05), rod(polar(portAngle(ports.power!), R + 0.06, 1), polar(portAngle(ports.power!), R + 0.06, wall - 0.4), 0.04, 'steelDark', 6)), { shell: true });

  // ---- pipes
  const names: Record<string, string> = { feed: 'feed-pipe', overflow: 'overflow-pipe', inlet: 'inlet-pipe', out: 'outlet-pipe', gas: 'gas-outlet', air: 'air-inlet' };
  const mouths: Record<string, Vec3> = {};
  for (const [key, p] of Object.entries(ports)) {
    const name = names[key];
    if (!name) continue;
    const a = portAngle(p);
    const r = pipeRadius(ctx.lines[key]?.dn ?? 100);
    // Overflow and inlet dip under the surface; feed and outlet lie low; gas and air end just inside, under the roof
    const dips = key === 'overflow' || key === 'inlet';
    const end = (mouths[key] = dips ? polar(a, RC - 0.85, p.pos[1] - 1.5) : polar(a, key === 'feed' ? RC - 2.6 : RC - 0.5, p.pos[1]));
    k.lead(name, key, dips ? [polar(a, RC - 0.85, p.pos[1]), end] : [polar(a, RC - 0.1, p.pos[1]), end]);
    k.add(name, join(aim(cyl(r + 0.2, 0.07, 'steelDark'), p.dir, [p.pos[0] - p.dir[0] * 0.05, p.pos[1], p.pos[2] - p.dir[2] * 0.05]), aim(revolve(name === 'gas-outlet' && !primary ? [[r, 0], [r * 4, r * 3]] : [[r, 0], [r * 1.7, r * 1.8]], name === 'gas-outlet' && !primary ? tone('raw-biogas', 0.1) : 'steel'), dips ? [0, -1, 0] : polar(a + Math.PI, 1, 0), end)), { material: MAT.shell });
  }
  if (ports.feed) k.label('feed-pipe', ports.feed.pos);
  if (ports.overflow) {
    k.label('overflow-pipe', [RC - 0.85, ports.overflow.pos[1] + 0.1, 0]);
    // Box on the outside with a lid, where a blocked overflow can be reached and rinsed
    k.add('overflow-pipe', join(put(wallBox(1.1, 1.7, 1.2), R + 0.57, 7.6), put(box(1.24, 0.07, 1.34, 'steelDark'), R + 0.57, 9.3), bar([R, 6.9, 0], [R + 0.9, 7.6, 0], 0.1, 0.1, 'galvanised')), { shell: true });
  }
  k.label('gas-outlet', primary ? mouths.gas! : polar(portAngle(ports.gas!), RC - 0.75, wall - 0.35));
  if (ports.inlet) k.label('inlet-pipe', [mouths.inlet![0], ports.inlet.pos[1] + 0.1, 0]);
  if (ports.out) k.label('outlet-pipe', mouths.out!);
  if (!primary) { k.label('manhole', [R + 0.05, 1.7, 0], k.edges('manhole')[left]); }
  const plug = k.add('gas-outlet', join(...[[0, 0, 0, 0.4], [0.35, -0.15, 0.1, 0.3], [-0.32, -0.12, -0.05, 0.33], [0.05, -0.3, -0.3, 0.3], [-0.1, 0.22, 0.2, 0.26]].map(([x, y, z, r]) => put(ball(r!, 'foam', 12), x, y, z))), { role: 'inside', at: mouths.gas! });

  // ---- slurry with foam, floating fibre and crust
  const sour = fading('sour', MAT.shell);
  const slurry = k.liquid('slurry', RC + 0.005, 'slurryTop', FLOOR, sour.material);
  k.label('slurry', [RC * 0.55, 5.6, 0], k.edges('slurry')[right]);
  // Scale on the cut wall: normal, alarm, and where the feed pump is stopped. The normal line runs across the slurry, so a high level shows;
  // the pointer rides on the surface
  if (primary) k.section('slurry', join(...([['digesterLiquidDepth', 'lampGreen', RC], ['levelAlarm', 'lampAmber', 1.7], ['levelTrip', 'lampRed', 1.7]] as const).map(([key, paint, l]) => put(box(l, 0.09, 0.03, paint), RC - l / 2, d(key) - 0.045)), put(box(0.14, 1.5, 0.04, 'white'), RC + 0.12, 9.2)));
  const extra = primary ? k.section('slurry', sheet([[0, 0], [RC, 0], [RC, 1], [0, 1]], mix('slurryTop', 'lampAmber', 0.4))) : [];
  const pointers = primary ? k.section('slurry', sheet([[RC - 0.1, 0], [RC + 0.42, 0.24], [RC + 0.42, -0.24]], 'steelDark')) : [];
  // What stops the overflow in a blockage: matted fibre in the mouth of the pipe and in the box outside
  const clog = ports.overflow ? k.add('overflow-pipe', join(...[[0, 0, 0, 0.45], [-0.36, -0.3, 0.1, 0.38], [0.34, -0.28, 0.05, 0.35], [0, -0.58, 0, 0.36]].map(([x, y, z, r]) => put(ball(r!, y ? 'crust' : 'fibre', 10), x, y, z))), { role: 'inside', at: mouths.overflow! }) : null;
  const froth = pond(RC - 0.04, 'foam', 1.6);
  const lumps = (x: number, z: number): number => 0.5 * Math.sin(x * 1.1 + 2 * Math.sin(z * 0.6)) + 0.5 * Math.cos(z * 1.3 - 1.5 * Math.sin(x * 0.5));
  const fp = froth.getAttribute('position');
  for (let i = 0; i < fp.count; i++) fp.setY(i, 0.15 * lumps(fp.getX(i), fp.getZ(i)));
  froth.computeVertexNormals();
  const foamTop = k.add('slurry', shade(froth, mix('foam', 'slurryTop', 0.25), 'foam', (_x, y) => clamp(0.5 + y * 4)), { role: 'inside', shell: true });
  const foamCut = k.section('slurry', shade(sheet([[0, 0], [RC, 0], [RC, 1], [0, 1]], 'foam'), mix('foam', 'slurryTop', 0.3), 'foam', (_x, y) => y));
  const crustCut = k.section('slurry', sheet([[0.5, -1], [RC - 0.05, -1], [RC - 0.05, 0.4], [0.5, 0.4]], 'crust'));
  const PLATES = high ? 110 : 60;
  const fibre = k.add('slurry', revolve([[1, 0], [0.88, 1], [0, 1]], 'white', { seg: 7 }), { role: 'inside', shell: true, count: PLATES }) as THREE.InstancedMesh;
  for (let i = 0; i < PLATES; i++) fibre.setColorAt(i, colourOf(mix('crust', 'straw', 0.45 * chance(i, 5))));

  // ---- on the cut faces: bubbles that rise and join the gas, fibres that drift round, feed coming in, slurry going out
  const [BUBBLES, STREAKS, GOING] = high ? [60, 34, 12] : [30, 16, 8];
  const drift = k.section('slurry', drop('white'), { count: BUBBLES + STREAKS + GOING, material: MAT.solid }) as THREE.InstancedMesh[];
  const [bubble, gasDot, fresh] = [colourOf(mix('slurryTop', 'white', 0.5)), colourOf(mix(MEDIA['raw-biogas'].colour as Paint, 'white', 0.5)), colourOf(mix(MEDIA['feed-solids'].colour as Paint, 'white', 0.15))];
  const strands = (['grass', 'straw', 'fibre'] as const).map((p) => colourOf(mix(p, 'slurryTop', 0.35)));
  for (const m of drift) for (let i = 0; i < BUBBLES + STREAKS + GOING; i++) m.setColorAt(i, i < BUBBLES ? bubble : i < BUBBLES + STREAKS ? strands[i % 3]! : fresh);
  const [toLevel, toFoam, toCrust, toSour, toCO2, toPressure, toGas, toStir, toFeed, toOver, toClog] = Array.from({ length: 11 }, () => follower(1.2));
  // Second tank: slurry from the first one sinks away from the inlet, and digestate is drawn off near the floor
  const passing = primary ? [] : ([
    ['rawGasSecondary', stream(k, 'gas-outlet', [polar(portAngle(ports.gas!) - 0.3, RC - 6, wall + 0.6), polar(portAngle(ports.gas!), RC - 2.5, wall - 0.3), mouths.gas!], { count: 26, size: 0.13, from: tone('raw-biogas', 0.5), to: tone('raw-biogas', 0.1), spread: 0.8, bend: 1.5, speed: 0.6 })],
    ['transfer', stream(k, 'inlet-pipe', [mouths.inlet!, polar(Math.PI, RC - 1.2, 5.4), polar(Math.PI + 0.25, RC - 6, 3.6)], { count: 26, size: 0.17, from: mix('slurryTop', 'white', 0.3), to: 'slurryTop', spread: 0.7, bend: 1.5, speed: 0.6 })],
    ['digestate', stream(k, 'outlet-pipe', [polar(-1.35, RC - 7, 1.9), polar(-Math.PI / 2, RC - 3, 1.05), mouths.out!], { count: 26, size: 0.15, from: 'slurryTop', to: tone('digestate', 0.3), spread: 0.8, bend: 1, speed: 0.6 })],
  ] as const);
  const travel = { rise: 0, stir: 0, feed: 0, over: 0 };

  /** Is this cut face the one that passes through the pipe at angle a? */
  const faces = (i: number, a: number): boolean => Math.abs(Math.sin((-k.edges('slurry')[i]!.rotation.y - a) / 2)) < 0.02;
  return k.finish({
    cutFacing: cutMid, cutAngle: cutTo - cutFrom, labelAnchor: [0, wall + rise + 1, 0],
    shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: R, h: wall }, { kind: 'ball', x: 0, y: wall + rise - (R * R + rise * rise) / (2 * rise), z: 0, r: (R * R + rise * rise) / (2 * rise), minY: wall }],
    dispose: () => { haze.material.dispose(); sour.material.dispose(); },
    update: (f) => {
      const { state, readings, flows } = f.sim;
      const { dt } = f;
      const tank = primary ? state.d1 : state.d2;
      const level = toLevel!(Math.min(wall - 0.2, readings[primary ? 'primaryLevel' : 'secondaryLevel']), dt);
      const foam = toFoam!(primary ? state.foam : 0.04, dt);
      const crust = toCrust!(tank.crust, dt);
      const stir = toStir!(tank.mixing, dt);
      const gas = toGas!(flows[primary ? 'rawGasPrimary' : 'rawGasSecondary'].fraction, dt);
      const feeding = toFeed!(flows.slurry.fraction, dt);
      const leaving = toOver!(flows.transfer.fraction, dt);
      sour.amount.value = 0.8 * toSour!(clamp((tank.ratio - 0.35) / 1.2), dt);
      haze.amount.value = toCO2!(clamp(((primary ? readings.primaryGasCO2 : readings.rawCO2) - 45) / 20), dt);
      roof.scale.y = 1 + 0.012 * toPressure!(clamp(tank.pressure - 17, -20, 10), dt);
      for (const m of roofCut) m.scale.y = roof.scale.y;
      if (!f.inside) return;

      for (const [flow, run] of passing) run(flows[flow].fraction, f);
      slurry(level, f);
      // The usual thin film of bubbles is not worth showing: foam appears once there is clearly more of it
      foamTop.position.y = level + foam - 0.14 - 0.45 * clamp(1.6 - foam * 4);
      foamTop.rotation.y -= dt * 0.03 * stir;
      // Slurry above the normal line has its own tone
      extra.forEach((m, i) => { m.position.set(0, d('digesterLiquidDepth') + 0.1, i ? -0.02 : 0.02); m.scale.y = Math.max(0.001, level - d('digesterLiquidDepth') - 0.1); });
      pointers.forEach((m, i) => { m.position.set(0, level, i ? -0.06 : 0.06); });
      clog?.scale.setScalar(Math.max(0.001, toClog!(1 - (f.sim.valves['v-transfer'] ?? 1), dt)));
      for (const m of foamCut) { m.position.y = level; m.scale.y = Math.max(0.001, foam * clamp(foam * 4 - 0.6)); }
      for (const m of crustCut) { m.position.y = level; m.scale.y = 0.001 + 0.45 * crust; m.position.z = m === crustCut[0] ? 0.02 : -0.02; }
      plug.scale.setScalar(Math.max(0.001, clamp((level + foam - wall + 0.45) / 0.5)));

      travel.stir += dt * stir;
      travel.rise += dt * (0.35 + 0.35 * Math.min(1, gas));
      travel.feed += dt * markerSpeed(feeding);
      travel.over += dt * markerSpeed(leaving);
      // Loose fibre; without stirring it spreads into plates that close up to a crust
      for (let i = 0; i < PLATES; i++) {
        const r = Math.sqrt(0.004 + 0.92 * ((i + 0.5) / PLATES)) * (RC - 0.6);
        const a = i * 2.39996 + (travel.stir * 0.5) / (4 + r);
        const grown = clamp(crust * 1.5 - 0.5 * chance(i, 2));
        const s = 0.05 + 0.07 * chance(i, 3) + grown * (1.5 + 0.9 * chance(i, 4));
        lay(fibre, i, r * Math.cos(a), level + 0.02 + foam * 0.3 * (1 - grown), r * Math.sin(a), Math.min(s, RC - 0.05 - r + 0.3), 0.05 + 0.24 * grown * (0.7 + 0.5 * chance(i, 6)), a + 6 * chance(i, 7));
      }
      fibre.instanceMatrix.needsUpdate = true;
      drift.forEach((m, e) => {
        const front = (e ? -1 : 1) * 0.07;
        const active = BUBBLES * Math.min(1.25, gas * gas) * (primary ? 1 : 0.4); // most of the gas is made in the first tank
        for (let i = 0; i < BUBBLES; i++) {
          const s = i + e * 100;
          const r = 0.9 + (RC - 1.8) * chance(s, 1);
          const top = Math.min(roofAt(r) - 0.7, wall + rise * 0.8);
          const y = FLOOR + 0.3 + (chance(s, 2) * 60 + travel.rise * (0.8 + 0.5 * chance(s, 3))) % (top - FLOOR - 0.3);
          const surface = level + foam;
          const out = y > surface;
          const w = (0.1 + 0.1 * chance(s, 4)) * clamp(active - i) * (out ? 1.25 * Math.sqrt(clamp((top - y) / (top - surface))) : 0.6 + (0.4 * y) / level) * Math.min(1, (y - FLOOR) * 1.2);
          place(m, i, r + 0.12 * Math.sin(y * 1.7 + s), y, front, w);
          m.setColorAt(i, out ? gasDot : bubble);
        }
        for (let i = 0; i < STREAKS; i++) {
          const s = i + e * 100;
          const size = 0.25 + 0.72 * chance(s, 5);
          const q = TURN * chance(s, 6) + (travel.stir * 0.075) / (0.4 + size);
          const soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.75; // rounder corners fill the face better than an ellipse
          const [cx, cy, a, b] = [RC * 0.52, (level + FLOOR) / 2, RC * 0.43 * size, (level - FLOOR) * 0.43 * size];
          // Up at the warm wall, inward along the top, down at the column
          const [vx, vy] = [-a * Math.sin(q), b * Math.cos(q)];
          const v = Math.hypot(vx, vy) || 1;
          place(m, BUBBLES + i, cx + a * soft(Math.cos(q)), cy + b * soft(Math.sin(q)), front, 0.035 + 0.02 * chance(s, 8), 0.16 + 0.22 * chance(s, 7), vx / v, vy / v);
        }
        const [incoming, outgoing] = primary ? [faces(e, cutTo), faces(e, cutFrom)] : [false, false];
        for (let i = 0; i < GOING; i++) {
          const u = (i / GOING + (incoming ? travel.feed : travel.over) * 0.16) % 1;
          const side = chance(i, 9) - 0.5;
          if (incoming) place(m, BUBBLES + STREAKS + i, RC - 2.9 - 5.5 * u, ports.feed!.pos[1] + 1.6 * u * u + side * (0.15 + 2.2 * u), front, clamp(feeding * 2) * 0.24 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.12)) ** 0.7);
          else if (outgoing) place(m, BUBBLES + STREAKS + i, RC - 0.85 - (1 - u) ** 1.5 * 3.4, ports.overflow!.pos[1] - 1.7 - (1 - u) * (0.7 - side * 3), front, clamp(leaving * 2) * 0.13 * Math.min(1, u * 5, (1 - u) * 8 + 0.3));
          else place(m, BUBBLES + STREAKS + i, 0, 0, 0, 0);
        }
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor!.needsUpdate = true;
      });
    },
  });
};
/** Same pace as the markers on the pipes outside. */
const markerSpeed = (fraction: number): number => markerStep(fraction, 1);
/** Open-topped sheet metal box standing on y = 0. */
const wallBox = (w: number, h: number, d: number): Geo =>
  join(...[-1, 1].flatMap((s) => [put(box(w, h, 0.04, 'cladding'), 0, 0, (s * d) / 2), put(box(0.04, h, d, 'cladding'), (s * w) / 2)]), box(w, 0.04, d, 'cladding'));

/** Submersible agitator on a mast. Sits inside a digester, so it only shows when the digester is open. */
export const agitator: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const tank = getItem(ctx.item.parentId!);
  const a = Math.atan2(ctx.item.position[2] - tank.position[2], ctx.item.position[0] - tank.position[0]);
  // Inner frame: x = the way the slurry is pushed, along the wall, the same way round for all
  const frame = new THREE.Group();
  frame.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
  k.group.add(frame);
  k.root = frame;
  const h = ctx.item.size[1];
  // The one beside the overflow works near the surface, to pull floating fibre down
  const [y, z] = [ctx.item.id === 'agitator-p3' ? 7.3 : 3.6, 0.42];
  k.add('mast-foot', join(box(0.7, 0.05, 0.7, 'steelDark'), put(boltCircle(0.42, 0.05, 4, 0.03), 0, 0, 0, 0, Math.PI / 4), ...[0, 1, 2, 3].map((i) => bar([0, 0.42, 0], polar((i * Math.PI) / 2, 0.3, 0.05), 0.03, 0.05, 'steelDark'))));
  k.add('mast', join(put(box(0.16, h - 0.1, 0.16, 'stainless'), 0, 0.05), ...[-1, 1].map((s) => put(box(0.03, h - 0.6, 0.05, 'steel'), s * 0.095, 0.4)), put(box(0.24, 0.06, 0.24, 'steelDark'), 0, h - 0.05)));
  // Clamped to a roof beam
  const r = Math.hypot(ctx.item.position[0] - tank.position[0], ctx.item.position[2] - tank.position[2]);
  const high = d('digesterWallHeight') - 0.12 - ctx.item.position[1];
  k.add('mast', join(put(beamAt(a, 0.9, r + 0.4), -r * Math.cos(a), -ctx.item.position[1], -r * Math.sin(a)), ...[-1, 1].map((s) => outward(box(0.44, 0.34, 0.04, 'steelDark'), a, s * 0.13, high - 0.17))), { to: k.group });
  // Sleeve that slides on the mast, wire rope, and the hand winch that lifts it
  k.add('carriage', join(put(casing(0.36, 0.7, 0.36, 'machine', 0.03), 0, y - 0.35), put(box(0.24, 0.3, z - 0.1, 'machine'), 0, y - 0.15, z / 2), ...[-0.28, 0.28].map((v) => put(disc(0.07, 0.4, 'steelDark'), -0.2, y + v, 0.2)),
    rod([0.02, y + 0.35, 0.2], [0.02, h - 0.35, 0.2], 0.014, 'steelDark', 5), bar([0, h - 0.3, -0.05], [0, h - 0.3, 0.26], 0.1, 0.08, 'steel'), put(disc(0.09, 0.05, 'steelDark'), -0.005, h - 0.3, 0.2),
    put(disc(0.13, 0.3, 'safety'), -0.15, h - 1.5, 0.2), put(casing(0.42, 0.34, 0.1, 'machineDark', 0.02), 0, h - 1.68, 0.12), rod([0.15, h - 1.5, 0.2], [0.26, h - 1.5, 0.2], 0.02, 'steel', 6), rod([0.26, h - 1.5, 0.2], [0.26, h - 1.2, 0.2], 0.02, 'steel', 6)));
  k.add('motor', join(put(revolve([[0, -0.86], [0.16, -0.84], [0.25, -0.72], [0.26, -0.55], [0.26, 0], [0, 0]], 'machineDark', { crease: 0.9 }), -0.02, y, z, 0, 0, -Math.PI / 2),
    ...[-0.62, -0.42, -0.22].map((x) => put(disc(0.275, 0.05, 'machine'), x, y, z)), put(cyl(0.05, 0.12, 'steelDark'), -0.6, y + 0.24, z)));
  k.add('gearbox', put(revolve([[0, 0], [0.29, 0], [0.29, 0.06], [0.25, 0.08], [0.21, 0.3], [0.14, 0.42], [0, 0.42]], 'machine', { crease: 0.9 }), 0, y, z, 0, 0, -Math.PI / 2));
  k.add('cable', tube([[-0.6, y + 0.34, z], [-0.62, y + 0.6, z - 0.05], [-0.42, y + 1.0, 0.2], [-0.15, y + 1.5, 0.08], [-0.13, y + 2.4, 0.02], [-0.13, h - 0.5, 0.02], [-0.3, h - 0.2, 0], [-0.7, h - 0.25, 0]], 0.03, 'rubber', { seg: 6 }));
  const prop = k.add('propeller', propeller(0.95, 3, 'safety'), { role: 'moving', at: [0.56, y, z] });
  k.explode('propeller', [1.5, 0, 0]);
  k.explode('gearbox', [0.75, 0, 0], 0.15);
  k.explode('motor', [-0.7, 0, 0], 0.15);
  k.explode('carriage', [0, 0, -0.9], 0.3);
  k.explode('cable', [-0.9, 0.5, 0], 0.3);
  for (const [key, at] of Object.entries({ 'mast-foot': [0.2, 0.2, 0.2], mast: [0, 1.7, 0.1], carriage: [0, y + 0.3, 0.1], motor: [-0.5, y + 0.2, z], gearbox: [0.15, y + 0.2, z], cable: [-0.13, y + 1.7, 0.05] } as const)) k.label(key, at);
  k.label('propeller', [0.56, y - 0.75, z]);
  // The stream it makes, in the open part of the cutaway where there is no slurry to show it
  const N = isHigh() ? 16 : 8;
  const stream = k.add('propeller', drop(mix('slurryTop', 'white', 0.2)), { role: 'inside', count: N }) as THREE.InstancedMesh;
  let gone = 0;
  return k.finish({
    enclosed: true, labelAnchor: [0, y + 1.5, 0],
    shapes: [{ kind: 'cyl', x: 0, y: y - 3.3, z: 0, r: 0.25, h: 6 }, { kind: 'box', x: 0, y, z: 0, hx: 1, hy: 0.95, hz: 1 }],
    update: (f) => {
      if (!f.inside) return;
      prop.rotation.x -= f.dt * f.speed * SPIN.medium * 0.6;
      gone += f.dt * f.speed * 0.22;
      for (let i = 0; i < N; i++) {
        const u = (chance(i, 1) + gone) % 1;
        const turn = TURN * chance(i, 2) - u * 1.5;
        const r = (0.25 + 0.6 * chance(i, 3)) * (1 + 0.5 * u);
        place(stream, i, 0.9 + 3.6 * u, y + r * Math.cos(turn), z + r * Math.sin(turn), 0.07 * clamp(f.speed * 3) * Math.sin(Math.PI * u) ** 0.5, 0.28 * Math.sin(Math.PI * u) ** 0.5, 1, 0, 0);
      }
      stream.instanceMatrix.needsUpdate = true;
    },
  });
};

/** Rings of hot water pipe round the inside of the tank wall, all fed by one upright pipe and drained by another. */
export const heatingCoil: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = getItem(ctx.item.parentId!).size[0] / 2;
  const r = R - WALL.inside - 0.45;
  const heights = [0.85, 1.25, 1.75, 2.2, 2.65]; // a gap at 1.5, where the feed pipe passes
  const thick = 0.075;
  const [hot, cool]: [Paint, Paint] = [MEDIA['hot-water-supply'].colour as Paint, MEDIA['hot-water-return'].colour as Paint];
  const [from, to] = [portAngle(ctx.item.ports.in!), portAngle(ctx.item.ports.out!)];
  const way = Math.sign(from - to);
  const sweep = TURN - Math.abs(from - to);
  /** How far along its ring the water is, 0..1 */
  const along = (x: number, _y: number, z: number): number => (((way * (Math.atan2(z, x) - from)) % TURN) + TURN) % TURN / sweep;
  const warm = fading(mix('steel', 'steelDark', 0.4), MAT.solid);
  const seg = isHigh() ? 56 : 30;
  const rings = join(...heights.map((y) => put(hoop(r, thick, hot, { from: way > 0 ? from : to, sweep, seg }), 0, y - thick)));
  k.add('pipe-rings', shade(rings, hot, cool, (x, y, z) => clamp(along(x, y, z) > 1.01 ? 0 : along(x, y, z))), { role: 'inside', material: warm.material });
  k.label('pipe-rings', polar(from + way * 0.09, r, heights[3]!));
  k.explode('pipe-rings', [0, 3.4, 0]);
  const count = isHigh() ? 20 : 12;
  k.add('wall-brackets', join(...Array.from({ length: count }, (_, i) => {
    const a = from + way * (0.16 + (i * (sweep - 0.32)) / (count - 1));
    return join(rod(polar(a, r + 0.16, FLOOR), polar(a, r + 0.16, 2.95), 0.04, 'steelDark', 6), ...heights.map((y) => bar(polar(a, r - 0.02, y - thick - 0.02), polar(a, r + 0.18, y - thick - 0.02), 0.06, 0.03, 'steelDark')), bar(polar(a, r + 0.16, 2.9), polar(a, r + 0.44, 2.9), 0.05, 0.05, 'steelDark'));
  })), { role: 'inside' });
  k.label('wall-brackets', polar(from + way * 0.16, r + 0.16, 2.95));
  const header = (key: string, port: string, a: number, paint: Paint) => {
    const p = ctx.item.ports[port]!;
    const foot = polar(a, r, p.pos[1]);
    k.lead(key, port, [[p.pos[0], p.pos[1], foot[2]], foot], paint);
    k.add(key, rod(polar(a, r, heights[0]!), polar(a, r, heights[4]! + 0.15), thick * 1.35, paint), { role: 'inside', material: warm.material });
    k.label(key, polar(a, r, heights[4]! + 0.15));
    k.add('wall-sleeves', aim(join(put(cyl(0.2, WALL.inside + 0.1, 'galvanised'), 0, -WALL.inside), put(cyl(0.3, 0.05, 'steelDark'), 0, 0.02)), p.dir, [p.pos[0], p.pos[1], p.pos[2] - 0.12]));
  };
  header('supply-pipe', 'in', from, hot);
  header('return-pipe', 'out', to, cool);
  k.label('wall-sleeves', [ctx.item.ports.out!.pos[0], 1.4, ctx.item.ports.out!.pos[2]]);
  // Pale collars that travel along the rings with the water
  const PER = isHigh() ? 14 : 8;
  const collar = revolve([[thick * 1.3, -1], [thick * 1.75, -0.6], [thick * 1.3, 1]], 'white', { seg: 6 });
  const pulses = k.add('pipe-rings', collar, { role: 'inside', count: PER * heights.length, material: warm.material }) as THREE.InstancedMesh;
  const cooling = follower(0.8);
  let gone = 0;
  const [a, b] = [ctx.item.ports.in!.pos, ctx.item.ports.out!.pos];
  const m: Vec3 = [(a[0] + b[0]) / 2, 1.2, (a[2] + b[2]) / 2];
  return k.finish({
    through: true, ...(ctx.item.parentId === 'secondary-digester' ? { side: Math.max(from, to) + 0.2 } : {}), labelAnchor: polar(from + way * 0.3, r, 3.2), shapes: [{ kind: 'box', x: m[0], y: 1.6, z: m[2], hx: 1.5, hy: 1.2, hz: 1.5 }],
    dispose: () => warm.material.dispose(),
    update: (f) => {
      const flow = f.sim.flows[ctx.lines.in!.connection.flowKey].fraction;
      // Slow flow is still hot water; only without the pump do the pipes go cold
      warm.amount.value = cooling(f.sim.machines['hot-water-pump']!.running ? 0 : 0.9, f.dt);
      if (!f.inside) return;
      gone = (gone + markerStep(flow, f.dt) / (r * sweep / PER)) % 1;
      heights.forEach((y, j) => {
        for (let i = 0; i < PER; i++) {
          const u = (i + (gone + j * 0.37) % 1) / PER;
          const q = from + way * u * sweep;
          const w = Math.min(1, u * 40, (1 - u) * 40);
          place(pulses, j * PER + i, r * Math.cos(q), y, r * Math.sin(q), w, 0.16 * w, -way * Math.sin(q), 0, way * Math.cos(q));
        }
      });
      pulses.instanceMatrix.needsUpdate = true;
    },
  });
};
