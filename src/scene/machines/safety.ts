/** Safety and utilities: flare, buildings, panels, fire water, detectors, stop buttons. Part keys match src/data/content/explain/safety.ts. */
import * as THREE from 'three';
import { d } from '../../data/design';
import { SITE, getItem } from '../../data/equipment';
import type { Vec3 } from '../../data/equipment';
import { tr } from '../../data/i18n';
import { MEDIA } from '../../data/media';
import type { Sim } from '../../sim';
import {
  MAT, axialFan, ball, bar, boltCircle, box, casing, checkValve, chance, colourOf, coneRoof, cyl, drop, flatTank, follower, gauge, guard, handwheel, hollow, hoop, isHigh, join, ladder, lamp, louvre, mix, motor,
  pipeRadius, pipeRun, place, plinth, polar, post, prism, put, repeat, revolve, rod, runner, sheet, sign, skid, tube, volute, voluteExit, wrap,
} from '../parts';
import type { Geo, Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';
import { roundCorners } from '../core/route';

const TURN = Math.PI * 2;
const [LOW, HIGH] = [d('gasAlarmLow'), d('gasAlarmHigh')];
/** Cut edge of walls and castings */
const CUT = mix('wall', 'white', 0.4);
/** Two looks of one lamp; show the one that applies. Steady, never flashing */
function signal(k: Kit, key: string, make: (paint: Paint) => Geo, a: Paint, b: Paint, role: 'moving' | 'inside' = 'moving'): (second: boolean) => void {
  const pair = [k.add(key, make(a), { role }), k.add(key, make(b), { role })];
  pair[1]!.visible = false;
  return (second) => { pair[0]!.visible = !second; pair[1]!.visible = second; };
}

/** Enclosed flare: a tall open-topped shroud with the burner inside, so little of the flame shows. */
export const flare: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const h = ctx.item.size[1];
  const [R, foot, deck] = [0.76, 1.5, 2.4]; // shroud radius, its lower edge, height of the burner
  const high = isHigh();
  k.add('base', join(put(box(2.4, 0.2, 2.4, 'plinth'), 0, 0), ...[0.785, 2.356, 3.927, 5.498].map((a) => join(rod(polar(a, R - 0.05, 0.2), polar(a, R - 0.05, foot + 0.1), 0.06, 'steelDark', 8), put(box(0.26, 0.03, 0.26, 'steel'), ...polar(a, R - 0.05, 0.2)))), put(hoop(R - 0.05, 0.03, 'steelDark'), 0, 0.75)));
  k.label('base', [0.9, 0.2, 1.0]);
  // Openings all round the foot of the shroud, then plain steel up to the top
  const n = high ? 14 : 8;
  k.add('air-inlets', join(...Array.from({ length: n }, (_, i) => put(put(louvre(0.24, 0.5), 0, 0, R - 0.03), 0, foot, 0, 0, (i * TURN) / n, 0)), put(hoop(R, 0.025, 'steelDark'), 0, foot - 0.02)), { shell: true });
  k.label('air-inlets', polar(0.8 + 1.15, R, foot + 0.25)); k.label('air-inlets', polar(0.8, R, foot + 0.25));
  k.add('shroud', join(put(revolve([[R, 0], [R, h - foot - 0.55]], 'galvanised'), 0, foot + 0.55), ...[foot + 0.5, 3.8, 5.9, h - 0.12].map((y) => put(revolve([[R, 0], [R + 0.05, 0], [R + 0.05, 0.1], [R, 0.1]], 'steelDark'), 0, y)),
    wrap(put(sign(ctx.item.tag ?? '', 0.42, 'machineDark'), 0, 4.6), R + 0.02, 1.0)), { shell: true });
  k.add('lining', put(revolve([[R - 0.02, 0], [R - 0.02, h - foot - 0.7], [R - 0.12, h - foot - 0.7], [R - 0.12, 0], [R - 0.02, 0]], mix('insulation', 'concrete', 0.55)), 0, foot + 0.6), { role: 'inside', shell: true });
  k.section('lining', sheet([[R - 0.12, foot + 0.6], [R - 0.02, foot + 0.6], [R - 0.02, h - 0.1], [R - 0.12, h - 0.1]], mix('insulation', 'white', 0.45)));
  k.label('lining', [R - 0.07, 5.2, 0], k.edges('lining')[1]); k.label('shroud', polar(0.8 + 1.25, R, 6.6)); k.label('shroud', polar(0.8, R, 6.6));
  k.lead('gas-pipe', 'in', [[0, 1.2, 0], [0, deck - 0.05, 0]]);
  k.add('burner', join(put(revolve([[0, 0], [0.2, 0], [0.42, 0.1], [0.42, 0.16], [0, 0.16]], 'steelDark'), 0, deck - 0.1), ...[0.14, 0.32].flatMap((r, j) => Array.from({ length: j ? 10 : 5 }, (_, i) => put(cyl(0.035, 0.14, 'steel', 0.045), ...polar((i * TURN) / (j ? 10 : 5), r, deck + 0.06))))), { role: 'inside' });
  k.label('burner', polar(0.8, 0.42, deck));
  // The pilot has its own thin pipe that branches off the gas line, with spark and flame sensor beside it
  const tip: Vec3 = [0.44, deck + 0.24, 0.2];
  k.add('pilot', join(rod([-0.62, 1.2, 0], [-0.62, 0.95, 0], 0.02, 'brass', 8), tube([[-0.62, 0.95, 0], [-0.55, 0.92, 0.5], [0.3, 0.92, 0.55], [0.44, 1.0, 0.3], [0.44, deck + 0.1, 0.2]], 0.02, 'brass', { seg: 8 }), put(cyl(0.035, 0.16, 'brass', 0.05), tip[0], tip[1] - 0.16, tip[2])));
  k.label('pilot', [tip[0], tip[1] - 0.05, tip[2]]);
  k.add('igniter', join(put(casing(0.34, 0.46, 0.22, 'claddingDark', 0.02), 1.02, 0.55, 0.5), put(box(0.08, 0.6, 0.08, 'steelDark'), 1.02, 0.2, 0.5), tube([[0.95, 1.0, 0.5], [0.9, 1.3, 0.45], [0.6, 1.45, 0.32], [0.53, 1.6, 0.27], [0.53, tip[1], 0.24]], 0.012, 'rubber', { seg: 6 }), rod([0.53, tip[1], 0.24], [0.47, tip[1] + 0.05, 0.21], 0.01, 'stainless', 6)));
  k.label('igniter', [1.02, 1.0, 0.6]);
  const eye = polar(-0.42, R + 0.06, deck + 0.75);
  k.add('flame-sensor', join(rod(polar(-0.42, R - 0.15, deck + 0.7), polar(-0.42, R + 0.3, deck + 0.85), 0.045, 'steel'), rod(polar(-0.42, R + 0.22, deck + 0.82), polar(-0.42, R + 0.46, deck + 0.9), 0.075, 'safety')));
  const seen = signal(k, 'flame-sensor', (p) => put(ball(0.06, p, 12), ...polar(-0.42, R + 0.34, deck + 0.98)), 'lampGreen', 'lampRed');
  k.label('flame-sensor', [eye[0] + 0.25, eye[1] + 0.15, eye[2] - 0.1]);
  k.explode('shroud', [-1.9, 0, -2.3]); k.explode('lining', [1.6, 0, -2.6]); k.explode('air-inlets', [0, -0.95, 0], 0.4); k.explode('igniter', [0.7, 0, 0.4]); k.explode('flame-sensor', [0.9, 0, -0.35]);
  const fire = [0xd08a4a, 0xe0b36a].map((color, i) => new THREE.MeshLambertMaterial({ name: i ? 'flame-core' : 'flame', color, emissive: i ? 0x7a5420 : 0x6b3a16, transparent: true, opacity: i ? 0.8 : 0.72, depthWrite: false }));
  const shape = (r: number) => revolve([[0, 0], [r * 0.7, 0.04], [r, 0.22], [r * 0.86, 0.45], [r * 0.55, 0.76], [r * 0.24, 0.94], [0, 1]], 'flame', { crease: 1.6 });
  const flames = [0.44, 0.25].map((r, i) => k.add('flame', shape(r), { role: 'always', at: [0, deck + 0.16, 0], material: fire[i]! }));
  const pilots = [0.075, 0.04].map((r, i) => k.add('pilot', shape(r), { role: 'inside', at: tip, material: fire[i]! }));
  // Air drawn in below, burned gas leaving at the top
  const air = k.swarm('air-inlets', drop(mix(MEDIA.air.colour as Paint, 'white', 0.4)), 36, 0.03, (u, i, at) => {
    const a = TURN * chance(i, 1);
    const r = u < 0.35 ? 1.25 - u * 2.1 : 0.515 + 0.05 * chance(i, 2);
    at[0] = r * Math.cos(a); at[1] = foot + 0.25 + Math.max(0, u - 0.2) * 5; at[2] = r * Math.sin(a);
  });
  const [grow, lit] = [follower(1.5), follower(2)];
  return k.finish({
    cutFacing: 0.8, cutAngle: 2.3, labelAnchor: [0, h + 1.2, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.8, h }],
    dispose: () => fire.forEach((m) => m.dispose()),
    update: (f) => {
      const { flareFlow } = f.sim.readings;
      // The big flame grows with the surplus gas and shows its tip above the shroud; the pilot burns as long as it gets gas
      const size = grow(Math.min(1, Math.sqrt(Math.max(0, flareFlow - 5) / d('flareCapacity'))), f.dt);
      const pilot = lit(flareFlow > 0.1 ? 1 : 0, f.dt);
      const sway = 1 + 0.03 * Math.sin(f.time * 1.3);
      flames.forEach((m, i) => { m.visible = size > 0.02; m.scale.set(0.35 + 0.65 * size, (0.3 + size * (h - deck + 0.7)) * (i ? 0.62 : 1) * sway, 0.35 + 0.65 * size); });
      pilots.forEach((m, i) => { m.visible = pilot > 0.02; m.scale.set(pilot, 0.3 * pilot * (i ? 0.65 : 1) * sway, pilot); });
      seen(pilot < 0.5);
      if (f.inside) air(f.dt * (0.06 + 0.16 * size), 0.35 + size);
    },
  });
};

