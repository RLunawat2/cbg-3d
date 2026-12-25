/**
 * Moving markers that show which way and how fast each line flows. Four draw calls for the whole plant: arrow heads and arrow marks on pipes, long and cut feed on belts.
 * Speed follows sim.flows[flowKey].fraction. No flow: the markers stand still and turn grey.
 */
import * as THREE from 'three';
import { CONNECTIONS, getItem } from '../data/equipment';
import type { Connection, Vec3 } from '../data/equipment';
import { MEDIA } from '../data/media';
import type { MediumId } from '../data/media';
import type { Sim } from '../sim';
import { newSample } from './core/route';
import type { RoutePath } from './core/route';
import { FEED_PAINTS, feedOf, shares } from './core/recipe';
import { ball, chance, colourOf, faces, join, mix, pipeRadius, revolve, rod, withDetail } from './parts';
import type { Detail, Geo, Paint } from './parts';
import { mayGiveWay } from './see';
import { isBelt, isBuried, onPath } from './pipes';

/** Metres per real second at a normal day's flow. The fastest any marker moves is 1.5 times this. */
export const FLOW_SPEED = 1.5;
/** Below this share of normal flow a line counts as stopped */
export const STOPPED = 0.004;
/** How far the markers move in dt seconds. */
export const markerStep = (fraction: number, dt: number): number => (fraction > STOPPED ? Math.max(0.12, Math.min(1.5, fraction)) * FLOW_SPEED * dt : 0);

/** Gas runs both ways in the pipes of the VPSA vessels, at different times: they are emptied at the bottom and refilled from the top. Share of normal flow running back now. */
export function backflow(sim: Sim, c: Connection): number {
  if (!c.flowKey.startsWith('vpsa')) return 0;
  const { valves } = sim.vessels[['vpsaA', 'vpsaB', 'vpsaC', 'vpsaD'].indexOf(c.flowKey)]!;
  if (c.id.endsWith('bottom')) return valves.blowdown || valves.vacuum ? sim.flows.offGas.fraction : 0;
  return valves.repressurise ? 0.4 * sim.flows.productGas.fraction : 0;
}

interface Track {
  readonly c: Connection; readonly path: RoutePath; readonly first: number; readonly count: number; readonly gap: number;
  readonly radius: number; readonly pipe: number; readonly lump: boolean; readonly long: boolean; readonly hidden: boolean;
  /** Distances along the path where a valve or meter sits; markers shrink away there */
  readonly gaps: readonly number[];
  shift: number; look: string; mix: number; on: boolean; ghost: boolean; away: boolean;
}

/** Where the items on a line sit along its rounded path. */
function gapsOf(c: Connection, path: RoutePath): number[] {
  return c.inline.map(({ item, at }) => (getItem(item).type === 'gas-detector' || getItem(item).type === 'estop' ? -10 : onPath(c, path, at)));
}

/** Four arrow marks round a pipe of radius 1 along +y, tips up. `n` = steps per half mark */
export function chevrons(n: number): Geo {
  const at = (i: number, y: number): Vec3 => { const a = (i * Math.PI) / (4 * n); return [Math.cos(a), y, Math.sin(a)]; };
  return faces(Array.from({ length: 8 * n }, (_, i) => {
    const tip = (k: number): number => 0.45 - 0.75 * Math.abs(((k / n) % 2) - 1); // 1 in the middle of a mark
    const [p, q] = [tip(i), tip(i + 1)];
    return [at(i, p - 0.4), at(i, p), at(i + 1, q), at(i + 1, q - 0.4)] as const;
  }), 'white');
}

export class FlowMarkers {
  readonly group = new THREE.Group();
  readonly count: number;
  private readonly tracks: Track[] = [];
  private readonly arrows: THREE.InstancedMesh;
  /** Up close the markers are arrow marks lying on the pipe, like the painted ones on real pipework */
  private readonly collars: THREE.InstancedMesh;
  /** Cut feed on the belts, and the long feed on the belt before the shredder */
  private readonly lumps: THREE.InstancedMesh;
  private readonly tufts: THREE.InstancedMesh;
  private readonly material = mayGiveWay(new THREE.MeshLambertMaterial({ name: 'markers' }));
  private readonly s = newSample();
  private readonly colour = new THREE.Color();

