/** Small helper that collects the pieces of one machine and returns the finished Machine. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { roundCorners } from '../core/route';
import { MAT, WedgeCut, chance, isHigh, join, mix, nozzle, pipeRadius, pipeRun, place, pond, ripple, shade, sheet } from '../parts';
import type { Geo, Paint } from '../parts';
import type { BuildContext, FrameContext, Machine, Role } from './types';

export interface AddOptions {
  role?: Role;
  /** Outer piece that a cutaway may slice */
  shell?: boolean;
  /** Where the piece sits. Moving pieces turn about this point */
  at?: Vec3;
  /** How far the piece travels when the machine is taken apart, metres */
  explode?: Vec3;
  material?: THREE.Material;
  /** Draw this many copies at once; set them with place() or lay() in update(). They start hidden */
  count?: number;
  /** Hang the piece on this object, for example a cut edge, instead of on the part */
  to?: THREE.Object3D;
}
export interface FinishOptions {
  cutFacing?: number;
  /** Wedge size in radians */
  cutAngle?: number;
  cutCentre?: Vec3;
  /** Runs with the cut amount 0..1, for anything besides the wedge */
  onCut?: (t: number) => void;
  update?: (ctx: FrameContext) => void;
  labelAnchor?: Vec3;
  shapes?: Machine['shapes'];
  focus?: Machine['focus'];
  enclosed?: boolean;
  through?: boolean;
  side?: number;
  carrier?: THREE.Group;
  dispose?: () => void;
}

export class Kit {
  readonly group = new THREE.Group();
  readonly parts: Record<string, THREE.Group> = {};
  /** Where new parts are added. Point it at an inner group to build a machine in a turned frame */
  root: THREE.Object3D = this.group;
  private readonly shells: THREE.Mesh[] = [];
  private readonly moves: Array<{ o: THREE.Object3D; home: THREE.Vector3; by: THREE.Vector3; after: number }> = [];
  private readonly cutEdges: Record<string, [THREE.Group, THREE.Group]> = {};
  private readonly labels: Record<string, THREE.Object3D[]> = {};
  constructor(readonly ctx: BuildContext) { this.group.name = ctx.item.id; }