// ---------------------------------------------------------------- buildings
const walls = (w: number, h: number, dp: number): Geo => join(
  put(box(w, h, 0.18, 'wall'), 0, 0, dp / 2 - 0.09), put(box(w, h, 0.18, 'wall'), 0, 0, -dp / 2 + 0.09), put(box(0.18, h, dp - 0.3, 'wall'), w / 2 - 0.09), put(box(0.18, h, dp - 0.3, 'wall'), -w / 2 + 0.09),
  ...[-1, 1].flatMap((s) => [put(box(w + 0.03, 0.35, 0.03, 'wallDark'), 0, 0, (s * dp) / 2), put(box(0.03, 0.35, dp + 0.03, 'wallDark'), (s * w) / 2)]));
/** Cut edges of the side walls and the roof, where the front of a building is taken off at z */
const cutEdges = (w: number, h: number, roof: number, z: number): Geo => join(...[-1, 1].map((s) => put(box(0.18, h, 0.02, CUT), s * (w / 2 - 0.09), 0.05, z + w * 0.02)), put(box(w + 0.5, 0.14, 0.02, mix('roof', 'white', 0.35)), 0, roof, z + 0.05));
const windowAt = (x: number, y: number, z: number, w: number, h: number, turn = 0) => put(join(box(w + 0.12, h + 0.12, 0.05, 'trim'), put(box(w, h, 0.03, 'window'), 0, 0.06, 0.025), put(box(0.05, h, 0.05, 'trim'), 0, 0.06, 0.02)), x, y, z, 0, turn, 0);
const door = (x: number, z: number, turn = 0) => put(join(box(1.1, 2.2, 0.06, 'trim'), put(box(0.96, 2.1, 0.05, 'door'), 0, 0, 0.02), put(box(0.05, 0.05, 0.08, 'stainless'), 0.36, 1.05, 0.05)), x, 0.05, z, 0, turn, 0);

/**
 * Screen or name strip w x h metres facing +z, with its lower edge at `at`. It is painted again only when its lines change, at most once a second.
 * `letters` = height of its words in metres: `legible` tells whether they are at least 16 px on screen now.
 * It is a swarm of one, because outlines cannot handle a piece with a picture on it.
 */
function board(k: Kit, key: string, w: number, h: number, at: Vec3, paint: (g: CanvasRenderingContext2D, lines: readonly string[], legible: boolean) => void, letters = 0): { show: (lines: readonly string[], time: number) => void; dispose: () => void } {
  const PX = 160;
  const material = new THREE.MeshBasicMaterial({ name: 'board', color: '#33413f' });
  const g = sheet([[0, 0], [w, 0], [w, h], [0, h]], 'white');
  const p = g.getAttribute('position');
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) / w, p.getY(i) / h]).flat(), 2));
  const mesh = k.add(key, g, { role: 'inside', at: [at[0] - w / 2, at[1], at[2]], count: 1, material }) as THREE.InstancedMesh;
  place(mesh, 0, 0, 0, 0, 1);
  let legible = true;
  const [eye, here] = [new THREE.Vector3(), new THREE.Vector3()];
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    if (!letters || !(camera instanceof THREE.PerspectiveCamera)) return;
    const away = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(mesh.localToWorld(here.set(w / 2, h / 2, 0)));
    legible = (letters * renderer.domElement.clientHeight) / (2 * away * Math.tan((camera.fov * Math.PI) / 360)) >= 16;
  };
  let [now, next] = ['', -1];
  let pen: CanvasRenderingContext2D | null = null;
  return {
    show(lines, time) {
      const text = lines.join('|') + legible;
      if (text === now || time < next) return;
      [now, next] = [text, time + 1];
      if (!pen) {
        const c = Object.assign(document.createElement('canvas'), { width: w * PX, height: h * PX });
        pen = c.getContext('2d')!;
        pen.scale(PX, PX);
        material.map = new THREE.CanvasTexture(c);
        material.map.colorSpace = THREE.SRGBColorSpace;
        material.map.anisotropy = 4;
        material.color.set('#ffffff');
        material.needsUpdate = true;
      }
      pen.fillStyle = '#33413f';
      pen.fillRect(0, 0, w, h);
      paint(pen, lines, legible);
      material.map!.needsUpdate = true;
    },
    dispose() { material.map?.dispose(); material.dispose(); },
  };
}
/** One line of text on a board; size and place in metres from the top left */
function write(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, width: number, align: CanvasTextAlign = 'center'): void {
  g.font = `600 ${size}px 'Segoe UI', system-ui, sans-serif`;
  g.textAlign = align;
  g.fillStyle = colour;
  g.fillText(tr(text), x, y, width);
}
const [INK, SOFT, AMBER, GREEN] = ['#dcdacb', '#a9b8b2', '#dcab5a', '#8dbd97'];