  constructor(paths: ReadonlyMap<string, RoutePath>, detail: Detail) {
    let [arrows, lumps, tufts] = [0, 0, 0];
    for (const c of CONNECTIONS) {
      if (c.kind === 'haul') continue; // the tractor shows this one
      const path = paths.get(c.id)!;
      const lump = isBelt(c);
      const want = (lump ? 0.36 : c.kind === 'cable' ? 5 : path.length < 5 ? 0.9 : path.length < 14 ? 1.8 : 3) * (detail === 'low' ? 1.7 : 1);
      const long = c.id === 'bunker-to-shredder';
      const count = Math.max(1, Math.round(path.length / want));
      this.tracks.push({ c, path, first: long ? tufts : lump ? lumps : arrows, count, gap: path.length / count, radius: lump ? c.dn / (long ? 2300 : c.flowKey === 'rejects' ? 6000 : 2900) : pipeRadius(c.dn) * 1.6 + 0.03, pipe: pipeRadius(c.dn), lump, long, hidden: isBuried(c), gaps: gapsOf(c, path), shift: 0, look: '', mix: -1, on: true, ghost: false, away: false });
      if (long) tufts += count; else if (lump) lumps += count; else arrows += count;
    }
    this.count = arrows + lumps + tufts;
    // Arrow head along +y, tip up
    const cone = withDetail(detail, () => revolve([[0, -0.5], [1, -0.5], [1, -0.38], [0.1, 0.5], [0, 0.5]], 'white', { seg: detail === 'high' ? 14 : 7 }));
    const collar = withDetail(detail, () => chevrons(detail === 'high' ? 6 : 3));
    // Cut feed: a soft heap of short bits. Long feed: stalks that stick out on all sides
    const bed = (): Geo => ball(0.72, 'white', 8).scale(1, 0.5, 1);
    const cut = withDetail(detail, () => join(bed().scale(0.75, 0.7, 0.75), ...Array.from({ length: detail === 'high' ? 40 : 12 }, (_, i) => { const [a, r] = [i * 2.4, 1.2 * Math.sqrt((i + 0.5) / (detail === 'high' ? 40 : 12))]; const [x, z, q] = [r * Math.cos(a), r * Math.sin(a), i * 1.7]; const y = 0.03 + 0.3 * Math.max(0, 1 - r * r); return rod([x - 0.13 * Math.cos(q), y, z - 0.13 * Math.sin(q)], [x + 0.13 * Math.cos(q), y + 0.05, z + 0.13 * Math.sin(q)], 0.05, 'white', 3); })));
    const uncut = withDetail(detail, () => join(bed(), ...Array.from({ length: detail === 'high' ? 9 : 4 }, (_, i) => { const [a, y] = [i * 2.4, 0.05 + 0.3 * chance(i, 1)]; const [dx, dz] = [1.25 * Math.cos(a), 1.25 * Math.sin(a)]; return rod([-dx, y, -dz], [dx, y + 0.25 * (chance(i, 2) - 0.3), dz], 0.05, 'white', 3); })));
    this.arrows = new THREE.InstancedMesh(cone, this.material, Math.max(1, arrows));
    this.collars = new THREE.InstancedMesh(collar, this.material, Math.max(1, arrows));
    this.lumps = new THREE.InstancedMesh(cut, this.material, Math.max(1, lumps));
    this.tufts = new THREE.InstancedMesh(uncut, this.material, Math.max(1, tufts));
    for (const m of [this.arrows, this.collars, this.lumps, this.tufts]) {
      m.frustumCulled = false; // spread over the whole site
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, this.colour);
      this.group.add(m);
    }
  }
  setFilter(media: ReadonlySet<MediumId> | null): void { for (const t of this.tracks) t.on = !media || media.has(t.c.medium); }
  /** Lines shown on top of everything also show their markers when they are buried. */
  setGhosts(ids: readonly string[]): void { for (const t of this.tracks) t.ghost = ids.includes(t.c.id); }
  /** Take a line out of the picture for a while. */
  show(id: string, on: boolean): void { for (const t of this.tracks) if (t.c.id === id) t.away = !on; }
  /** Current marker position of a line, 0..1 of a gap: for tests */
  shiftOf(id: string): number { return this.tracks.find((t) => t.c.id === id)?.shift ?? 0; }

  /** @param px metres per pixel at one metre distance */
  update(sim: Sim, dt: number, camera: THREE.Camera, px: number): void {
    const [cx, cy, cz] = [camera.position.x, camera.position.y, camera.position.z];
    const s = this.s;
    const part = shares(sim.controls);
    const recipe = part[0] * 7 + part[1];
    for (const t of this.tracks) {
      const back = backflow(sim, t.c);
      const way = back > STOPPED ? -1 : 1;
      const flow = back || sim.flows[t.c.flowKey].fraction;
      const stopped = flow <= STOPPED;
      t.shift = (t.shift + 1 + (way * markerStep(flow, dt)) / t.gap) % 1;
      const medium = way < 0 && t.c.id.endsWith('bottom') ? 'off-gas' : t.c.medium;
      const look = stopped ? 'stopped' : medium;
      if (look !== t.look || (t.lump && recipe !== t.mix)) {
        t.look = look;
        t.mix = recipe;
        const base = MEDIA[medium].colour as Paint;
        this.colour.copy(colourOf(stopped ? mix('steelDark', 'steel', 0.5) : t.lump ? base : mix(base, 'white', 0.72)));
        for (const m of t.long ? [this.tufts] : t.lump ? [this.lumps] : [this.arrows, this.collars]) {
          // Feed shows its recipe, and keeps its colour while the belt stands
          for (let i = 0; i < t.count; i++) m.setColorAt(t.first + i, t.lump && t.c.flowKey === 'feed' ? colourOf(FEED_PAINTS[feedOf(chance(i, 41), part)]) : this.colour);
          m.instanceColor!.needsUpdate = true;
        }
      }
      const show = t.on && !t.away && (!t.hidden || t.ghost) && !(t.lump && stopped && t.c.flowKey === 'cotton');
      for (let i = 0; i < t.count; i++) {
        const at = (i + t.shift) * t.gap;
        const k = (t.first + i) * 16;
        t.path.sample(at, s);
        const away = Math.hypot(s.x - cx, s.y - cy, s.z - cz);
        // At least about 9 px wide on screen, but never so big that it hides the pipework
        const r = Math.max(t.radius, Math.min(0.62, t.radius * 3.2, 4.6 * px * away));
        // Fade in and out at the ends instead of popping
        let edge = Math.min(1, at / 0.35, (t.path.length - at) / 0.35);
        for (let g = 0; g < t.gaps.length; g++) edge = Math.min(edge, Math.max(0, (Math.abs(at - t.gaps[g]!) - 0.3 - r) / 0.25));
        let w = show && edge > 0 ? r * edge : 0;
        // Frame with y along the pipe (arrows) or y up (lumps)
        const near = !t.lump && r < t.radius * 1.25;
        // A mark keeps its size, or it would sink into the pipe
        if (near) w = w > 0.5 * r ? t.pipe * 1.05 + 0.004 : 0;
        const l = w * (t.lump || near ? 1 : 2.7);
        const e = (t.long ? this.tufts : t.lump ? this.lumps : near ? this.collars : this.arrows).instanceMatrix.array as Float32Array;
        if (!t.lump) (near ? this.arrows : this.collars).instanceMatrix.array.fill(0, k, k + 15);
        const [yx, yy, yz] = t.lump ? [0, 1, 0] : [s.dx * way, s.dy * way, s.dz * way];
        let [ax, ay, az] = Math.abs(yy) > 0.9 ? [1, 0, 0] : [-yz, 0, yx];
        const n = Math.hypot(ax, ay, az) || 1;
        ax /= n; ay /= n; az /= n;
        e[k] = ax * w; e[k + 1] = ay * w; e[k + 2] = az * w; e[k + 3] = 0;
        e[k + 4] = yx * l; e[k + 5] = yy * l; e[k + 6] = yz * l; e[k + 7] = 0;
        e[k + 8] = (ay * yz - az * yy) * w; e[k + 9] = (az * yx - ax * yz) * w; e[k + 10] = (ax * yy - ay * yx) * w; e[k + 11] = 0;
        e[k + 12] = s.x; e[k + 13] = s.y + (t.lump ? w * 0.3 - 0.06 : 0); e[k + 14] = s.z; e[k + 15] = 1;
      }
    }
    this.arrows.instanceMatrix.needsUpdate = true;
    this.collars.instanceMatrix.needsUpdate = true;
    this.lumps.instanceMatrix.needsUpdate = true;
    this.tufts.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { for (const m of [this.arrows, this.collars, this.lumps, this.tufts]) { m.geometry.dispose(); m.dispose(); } this.material.dispose(); this.group.removeFromParent(); }
}