  /** Group for a named part, made on first use. */
  part(key: string): THREE.Group {
    let p = this.parts[key];
    if (!p) {
      p = this.parts[key] = new THREE.Group();
      p.name = key;
      this.root.add(p);
    }
    return p;
  }
  /** More names for a part that already exists, when the explanation text uses another word for it. */
  alias(key: string, ...names: readonly string[]): void {
    const p = this.parts[key];
    if (p) for (const n of names) this.parts[n] ??= p;
  }
  /** Add a piece to a named part. Returns the mesh, so moving pieces can be turned in update(). */
  add(key: string, geo: Geo, o: AddOptions = {}): THREE.Mesh {
    const material = o.material ?? (o.shell ? MAT.shell : MAT.solid);
    const m = o.count ? new THREE.InstancedMesh(geo, material, o.count) : new THREE.Mesh(geo, material);
    if (m instanceof THREE.InstancedMesh) { m.instanceMatrix.array.forEach((_, i, all) => { all[i] = i % 16 === 15 ? 1 : 0; }); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; }
    if (o.at) m.position.set(...o.at);
    if (o.role) m.userData.role = o.role;
    if (o.shell) this.shells.push(m);
    (o.to ?? this.part(key)).add(m);
    if (o.explode) this.moves.push({ o: m, home: m.position.clone(), by: new THREE.Vector3(...o.explode), after: 0 });
    return m;
  }
  /** Let a whole part travel when exploded. `after` = share of the slider that passes before it starts, so parts leave in order. */
  explode(key: string, by: Vec3, after = 0): void {
    const p = this.part(key);
    this.moves.push({ o: p, home: p.position.clone(), by: new THREE.Vector3(...by), after });
  }
  /**
   * Two frames of a part that lie in the two cut faces: x runs outward from the axis, y up, z = 0 is the face. They turn with the cut and
   * are hidden while the machine is closed. The open side is at +z on the first and at -z on the second.
   */
  edges(key: string): [THREE.Group, THREE.Group] {
    let e = this.cutEdges[key];
    if (!e) {
      e = this.cutEdges[key] = [new THREE.Group(), new THREE.Group()];
      for (const g of e) g.visible = false;
      this.part(key).add(...e);
    }
    return e;
  }
  /** Show what a wall is made of, or how full a tank is: the same flat piece (see sheet()) on both cut faces. */
  section(key: string, geo: Geo, o: AddOptions = {}): THREE.Mesh[] {
    return this.edges(key).map((to, i) => {
      const [x, y, z] = o.at ?? [0, 0, 0];
      return this.add(key, geo, { role: 'inside', material: MAT.shell, to, ...o, at: [x, y, z + (i ? -0.012 : 0.012)] }); // just proud of the sliced edge, or the two would flicker
    });
  }
  /** Where the name of a part points when the machine is open. Without this it is the top of the part. Give several to use the first one in sight. */
  label(key: string, at: Vec3, on: THREE.Object3D = this.part(key)): void {
    const o = new THREE.Object3D();
    o.position.set(...at);
    on.add(o);
    (this.labels[key] ??= []).push(o);
  }
  /** A flanged stub at every pipe port, so routes meet the machine. depth: how far each stub reaches back into the body. */
  nozzles(key = 'connections', depth: number | Record<string, number> = 0.25): void {
    for (const [name, port] of Object.entries(this.ctx.item.ports)) {
      const line = this.ctx.lines[name];
      if (!line || (line.connection.kind !== 'pipe' && line.connection.kind !== 'hose')) continue;
      this.add(key, nozzle(port, line.dn, typeof depth === 'number' ? depth : (depth[name] ?? 0.25)));
    }
  }
  /** Flanged connection at one port with pipework from it through square-cornered points to the machine body. */
  lead(key: string, portName: string, points: readonly Vec3[], paint: Paint = 'steel', dn = this.ctx.lines[portName]?.dn ?? 50): THREE.Mesh {
    const port = this.ctx.item.ports[portName]!;
    return this.add(key, join(nozzle(port, dn, 0.06, paint), pipeRun(roundCorners([port.pos, ...points], pipeRadius(dn) * 2.4, 5), dn, paint)));
  }

  /**
   * Liquid in a round tank of inner radius R: a surface plus the two faces that show its depth where the tank is cut open.
   * Returns a function that sets the level (height above the base); give it the frame too and the surface moves gently.
   * The liquid is only drawn while the tank is open.
   */
  liquid(key: string, R: number, paint: Paint, floor = 0.15, material: THREE.Material = MAT.shell): (level: number, f?: FrameContext) => void {
    const top = this.add(key, pond(R, mix(paint, 'white', 0.22)), // paler than the cut faces, so that the level shows
      { role: 'inside', shell: true, material });
    const face = shade(sheet([[0, 0], [R, 0], [R, 1], [0, 1]], paint), mix(paint, 'steelDark', 0.45), mix(paint, 'white', 0.08), (_x, y) => y);
    const sides = this.section(key, face, { material, at: [0, floor, 0] });
    return (level, f) => {
      top.position.y = Math.max(floor + 0.02, level);
      for (const s of sides) s.scale.y = Math.max(0.01, level - floor);
      if (f?.inside) ripple(top.geometry, f.time, 0.16);
    };
  }