export const controlRoom: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [w, h, dp] = ctx.item.size;
  const front = -1.1; // everything south of this line is taken off when the room is opened
  k.add('building', join(box(w + 0.6, 0.1, dp + 0.6, 'plinth'), put(box(w - 0.36, 0.02, dp - 0.36, mix('concrete', 'timber', 0.3)), 0, 0.1)));
  // Narrow windows above the screens look north over the plant
  k.add('building', join(put(walls(w, h - 0.35, dp), 0, 0.05), ...[-3.2, 0.2, 3.2].map((x) => windowAt(x, 2.2, -dp / 2, 2.6, 0.7, Math.PI)), windowAt(-w / 2, 1.0, 0.8, 1.8, 1.2, -Math.PI / 2), windowAt(1.6, 1.0, dp / 2, 2.4, 1.2), door(-3.2, dp / 2), door(w / 2, 0.6, Math.PI / 2),
    put(sign(ctx.item.tag ?? '', 0.34, 'machineDark'), -0.9, 1.5, dp / 2 + 0.01), ...[-1, 1].map((s) => rod([(s * w) / 2 - s * 0.12, 0.1, dp / 2 + 0.06], [(s * w) / 2 - s * 0.12, h - 0.3, dp / 2 + 0.06], 0.045, 'trim', 8))), { shell: true });
  k.add('building', join(put(box(w + 0.7, 0.16, dp + 0.7, 'roof'), 0, h - 0.3), put(box(w + 0.5, 0.08, dp + 0.5, 'claddingDark'), 0, h - 0.14)), { shell: true, explode: [0, 3, 0] });
  k.add('building', join(put(casing(1.1, 0.7, 0.5, 'cladding', 0.03), 3.4, h - 0.06, -2.1), rod([-4, h - 0.06, -2], [-4, h + 1.6, -2], 0.03, 'steel')), { explode: [0, 3, 0] });
  k.add('building', join(...[-3.2, 0.2, 3.2].map((x) => put(box(2.6, 0.7, 0.02, mix('window', 'white', 0.45)), x, 2.26, -dp / 2 + 0.2)), cutEdges(w, h - 0.35, h - 0.3, front)), { role: 'inside' });
  k.label('building', [w / 2 - 0.1, h - 0.5, front + 0.25]);
  const chair = (x: number) => put(join(put(casing(0.5, 0.08, 0.5, 'motor', 0.03), 0, 0.47), put(casing(0.48, 0.55, 0.07, 'motor', 0.03), 0, 0.62, 0.24), put(cyl(0.035, 0.37, 'steelDark'), 0, 0.12), ...[0, 1, 2, 3, 4].map((i) => bar([0, 0.13, 0], [0.27 * Math.cos(i * 1.257), 0.1, 0.27 * Math.sin(i * 1.257)], 0.05, 0.04, 'steelDark'))), x, 0.02, -0.75);
  k.add('operator-desk', join(put(casing(6.4, 0.06, 0.95, 'timber', 0.02), 0.9, 0.78, -1.75), repeat(box(0.06, 0.66, 0.8, 'steelDark'), [[-2.2, 0.12, -1.75], [0.9, 0.12, -1.75], [4.0, 0.12, -1.75]]), put(box(6.2, 0.4, 0.03, 'claddingDark'), 0.9, 0.36, -2.1),
    ...[-0.5, 2.6].map((x) => join(put(box(0.5, 0.025, 0.18, 'steelDark'), x, 0.84, -1.5), put(casing(0.07, 0.03, 0.11, 'steelDark', 0.01), x + 0.38, 0.84, -1.5), chair(x)))), { role: 'inside' });
  k.label('operator-desk', [2.0, 0.84, -1.35]);
  const [sy, sh, sz] = [0.98, 1.0, -2.05];
  const housing = (x: number, sw: number) => join(put(casing(sw + 0.1, sh + 0.1, 0.06, 'steelDark', 0.02), x, sy - 0.05, sz - 0.04), put(box(0.3, 0.16, 0.08, 'steelDark'), x, 0.84, sz - 0.05));
  k.add('screens', housing(-0.45, 3.6), { role: 'inside' });
  k.add('alarm-list', housing(2.6, 2.1), { role: 'inside' });
  k.label('screens', [-0.45, sy + sh, sz]); k.label('alarm-list', [2.6, sy + sh, sz]);
  // The plant as a drawing: digester, gas holder and product, joined by the gas line
  const plant = board(k, 'screens', 3.6, sh, [-0.45, sy, sz], (g, lines) => {
    g.strokeStyle = SOFT; g.lineWidth = 0.02;
    g.beginPath(); g.moveTo(0.95, 0.42); g.lineTo(1.45, 0.42); g.moveTo(2.15, 0.42); g.lineTo(2.72, 0.42); g.stroke();
    g.fillStyle = '#6f8a76'; g.fillRect(0.25, 0.3, 0.7, 0.22); g.beginPath(); g.ellipse(0.6, 0.3, 0.35, 0.13, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#b3a273'; g.beginPath(); g.ellipse(1.8, 0.52, 0.35, 0.36, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#5f9a80'; for (let i = 0; i < 4; i++) g.fillRect(2.74 + i * 0.15, 0.2, 0.11, 0.32);
    ['Digester', 'Gas holder', 'CBG made'].forEach((name, i) => { write(g, name, 0.6 + i * 1.2, 0.7, 0.2, SOFT, 1.14); write(g, lines[i]!, 0.6 + i * 1.2, 0.94, 0.25, INK, 1.14); });
  });
  const alarms = board(k, 'alarm-list', 2.1, sh, [2.6, sy, sz], (g, lines) => lines.forEach((t, i) => write(g, t, 0.1, 0.22 + i * 0.23, i ? 0.2 : 0.22, i ? AMBER : lines.length > 1 ? INK : GREEN, 1.9, 'left')));
  const room = k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.06, cutCentre: [0, 0, front], labelAnchor: [0, h + 0.8, 0], focus: { kind: 'box', x: 0.9, y: 1.5, z: -1.9, hx: 3.2, hy: 1.3, hz: 0.6 }, dispose: () => { plant.dispose(); alarms.dispose(); },
    update: (f) => {
      if (!f.inside) return;
      const { readings, state } = f.sim;
      plant.show([`${readings.primaryTemp.toFixed(1)} °C`, `${Math.round(readings.holderLevel)}% full`, `${(readings.cbgRate / 1000).toFixed(1)} t/day`], f.time);
      const on = Object.values(state.activeAlarms).sort((a, b) => a.time - b.time);
      // The oldest first, because it is usually closest to the cause
      alarms.show(on.length ? [`Alarms: ${on.length}`, ...on.slice(0, 3).map((a) => getItem(a.itemId).name)] : ['No alarms'], f.time);
    },
  });
  delete room.turnCut; // everything inside faces south, so the room always opens there
  return room;
};

/** What each circuit feeds, and whether it is running now. */
const CIRCUITS: ReadonlyArray<{ readonly name: string; readonly on: (s: Sim) => boolean; readonly tripped?: (s: Sim) => boolean }> = [
  { name: 'Feed', on: (s) => !!s.machines.shredder?.running },
  { name: 'Digesters', on: (s) => !!s.machines['agitator-p1']?.running, tripped: (s) => s.state.causes.primaryAgitatorsFailed },
  { name: 'Upgrading', on: (s) => !!s.machines['feed-compressor']?.running },
  { name: 'Digestate', on: (s) => !!s.machines['digestate-pump']?.running },
  { name: 'Dispatch', on: (s) => !!s.machines['hp-compressor']?.running },
  { name: 'Control', on: () => true },
  { name: 'Fire pump', on: (s) => !!s.machines['fire-pump']?.running },
];

export const electricalPanel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [w, h, dp] = ctx.item.size;
  const { ports } = ctx.item;
  const front = -1.95;
  k.add('building', join(box(w + 0.6, 0.1, dp + 0.6, 'plinth'), put(box(w - 0.36, 0.02, dp - 0.36, 'concreteDark'), 0, 0.1)));
  k.add('building', join(put(walls(w, h - 0.3, dp), 0, 0.05), door(-0.55, dp / 2), door(0.58, dp / 2), put(prism([[-0.2, 0], [0.2, 0], [0, 0.36]], 0.03, 'safety'), 1.5, 1.5, dp / 2 + 0.02), put(sign(ctx.item.tag ?? '', 0.3, 'machineDark'), -2.6, 1.2, dp / 2 + 0.03)), { shell: true });
  k.add('building', put(box(w + 0.6, 0.18, dp + 0.6, 'roof'), 0, h - 0.25), { shell: true, explode: [0, 2.6, 0] });
  k.add('building', cutEdges(w, h - 0.3, h - 0.24, front), { role: 'inside' });
  // Air comes in through the louvres at the front and is pulled out by the fan at the back
  k.add('ventilation', join(...[-2.6, 2.6].map((x) => put(louvre(1.3, 0.7), x, 2.2, dp / 2 + 0.01))), { shell: true });
  const fan = axialFan(0.26);
  const [fx, fy, fz] = [3.2, 2.95, -dp / 2 + 0.24];
  k.add('ventilation', put(fan.ring, fx, fy, fz, Math.PI / 2), { role: 'inside' });
  k.add('ventilation', put(louvre(0.62, 0.5), fx, fy - 0.25, -dp / 2 - 0.01, 0, Math.PI, 0));
  const blades = k.add('ventilation', put(fan.blades, 0, 0, 0, Math.PI / 2), { role: 'inside', at: [fx, fy, fz] });
  k.label('ventilation', [fx, fy + 0.2, fz + 0.1]);

  // ---- eight cabinets in a row on a raised frame, with the cable trench under them
  const [cw, z0, z1, y0, y1] = [0.93, -2.28, -1.72, 0.45, 2.56];
  const cx = (i: number): number => (i - 3.5) * cw;
  const all = [0, 1, 2, 3, 4, 5, 6, 7];
  k.add('motor-starters', join(...[...all, 8].map((i) => put(box(0.03, y1 - y0, z1 - z0 - 0.02, 'cladding'), cx(i) - cw / 2, y0, (z0 + z1) / 2)), put(box(cw * 8, y1 - y0, 0.03, 'claddingDark'), 0, y0, z0), put(box(cw * 8 + 0.03, 0.04, z1 - z0, 'cladding'), 0, y1, (z0 + z1) / 2), put(box(cw * 8, 0.05, 0.08, 'steelDark'), 0, y0 - 0.05, z1 - 0.05), put(box(cw * 8, 0.05, 0.08, 'steelDark'), 0, y0 - 0.05, z0 + 0.05),
    ...[...all, 8].map((i) => put(box(0.06, y0 - 0.12, 0.06, 'steelDark'), cx(i) - cw / 2, 0.12, z1 - 0.05))), { role: 'inside' });
  // Doors, taken off with the front of the building
  k.add('motor-starters', join(...all.map((i) => join(put(box(cw - 0.03, y1 - y0 - 0.36, 0.03, i ? 'cladding' : 'fire'), cx(i), y0, z1), put(box(0.03, 0.16, 0.03, 'steelDark'), cx(i) + 0.34, 1.3, z1 + 0.025)))), { role: 'inside', shell: true });
  const back = z0 + 0.03;
  k.add('busbars', join(...[0, 1, 2].map((i) => put(box(cw * 8 - 0.1, 0.055, 0.03, 'brass'), 0, 1.98 + i * 0.085, back + 0.12)), ...all.flatMap((i) => [put(box(0.05, 0.27, 0.06, 'rubber'), cx(i) - 0.36, 1.95, back + 0.06), ...[0, 1, 2].map((j) => put(box(0.03, 0.24 + j * 0.085, 0.02, 'brass'), cx(i) + (j - 1) * 0.09, 1.76, back + 0.15))])), { role: 'inside' });
  k.label('busbars', [cx(3) + 0.46, 2.18, back + 0.14]);
  k.add('main-breaker', join(put(casing(0.6, 0.72, 0.24, 'motor', 0.02), cx(0), 1.06, back + 0.12), put(box(0.2, 0.34, 0.03, 'lampOff'), cx(0), 1.26, back + 0.25), put(box(0.07, 0.2, 0.09, 'fire'), cx(0), 1.42, back + 0.29)), { role: 'inside' });
  k.label('main-breaker', [cx(0), 1.6, back + 0.3]);
  k.add('feeder-breakers', join(...all.slice(1).map((i) => join(put(casing(0.4, 0.3, 0.18, 'motor', 0.015), cx(i), 1.48, back + 0.09), put(box(0.09, 0.2, 0.02, 'lampOff'), cx(i), 1.53, back + 0.185)))), { role: 'inside' });
  k.label('feeder-breakers', [cx(3), 1.78, back + 0.18]);
  // Handle up = on. A breaker that has cut off its circuit drops its handle
  const handles = k.add('feeder-breakers', put(box(0.06, 0.08, 0.07, 'safety'), 0, -0.04), { role: 'inside', count: 7 }) as THREE.InstancedMesh;
  // The two compressor drives start gently and are bigger, with cooling fins
  const soft = [3, 5];
  k.add('motor-starters', join(...all.slice(1).map((i) => (soft.includes(i)
    ? join(put(casing(0.5, 0.42, 0.24, 'steel', 0.02), cx(i), 0.98, back + 0.12), ...Array.from({ length: 9 }, (_, j) => put(box(0.016, 0.34, 0.05, 'steelDark'), cx(i) - 0.2 + j * 0.05, 1.02, back + 0.26)))
    : join(put(casing(0.32, 0.26, 0.17, 'machineDark', 0.015), cx(i), 1.08, back + 0.085), put(box(0.22, 0.1, 0.03, 'claddingDark'), cx(i), 1.16, back + 0.18))))), { role: 'inside' });
  k.label('motor-starters', [cx(5), 1.38, back + 0.24]);
  k.add('overload-relays', join(...all.slice(1).map((i) => join(put(casing(0.26, 0.14, 0.15, 'safety', 0.01), cx(i), 0.78, back + 0.075), put(cyl(0.025, 0.02, 'warnRed'), cx(i) + 0.06, 0.85, back + 0.15, Math.PI / 2), put(cyl(0.032, 0.02, 'white'), cx(i) - 0.05, 0.85, back + 0.15, Math.PI / 2)))), { role: 'inside' });
  k.label('overload-relays', [cx(6), 0.88, back + 0.16]);
  k.add('earth-bar', join(put(box(cw * 8 - 0.1, 0.05, 0.02, mix('lampGreen', 'safety', 0.35)), 0, 0.56, back + 0.2), repeat(put(cyl(0.012, 0.02, 'steel'), 0, 0, 0, Math.PI / 2), all.flatMap((i) => [-0.25, 0, 0.25].map((q): Vec3 => [cx(i) + q, 0.585, back + 0.21])))), { role: 'inside' });
  k.label('earth-bar', [cx(1) - 0.3, 0.6, back + 0.22]);
  // Each cable drops from its own cabinet into the trench and leaves where its line starts
  const names = ['feed', 'digester', 'upgrading', 'digestate', 'dispatch', 'control', 'fire'];
  k.add('cables', join(put(box(cw * 8, 0.02, 0.5, 'steelDark'), 0, 0.12, -2.0), ...names.map((name, i) => {
    const p = ports[name]!.pos;
    const [x, lane, y] = [cx(i + 1), -2.18 + i * 0.055, 0.16];
    return tube([[x, 0.8, back + 0.1], [x, 0.3, back + 0.1], [x, y, lane], [Math.max(-3.7, Math.min(3.7, p[0])), y, lane], Math.abs(p[0]) >= w / 2 ? [p[0], p[1], lane] : [p[0], p[1], -dp / 2], p], 0.022, i % 2 ? 'rubber' : 'steelDark', { seg: 6 });
  }), tube([[cx(0), 1.1, back + 0.12], [cx(0), 0.16, back + 0.1]], 0.05, 'rubber', { seg: 8 })), { role: 'inside' });
  k.label('cables', [cx(4) + 0.2, 0.2, -1.85]);
  const [head, WORDS] = [0.46, 0.19];
  const strip = board(k, 'motor-starters', cw * 8, head, [0, y1 - head, z1], (g, lines, legible) => lines.forEach((t, i) => {
    if (legible) write(g, i ? CIRCUITS[i - 1]!.name : 'Main', (i + 0.5) * cw, 0.18, WORDS, INK, cw - 0.06);
    // The state is also a coloured field, so it reads from further away than the word
    g.fillStyle = t === 'Tripped' ? AMBER : t === 'Off' || t === 'Ready' ? '#4c5a57' : '#47705a';
    g.fillRect(i * cw + 0.03, 0.23, cw - 0.06, 0.2);
    if (legible) write(g, t, (i + 0.5) * cw, 0.395, WORDS, t === 'Tripped' ? '#2b2f2d' : INK, cw - 0.1);
    if (i) { g.fillStyle = SOFT; g.fillRect(i * cw, 0.02, 0.008, head - 0.04); }
  }), WORDS);
  for (const [key, by] of Object.entries({ ventilation: [0, 0.9, -0.3], 'feeder-breakers': [0, 0, 1.4], 'main-breaker': [0, 0, 1.9], 'overload-relays': [0, 0, 0.9], busbars: [0, 1.35, 0.4], 'earth-bar': [0, -0.12, 0.6] } as const)) k.explode(key, by);
  const on = CIRCUITS.map(() => follower(3));
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.06, cutCentre: [0, 0, front], labelAnchor: [0, h + 0.6, 0], focus: { kind: 'box', x: 0, y: 1.6, z: -1.9, hx: w / 2, hy: 1.5, hz: 0.6 }, dispose: strip.dispose,
    update: (f) => {
      if (!f.inside) return;
      const { power } = f.sim.readings;
      blades.rotation.z += f.dt * SPIN.medium * Math.min(1, 0.3 + power / 400);
      CIRCUITS.forEach((c, i) => place(handles, i, cx(i + 1), 1.63 + 0.055 * (2 * on[i]!(c.tripped?.(f.sim) ? 0 : 1, f.dt) - 1), back + 0.22, 1));
      handles.instanceMatrix.needsUpdate = true;
      strip.show([`${Math.round(power / 10) * 10} kW`, ...CIRCUITS.map((c, i) => (c.tripped?.(f.sim) ? 'Tripped' : c.on(f.sim) ? 'Running' : i === 6 ? 'Ready' : 'Off'))], f.time);
    },
  });
};