  /**
   * Drops or lumps that travel through the open machine. path(u, i, at) writes where piece i is at u = 0 (start) to 1 (end).
   * Returns run(step, amount): how far to move them on, as a share of the path, and how much there is, 0..1.
   */
  swarm(key: string, geo: Geo, count: number, size: number, path: (u: number, i: number, at: [number, number, number]) => void, o: AddOptions = {}): (step: number, amount: number) => void {
    const n = isHigh() ? count : Math.ceil(count / 2);
    const m = this.add(key, geo, { role: 'inside', ...o, count: n }) as THREE.InstancedMesh;
    const at: [number, number, number] = [0, 0, 0];
    let gone = 0;
    return (step, amount) => {
      m.visible = amount > 0.01;
      if (!m.visible) return;
      gone = (gone + step) % 1;
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.8 * chance(i, 21)) / n + gone) % 1;
        path(u, i, at);
        place(m, i, at[0], at[1], at[2], size * (0.7 + 0.6 * chance(i, 22)) * Math.min(1, amount) * Math.min(1, u * 12, (1 - u) * 12));
      }
      m.instanceMatrix.needsUpdate = true;
    };
  }

  /** Default way apart for machines that list no travel of their own: every part moves out from the middle and up. */
  private spread(): void {
    const c = new THREE.Vector3();
    for (const [key, p] of Object.entries(this.parts)) {
      new THREE.Box3().setFromObject(p).getCenter(c);
      if (p.children.length) this.explode(key, [c.x * 0.9, Math.max(0, c.y - 0.3) * 0.55, c.z * 0.9]);
    }
  }

  finish(o: FinishOptions = {}): Machine {
    const { size, major } = this.ctx.item;
    if (major && !this.moves.length) this.spread();
    const home = o.cutFacing ?? Math.PI / 4;
    const angle = o.cutAngle ?? 2.1;
    const [cx, , cz] = o.cutCentre ?? [0, 0, 0];
    const cut = this.shells.length ? new WedgeCut(this.group, this.shells, { facing: home, angle, ...(o.cutCentre ? { centre: o.cutCentre } : {}) }) : null;
    let facing = home;
    let now = 0;
    const setCutaway = (t: number): void => {
      now = t;
      cut?.set(t);
      for (const pair of Object.values(this.cutEdges)) pair.forEach((e, i) => {
        e.visible = t > 0.001;
        e.position.set(cx, 0, cz);
        e.rotation.y = -(facing + (i ? 1 : -1) * (angle / 2) * t);
      });
      o.onCut?.(t);
    };
    const box = new THREE.Box3();
    for (const [key, p] of Object.entries(this.parts)) if (!this.labels[key] && p.children.length) {
      box.setFromObject(p);
      this.label(key, [(box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2]);
    }
    const machine: Machine = {
      group: this.group,
      parts: this.parts,
      partLabels: this.labels,
      labelAnchor: new THREE.Vector3(...(o.labelAnchor ?? [0, size[1] + 0.3, 0])),
      ...(cut || o.onCut ? { setCutaway, cutFacing: home } : {}),
      ...(cut ? {
        turnCut: (at?: number, beside = false) => { facing = at === undefined ? home : beside ? at - angle / 2 : at; cut.o.facing = facing; machine.cutFacing = facing; },
        removes: (x: number, z: number) => {
          const off = Math.atan2(z - cz, x - cx) - facing;
          return now > 0.5 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < angle / 2 - 0.06;
        },
      } : {}),
      ...(this.moves.length ? { setExploded: (t: number) => { for (const m of this.moves) m.o.position.copy(m.home).addScaledVector(m.by, Math.max(0, t - m.after) / (1 - m.after)); } } : {}),
      ...(o.update ? { update: o.update } : {}),
      ...(o.shapes ? { shapes: o.shapes } : {}),
      ...(o.focus ? { focus: o.focus } : {}),
      ...(o.enclosed ? { enclosed: true } : {}),
      ...(o.through ? { through: true } : {}),
      ...(o.side !== undefined ? { side: o.side } : {}),
      ...(o.carrier ? { carrier: o.carrier } : {}),
      dispose: () => { cut?.dispose(); o.dispose?.(); },
    };
    return machine;
  }
}

/** Calm visual turning speeds, radians per real second at machine speed 1. Real shafts turn far too fast to follow. */
export const SPIN = { slow: 0.7, medium: 2.4, fast: 5 } as const;