/** Cabinet of the shutdown system, inside the control room: signs and buttons above, electronics behind the lower door. */
export const esdPanel: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const detectors = Object.keys(DETECTORS);
  const [w, dp, split] = [1.5, 0.46, 1.2];
  k.add('cabinet', join(put(box(w, 0.12, dp - 0.06, 'steelDark'), 0, 0.02), ...[-1, 1].map((s) => put(box(0.03, split - 0.14, dp, 'cladding'), s * (w / 2 - 0.015), 0.14)), put(box(w, split - 0.14, 0.03, 'claddingDark'), 0, 0.14, -dp / 2), ...[0.14, 0.5, 0.83].map((y) => put(box(w - 0.06, 0.025, dp - 0.06, 'claddingDark'), 0, y, -0.02)),
    put(casing(w, 0.68, dp, 'cladding', 0.02), 0, split), put(box(w - 0.12, 0.56, 0.015, mix('cladding', 'white', 0.35)), 0, split + 0.06, dp / 2)));
  k.add('cabinet', join(put(box(w - 0.03, split - 0.16, 0.025, 'cladding'), 0, 0.14, dp / 2 - 0.01), put(box(0.03, 0.16, 0.03, 'steelDark'), 0.62, 0.65, dp / 2 + 0.02), put(sign('ESD', 0.2, 'fire'), 0, 0.75, dp / 2 + 0.015)), { shell: true, role: 'moving' });
  k.label('cabinet', [w / 2 - 0.02, 0.9, dp / 2 - 0.05]);
  const face = dp / 2 + 0.01;
  k.add('stop-button', put(cyl(0.13, 0.02, 'safety'), 0, 1.44, face, Math.PI / 2));
  const knob = k.add('stop-button', put(join(cyl(0.04, 0.09, 'steelDark'), put(revolve([[0, 0], [0.085, 0], [0.09, 0.03], [0.05, 0.055], [0, 0.06]], 'fire', { crease: 0.9 }), 0, 0.07)), 0, 0, 0, Math.PI / 2), { role: 'moving', at: [0, 1.44, face] });
  k.label('stop-button', [0, 0.07, 0.08], knob);
  k.add('reset-key', put(cyl(0.05, 0.03, 'steel'), 0.42, 1.44, face, Math.PI / 2));
  const key = k.add('reset-key', join(put(box(0.022, 0.1, 0.05, 'brass'), 0, -0.05, 0.05)), { role: 'moving', at: [0.42, 1.44, face] });
  // One lamp for the buttons, then one for each gas detector: the red one started the shutdown
  const n = detectors.length + 1;
  const at = (i: number): Vec3 => [-0.52 + i * 0.165 + (i ? 0.06 : 0), 1.72, face];
  k.add('indicator-lamps', join(...Array.from({ length: n }, (_, i) => put(cyl(0.05, 0.012, 'steelDark'), ...at(i), Math.PI / 2))));
  const lamps = k.add('indicator-lamps', put(lamp(0.034, 'white'), 0, 0, 0.012), { role: 'inside', count: n }) as THREE.InstancedMesh;
  for (let i = 0; i < n; i++) { const p = at(i); place(lamps, i, p[0], p[1], p[2], 1); lamps.setColorAt(i, colourOf('lampGreen')); }
  k.label('indicator-lamps', [at(5)[0], 1.76, face + 0.03]);
  k.add('siren', join(put(cyl(0.05, 0.06, 'steelDark'), 0.52, 1.88), put(revolve([[0.03, 0], [0.05, 0.02], [0.13, 0.16], [0.12, 0.16], [0.03, 0.03]], 'warnRed'), 0.52, 1.98, 0.02, Math.PI / 2)));
  const beacon = signal(k, 'siren', (p) => put(cyl(0.05, 0.11, p, 0.04), 0.3, 1.88), 'lampOff', 'lampRed');
  k.add('siren', put(cyl(0.06, 0.02, 'steelDark'), 0.3, 1.87));
  k.label('siren', [0.52, 2.04, 0.1]);
  k.add('logic-unit', join(put(casing(1.2, 0.26, 0.24, 'machineDark', 0.015), 0, 0.88, -0.04), ...Array.from({ length: 8 }, (_, i) => put(box(0.12, 0.2, 0.02, i % 3 ? 'claddingDark' : 'machine'), -0.51 + i * 0.146, 0.91, 0.085)), ...Array.from({ length: 8 }, (_, i) => put(box(0.03, 0.02, 0.01, 'lampGreen'), -0.51 + i * 0.146, 1.06, 0.1))), { role: 'inside' });
  k.label('logic-unit', [-0.4, 1.0, 0.1]);
  const spots = Array.from({ length: 6 }, (_, i) => -0.5 + i * 0.2);
  k.add('relays', join(...spots.map((x) => join(put(casing(0.14, 0.2, 0.18, 'lampOff', 0.01), x, 0.55, -0.03), put(box(0.09, 0.12, 0.01, 'steelDark'), x, 0.59, 0.065)))), { role: 'inside' });
  // Small tabs that drop when the relays let go
  const tabs = k.add('relays', join(...spots.map((x) => put(box(0.06, 0.03, 0.02, 'safety'), x, 0, 0.075))), { role: 'inside', at: [0, 0.67, 0] });
  k.label('relays', [spots[4]!, 0.74, 0.06]);
  k.add('battery', join(...[-0.32, 0.32].map((x) => join(put(casing(0.52, 0.24, 0.26, 'castIron', 0.015), x, 0.18, -0.02), put(cyl(0.03, 0.04, 'brass'), x - 0.16, 0.42), put(cyl(0.03, 0.04, 'warnRed'), x + 0.16, 0.42))), rod([-0.16, 0.45, 0], [0.16, 0.45, 0], 0.012, 'rubber', 6)), { role: 'inside' });
  k.label('battery', [-0.32, 0.4, 0.1]);
  k.explode('stop-button', [0, 0, 0.45]); k.explode('reset-key', [0.15, 0, 0.45]); k.explode('indicator-lamps', [0, 0.1, 0.3]); k.explode('siren', [0, 0.4, 0]);
  k.explode('logic-unit', [0, 0, 0.55]); k.explode('relays', [0, 0, 0.8]); k.explode('battery', [0, 0, 1.05]);
  const [press, turn, drop0] = [follower(6), follower(4), follower(6)];
  /** The shutdown remembers what started it, also after the gas has blown away */
  let first = -1;
  return k.finish({
    enclosed: true, cutFacing: Math.PI / 2, cutAngle: 3.06, cutCentre: [0, 0, 0.12], labelAnchor: [0, 2.4, 0],
    update: (f) => {
      const { esd, esdCause, lel } = f.sim.state;
      const by = !esd ? -1 : esdCause === 'operator' ? 0 : first > 0 ? first : 1 + detectors.reduce((best, id, i) => (lel[id]! > lel[detectors[best]!]! ? i : best), 0);
      if (by !== first) { first = by; for (let i = 0; i < n; i++) lamps.setColorAt(i, colourOf(i === by ? 'lampRed' : 'lampGreen')); lamps.instanceColor!.needsUpdate = true; }
      knob.position.z = face - 0.05 * press(esd && esdCause === 'operator' ? 1 : 0, f.dt);
      key.rotation.z = (-Math.PI / 2) * turn(esd ? 1 : 0, f.dt);
      tabs.position.y = 0.67 - 0.05 * drop0(esd ? 1 : 0, f.dt);
      beacon(esd);
    },
  });
};

// ---------------------------------------------------------------- fire water
export const fireWaterTank: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const R = ctx.item.size[0] / 2 - 0.05;
  const [t, h, floor] = [0.06, 4.45, 0.18];
  const full = floor + d('fireWaterVolume') / (Math.PI * (R - t) ** 2);
  k.add('shell', join(cyl(R + 0.2, 0.1, 'plinth'), put(cyl(R, 0.06, 'concreteDark'), 0, 0.1)));
  k.add('shell', join(put(flatTank(R, h - 0.1, 'cladding', { rings: 3, band: 'claddingDark', thick: t }), 0, 0.1), put(revolve([[R, 0], [R + 0.015, 0], [R + 0.015, 0.5], [R, 0.5]], 'fire'), 0, 3.42), wrap(put(sign(ctx.item.tag ?? '', 0.6, 'machineDark'), 0, 2.4), R + 0.02, 1.9)), { shell: true });
  const lid = k.add('shell', put(coneRoof(R, 0.4, 'claddingDark'), 0, h), { shell: true });
  k.section('shell', sheet([[R - t - 0.03, floor], [R + 0.01, floor], [R + 0.01, h], [R - t - 0.03, h]], mix('cladding', 'white', 0.4)));
  k.label('shell', polar(0.9 + Math.PI, R * 0.5, h + 0.2), lid);
  k.add('roof-vent', join(put(cyl(0.16, 0.36, 'galvanised'), -1.2, h + 0.18, -1.0), put(revolve([[0.32, 0], [0.32, 0.04], [0, 0.18]], 'steelDark'), -1.2, h + 0.56, -1.0), repeat(box(0.02, 0.1, 0.02, 'steelDark'), [0, 1, 2, 3].map((i): Vec3 => [-1.2 + 0.15 * Math.cos(i * 1.57), h + 0.5, -1.0 + 0.15 * Math.sin(i * 1.57)]))));
  k.add('shell', put(ladder(h), 0, 0, R + 0.2).rotateY(1.9));
  const set = k.liquid('water', R - t, 'water', floor);
  // Gauge board: a float in a side tube carries the pointer. It must stand at the green mark
  const ga = 0.52;
  const out = (r: number, y: number, side = 0): Vec3 => [r * Math.cos(ga) - side * Math.sin(ga), y, r * Math.sin(ga) + side * Math.cos(ga)];
  const facing = (g: Geo, r: number): Geo => put(g, r * Math.cos(ga), 0, r * Math.sin(ga), 0, Math.PI / 2 - ga);
  k.add('level-gauge', join(facing(put(box(0.34, h - 0.7, 0.03, 'white'), 0, 0.5), R + 0.14), facing(join(...Array.from({ length: 9 }, (_, i) => put(box(i % 4 ? 0.1 : 0.2, 0.02, 0.012, 'steelDark'), -0.06, 0.62 + i * 0.42, 0.02)), put(box(0.3, 0.1, 0.012, 'lampGreen'), 0, full - 0.05, 0.018)), R + 0.14), ...[0.7, 2.3, 3.9].map((y) => rod(out(R, y), out(R + 0.14, y), 0.025, 'steelDark', 6)),
    rod(out(R + 0.19, 0.6, -0.1), out(R + 0.19, h - 0.1, -0.1), 0.025, 'stainless', 8), facing(put(prism([[0.17, 0.07], [0.0, 0], [0.17, -0.07]], 0.03, 'warnRed'), 0, full), R + 0.17)));
  k.label('level-gauge', out(R + 0.18, 2.6));
  k.lead('outlet-nozzle', 'out', [[R - 0.55, 0.6, 0]]);
  k.label('outlet-nozzle', [R + 0.02, 0.72, 0]);
  return k.finish({ cutFacing: 1.5, cutAngle: 1.7, labelAnchor: [0, 5.4, 0], update: (f) => { if (f.inside) set(full, f); } });
};

/** Fire pump: shaft from north to south, water in from the west through a bend into the eye of the wheel, out to the east. */
export const firePump: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r0, grow, t] = [0.2, 0.2, 0.02];
  const y0 = ctx.item.ports.in!.pos[1];
  const y = y0 + voluteExit(r0, grow, t); // so that the outlet lies level with the pipe
  const line = volute(r0, grow, 0.5, t);
  k.add('base', join(plinth(3.2, 0.1, 2.2), put(skid(1.3, 1.5, 0.14), 0, 0.1, -0.2), ...[-0.24, 0.24].map((x) => put(box(0.1, y - 0.24 - 0.27, 0.6, 'steelDark'), x, 0.24, -0.62)), put(box(0.5, 0.03, 0.66, 'steelDark'), 0, y - 0.3, -0.62), put(box(0.3, 0.14, 0.2, 'steelDark'), 0, 0.24, -0.02)));
  k.add('casing', join(put(hollow(line, t, -0.1, 0, 'fire', mix('fire', 'white', 0.55)), 0, y), put(prism(line, 0.02, 'fire'), 0, y, -0.11), put(cyl(0.1, 0.14, 'fire'), 0, y, -0.25, Math.PI / 2)));
  k.add('casing', join(put(hollow(line, t, 0, 0.1, 'fire'), 0, y), put(prism(line, 0.02, 'fire'), 0, y, 0.11)), { shell: true, explode: [0, 0, 0.55] });
  k.label('casing', [-0.31, y + 0.12, 0.0]); k.label('casing', [0, y + 0.3, 0.12]);
  const wheel = k.add('impeller', runner(0.175, 0.1, 6, 'brass'), { role: 'inside', at: [0, y, -0.02], explode: [0, 0, 0.9] });
  k.label('impeller', [0.1, 0.1, 0.05], wheel);
  // The bend in front of the wheel comes off with the cover
  k.lead('suction-pipe', 'in', [[-0.95, y0, 0]]);
  const bend = (paint: Paint) => pipeRun(roundCorners([[-0.95, y0, 0], [-0.7, y0, 0], [-0.7, y0, 0.4], [-0.7, y, 0.4], [0, y, 0.4], [0, y, 0.12]], 0.16, 5), 200, paint);
  k.add('suction-pipe', bend('steel'), { shell: true, explode: [-0.35, 0, 1.1] });
  k.add('suction-pipe', bend('stainless'), { role: 'inside', material: MAT.glass, explode: [-0.35, 0, 1.1] }); // stays as a see-through shape once cut
  k.label('suction-pipe', [-1.1, y0 + 0.1, 0]);
  const flap = checkValve(150);
  k.lead('outlet-pipe', 'out', [[1.02, y0, 0]]);
  k.add('outlet-pipe', rod([0.48, y0, 0], [0.64, y0, 0], pipeRadius(150), 'steel'));
  k.add('non-return-valve', put(flap.body, 0.83, y0));
  const arm = k.add('non-return-valve', flap.moving, { role: 'moving' });
  flap.pose(arm, 0);
  arm.position.add(new THREE.Vector3(0.83, y0, 0));
  k.label('non-return-valve', [0.83, y0 + 0.2, 0.05]);
  const drive = motor(0.26, 0.62, 0.3);
  k.add('motor', put(drive.body, 0, y, -0.42, 0, -Math.PI / 2, 0));
  k.add('base', tube([[0, ctx.item.ports.power!.pos[1], ctx.item.ports.power!.pos[2]], [0.55, 0.16, 0.85], [0.75, 0.16, 0.2], [0.75, 0.16, -0.75], [0.8, 0.5, -0.78]], 0.022, 'rubber', { seg: 6 }));
  k.label('motor', [0, y + 0.3, -0.7]);
  k.add('coupling', join(put(guard(0.12, 0.16), 0, y, -0.42, 0, -Math.PI / 2, 0)));
  const shaft = k.add('coupling', join(put(cyl(0.035, 0.26, 'stainless'), 0, 0, -0.13, Math.PI / 2), ...[-0.045, 0.012].map((z) => put(cyl(0.085, 0.035, 'steelDark'), 0, 0, z, Math.PI / 2))), { role: 'moving', at: [0, y, -0.33] });
  k.label('coupling', [0, y + 0.13, -0.34]);
  k.add('control-box', join(put(casing(0.62, 1.0, 0.26, 'fire', 0.02), 1.08, 0.5, -0.82), put(box(0.1, 0.45, 0.1, 'steelDark'), 1.08, 0.1, -0.82), put(box(0.5, 0.86, 0.02, mix('fire', 'white', 0.18)), 1.08, 0.57, -0.69), put(cyl(0.04, 0.03, 'lampGreen'), 0.98, 1.12, -0.68, Math.PI / 2), put(cyl(0.04, 0.03, 'warnRed'), 1.18, 1.12, -0.68, Math.PI / 2)));
  const running = signal(k, 'control-box', (p) => put(lamp(0.035, p), 1.08, 1.3, -0.68), 'lampAmber', 'lampGreen');
  k.label('control-box', [1.08, 1.4, -0.68]);
  const dial = gauge(0.08, 0.06);
  k.add('pressure-switch', join(put(casing(0.13, 0.17, 0.1, 'machine', 0.01), 1.22, y0 + 0.2), rod([1.22, y0, 0], [1.22, y0 + 0.22, 0], 0.016, 'brass', 6), rod([1.28, y0 + 0.3, 0], [1.36, y0 + 0.3, 0], 0.01, 'brass', 6), put(dial.body, 1.38, y0 + 0.36, 0.02), put(dial.needle, 1.38, y0 + 0.36, 0.02, 0, 0, -0.8), tube([[1.22, y0 + 0.36, -0.02], [1.24, y0 + 0.5, -0.2], [1.2, y0 + 0.45, -0.6], [1.15, 1.0, -0.72]], 0.01, 'rubber', { seg: 6 })));
  k.label('pressure-switch', [1.22, y0 + 0.36, 0.05]);
  // Open shelter against sun and rain
  k.add('shelter', join(repeat(box(0.08, 2.2, 0.08, 'galvanised'), [[1.42, 0.1, 0.92], [-1.42, 0.1, 0.92], [1.42, 0.1, -0.92], [-1.42, 0.1, -0.92]]), ...[-0.92, 0.92].map((z) => bar([-1.42, 2.26, z], [1.42, 2.26, z], 0.06, 0.1, 'galvanised'))), { shell: true });
  k.add('shelter', put(box(3.1, 0.07, 2.2, 'roof'), 0, 2.32), { shell: true });
  k.explode('shelter', [0, 1.4, 0]);
  k.add('shelter', join(put(box(0.9, 0.34, 0.02, 'fire'), 0, 1.95, 0.94), put(sign(ctx.item.tag ?? '', 0.2, 'white'), 0, 2.02, 0.96)), { shell: true });
  k.explode('motor', [0, 0, -1.0]); k.explode('coupling', [0, 0, -0.4]); k.explode('non-return-valve', [0.25, 0.55, 0]); k.explode('pressure-switch', [0.5, 0.5, 0.2]); k.explode('control-box', [0.8, 0, -0.3]);
  // Still water fills the pump, so that it can start at once; it moves only when the pump runs
  const water = k.swarm('casing', drop(mix('water', 'white', 0.3)), 30, 0.022, (u, i, at) => {
    const turn = Math.min(1, u / 0.8);
    const [a, r] = [Math.PI * (1.5 - 2.2 * (1 - turn)), 0.05 + (voluteExit(r0, grow, t) - 0.07) * turn + 0.05 * (chance(i, 1) - 0.5)];
    at[0] = r * Math.cos(a) + Math.max(0, u - 0.8) * 2; at[1] = y + r * Math.sin(a); at[2] = 0.03;
  });
  return k.finish({
    cutFacing: Math.PI / 2, cutAngle: 3.06, cutCentre: [0, 0, -0.03], labelAnchor: [0, 2.8, 0], focus: { kind: 'box', x: 0, y: 0.85, z: 0, hx: 1.4, hy: 0.7, hz: 0.6 },
    update: (f) => { const s = f.dt * f.speed * SPIN.fast; wheel.rotation.z += s; shaft.rotation.z += s; running(f.speed > 0); if (f.inside) water(f.dt * 0.35 * f.speed, 1); },
  });
};

/** Pillar hydrant with two hose outlets and a red cabinet for hoses beside it. */
export const hydrant: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const beside = ctx.item.id === 'hydrant-holder' ? 1 : -1; // a gas detector stands on the other side there
  k.add('barrel', join(put(box(1.4, 0.1, 0.9, 'plinth'), beside * 0.27), revolve([[0.2, 0.06], [0.2, 0.12], [0.11, 0.14], [0.11, 0.6], [0.15, 0.63], [0.15, 0.8], [0.11, 0.84], [0.11, 0.92], [0.17, 0.94], [0.17, 0.99], [0.1, 1.05], [0, 1.07]], 'fire', { crease: 0.8 }), put(boltCircle(0.16, 0.12, 8, 0.014), 0, 0), put(boltCircle(0.14, 0.99, 8, 0.012), 0, 0)));
  k.label('barrel', [0, 0.4, 0.11]);
  k.add('hose-outlets', join(...[-1, 1].map((s) => join(rod([0, 0.72, 0], [s * 0.2, 0.72, 0], 0.055, 'fire'), rod([s * 0.2, 0.72, 0], [s * 0.225, 0.72, 0], 0.075, 'steel'), rod([s * 0.225, 0.72, 0], [s * 0.29, 0.72, 0], 0.065, 'brass'), put(cyl(0.02, 0.03, 'brass'), s * 0.29, 0.72, 0, 0, 0, (-s * Math.PI) / 2), tube([[s * 0.27, 0.66, 0], [s * 0.24, 0.56, 0.02], [s * 0.16, 0.58, 0.02], [s * 0.13, 0.66, 0.02]], 0.006, 'steelDark', { seg: 5 }))),
    // Hose cabinet: door with a window, a rolled hose behind it
    put(join(...[-0.2, 0.2].map((x) => put(box(0.05, 0.5, 0.05, 'steelDark'), x, 0.06)), put(casing(0.56, 0.66, 0.24, 'fire', 0.02), 0, 0.5), put(box(0.44, 0.52, 0.015, mix('fire', 'white', 0.18)), 0, 0.57, 0.12), put(box(0.3, 0.3, 0.01, 'window'), 0, 0.7, 0.13), put(hoop(0.09, 0.025, 'straw'), 0, 0.85, 0.125, Math.PI / 2), put(box(0.02, 0.1, 0.03, 'steel'), 0.18, 0.62, 0.135)), beside * 0.68, 0, -0.1)));
  k.label('hose-outlets', [0.28, 0.76, 0]);
  k.add('valve-wheel', join(put(cyl(0.022, 0.12, 'stainless'), 0, 1.05), put(handwheel(0.12, 'safety'), 0, 1.13)));
  if (ctx.item.id === 'hydrant-dispatch') k.add('impact-posts', join(...[[0.62, 0.5], [-0.3, 0.6], [0.62, -0.5]].flatMap(([x, z]) => [put(cyl(0.065, 0.95, 'safety'), x, 0, z), put(cyl(0.067, 0.12, 'steelDark'), x, 0.68, z)])));
  return k.finish({ labelAnchor: [0, 1.6, 0] });
};

// ---------------------------------------------------------------- gas detectors and stop buttons
/** Height of the sensor: raw and washed biogas weigh about as much as air and stay low, pure methane rises. */
const DETECTORS: Readonly<Record<string, number>> = { 'gd-boiler': 1.0, 'gd-holder': 1.0, 'gd-cleaning': 1.0, 'gd-vpsa': 1.0, 'gd-dispatch': 2.0, 'gd-filling': 2.0 };

export const gasDetector: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { id, rotation } = ctx.item;
  const h = ctx.item.size[1];
  const y = DETECTORS[id]!;
  k.add('post', join(put(box(0.45, 0.1, 0.45, 'plinth'), 0, 0), put(post(h - 0.46, 0.035), 0, 0.08)));
  k.label('post', [0, 1.55, 0.035]);
  k.add('sensor-head', join(put(casing(0.2, 0.2, 0.15, 'safety', 0.03), 0, y, 0.11), put(box(0.09, 0.05, 0.01, 'white'), 0, y + 0.1, 0.187), put(box(0.12, 0.06, 0.05, 'steelDark'), 0, y + 0.07, 0.03), put(cyl(0.045, 0.06, 'stainless'), 0, y - 0.06, 0.11)));
  k.label('sensor-head', [0, y + 0.12, 0.19]);
  // Cap full of fine holes
  k.add('mesh', join(put(cyl(0.05, 0.05, 'steelDark'), 0, y - 0.11, 0.11), ...[0, 1, 2].map((i) => put(hoop(0.05, 0.004, 'steel', { seg: 14 }), 0, y - 0.108 + i * 0.018, 0.11)), ...(isHigh() ? Array.from({ length: 10 }, (_, i) => rod([0.052 * Math.cos(i * 0.628), y - 0.11, 0.11 + 0.052 * Math.sin(i * 0.628)], [0.052 * Math.cos(i * 0.628), y - 0.06, 0.11 + 0.052 * Math.sin(i * 0.628)], 0.0035, 'steel', 4)) : [])));
  k.label('mesh', [0, y - 0.09, 0.165]);
  if (id === 'gd-holder') k.add('rain-shield', join(put(revolve([[0.2, 0], [0.21, 0.01], [0.03, 0.1], [0, 0.1]], 'steel'), 0, y + 0.24, 0.11), rod([0, y + 0.3, 0], [0, y + 0.3, 0.11], 0.012, 'steelDark', 6)));
  if (id === 'gd-filling') k.add('horn', put(revolve([[0.02, 0], [0.035, 0.03], [0.1, 0.17], [0.09, 0.17], [0.02, 0.04]], 'warnRed'), 0, 1.55, 0.04, Math.PI / 2));
  const box0 = 0.55;
  k.add('junction-box', join(put(casing(0.17, 0.2, 0.1, 'claddingDark', 0.01), 0, box0, 0.08), ...[-0.05, 0.05].map((x) => put(cyl(0.015, 0.03, 'steel'), x, box0 - 0.03, 0.08))));
  k.add('cable', join(rod([0.05, 0.06, 0.08], [0.05, box0 - 0.02, 0.08], 0.011, 'rubber', 6), tube([[-0.05, box0 + 0.2, 0.08], [-0.06, box0 + 0.28, 0.06], [-0.06, y - 0.05, 0.05], [-0.04, y + 0.02, 0.08]], 0.011, 'rubber', { seg: 6 })));
  k.label('cable', [0.05, 0.3, 0.09]);
  // Three lamps, one above the other, so the place tells as much as the colour: gas-free, warning, shutdown
  const paints = ['lampGreen', 'lampAmber', 'lampRed'] as const;
  const at = (i: number): number => h - 0.38 + i * 0.1;
  k.add('warning-lamp', join(...paints.map((_, i) => put(cyl(0.052, 0.085, 'lampOff'), 0, at(i))), ...[0, 1, 2, 3].map((i) => put(cyl(0.06, 0.012, 'steelDark'), 0, at(i) - 0.014))));
  const lit = paints.map((p, i) => { const m = k.add('warning-lamp', put(cyl(0.056, 0.085, p), 0, at(i)), { role: 'moving' }); m.visible = !i; return m; });
  k.label('warning-lamp', [0, h - 0.2, 0.06]);
  // Leaking gas that drifts past on the usual wind; as much as the detector reads
  const a = (rotation * Math.PI) / 180;
  const [wx, wz] = [-SITE.windFrom[0], -SITE.windFrom[2]];
  const [dx, dz] = [wx * Math.cos(a) - wz * Math.sin(a), wx * Math.sin(a) + wz * Math.cos(a)];
  const haze = MAT.glass.clone();
  haze.opacity = 0.3;
  const drift = k.swarm('gas', ball(1, mix(MEDIA['raw-biogas'].colour as Paint, 'white', 0.35), 14), 26, 0.17, (u, i, p) => { const s = 5 * u - 3.4; const side = (chance(i, 1) - 0.5) * (0.6 + 0.9 * u); p[0] = dx * s - dz * side; p[1] = y - 0.1 + 0.9 * (chance(i, 2) - 0.5); p[2] = dz * s + dx * side; }, { role: 'always', material: haze });
  const seen = follower(1.5);
  return k.finish({
    labelAnchor: [0, h + 0.3, 0], dispose: () => haze.dispose(),
    update: (f) => {
      const lel = f.sim.state.lel[id] ?? 0;
      const state = lel >= HIGH ? 2 : lel >= LOW ? 1 : 0;
      lit.forEach((m, i) => { m.visible = i === state; });
      drift(f.dt * 0.12, seen(lel < 1 ? 0 : lel / HIGH, f.dt));
    },
  });
};

export const stopButton: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const { id } = ctx.item;
  k.add('post', join(put(box(0.4, 0.1, 0.4, 'plinth'), 0, 0), put(post(1.08, 0.035, 'safety'), 0, 0.08)));
  k.label('post', [0, 0.6, 0.04]);
  k.add('button', join(put(casing(0.26, 0.3, 0.13, 'safety', 0.02), 0, 1.0, 0.06), put(cyl(0.085, 0.02, 'steelDark'), 0, 1.15, 0.125, Math.PI / 2)));
  const knob = k.add('button', put(join(cyl(0.035, 0.05, 'steelDark'), put(revolve([[0, 0], [0.07, 0], [0.075, 0.02], [0.045, 0.04], [0, 0.045]], 'fire', { crease: 0.9 }), 0, 0.045)), 0, 0, 0, Math.PI / 2), { role: 'moving', at: [0, 1.15, 0.14] });
  k.label('button', [0, 0.05, 0.07], knob);
  const plate = (paint: Paint) => join(put(casing(0.32, 0.3, 0.02, paint, 0.008), 0, 1.36, 0.01), put(box(0.05, 0.34, 0.03, 'steelDark'), 0, 1.12, -0.02));
  // Each post has the extra its text speaks of
  let flap: THREE.Mesh | null = null;
  if (id === 'esd-digestion') {
    flap = k.add('cover', join(put(box(0.25, 0.02, 0.14, 'steel'), 0, 0, 0.07), ...[-0.115, 0.115].map((x) => put(box(0.02, 0.24, 0.12, 'steel'), x, -0.24, 0.08))), { role: 'moving', at: [0, 1.32, 0.12] });
    flap.add(new THREE.Mesh(put(box(0.25, 0.24, 0.008, 'white'), 0, -0.24, 0.14), MAT.glass)); // clear front
    k.label('cover', [0.1, 0.01, 0.1], flap);
  }
  if (id === 'esd-holder') k.add('sign', join(plate('fire'), put(sign('STOP', 0.1, 'white').scale(1, 1, 0.2), 0, 1.46, 0.024)));
  if (id === 'esd-dispatch') k.add('picture-sign', join(plate('fire'), put(cyl(0.05, 0.012, 'white'), -0.07, 1.51, 0.02, Math.PI / 2), put(cyl(0.032, 0.018, 'fire'), -0.07, 1.51, 0.02, Math.PI / 2), // a hand that pushes a button
    put(box(0.1, 0.035, 0.012, 'white'), 0.03, 1.493, 0.026), put(casing(0.07, 0.1, 0.014, 'white', 0.005), 0.105, 1.45, 0.026)));
  const pressed = id === 'esd-upgrading' ? signal(k, 'status-lamp', (p) => put(cyl(0.035, 0.07, p, 0.028), 0, 1.3, 0.06), 'lampGreen', 'lampRed') : null;
  const push = follower(6);
  return k.finish({
    labelAnchor: [0, 1.9, 0],
    update: (f) => {
      const { esd, esdCause } = f.sim.state;
      // A shutdown started by a gas detector leaves the buttons out. The engine does not say which button was pushed, so all go in together
      const s = push(esd && esdCause === 'operator' ? 1 : 0, f.dt);
      knob.position.z = 0.14 - 0.035 * s;
      if (flap) flap.rotation.x = -2.3 * s;
      pressed?.(esd);
    },
  });
};
