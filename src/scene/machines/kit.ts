/** Small helper that collects the pieces of one machine and returns the finished Machine. */
import * as THREE from 'three';
import type { Vec3 } from '../../data/equipment';
import { roundCorners } from '../core/route';
import { MAT, WedgeCut, around, cyl, faces, join, mix, nozzle, pipeRadius, pipeRun } from '../parts';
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
  enclosed?: boolean;
  dispose?: () => void;
}

export class Kit {
  readonly group = new THREE.Group();
  readonly parts: Record<string, THREE.Group> = {};
  /** Where new parts are added. Point it at an inner group to build a machine in a turned frame */
  root: THREE.Object3D = this.group;
  private readonly shells: THREE.Mesh[] = [];
  private readonly moves: Array<{ o: THREE.Object3D; home: THREE.Vector3; by: THREE.Vector3 }> = [];
  private readonly liquidSides: THREE.Mesh[] = [];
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
    const m = new THREE.Mesh(geo, o.material ?? (o.shell ? MAT.shell : MAT.solid));
    if (o.at) m.position.set(...o.at);
    if (o.role) m.userData.role = o.role;
    if (o.shell) this.shells.push(m);
    this.part(key).add(m);
    if (o.explode) this.moves.push({ o: m, home: m.position.clone(), by: new THREE.Vector3(...o.explode) });
    return m;
  }
  /** Let a whole part travel when exploded. */
  explode(key: string, by: Vec3): void {
    const p = this.part(key);
    this.moves.push({ o: p, home: p.position.clone(), by: new THREE.Vector3(...by) });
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
   * Returns a function that sets the level (height above the base). The liquid is only drawn while the tank is open.
   */
  liquid(key: string, R: number, paint: Paint, floor = 0.15): (level: number) => void {
    const top = this.add(key, cyl(R, 0.04, paint, R, around(R)), { role: 'inside', shell: true });
    const deep = mix(paint, 'steelDark', 0.3);
    const sides = [1, -1].map(() => this.add(key, faces([[[0, 0, 0], [R, 0, 0], [R, 1, 0], [0, 1, 0]]], deep, true), { role: 'inside', at: [0, floor, 0] }));
    this.liquidSides.push(...sides);
    return (level) => { top.position.y = Math.max(floor + 0.02, level); for (const s of sides) s.scale.y = Math.max(0.01, level - floor); };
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
    const facing = o.cutFacing ?? Math.PI / 4;
    const cut = this.shells.length ? new WedgeCut(this.group, this.shells, { facing, angle: o.cutAngle ?? 2.1, ...(o.cutCentre ? { centre: o.cutCentre } : {}) }) : null;
    const angle = o.cutAngle ?? 2.1;
    const setCutaway = (t: number): void => {
      cut?.set(t);
      this.liquidSides.forEach((s, i) => { s.rotation.y = -((cut?.o.facing ?? facing) + (i ? -1 : 1) * (angle / 2) * t); });
      o.onCut?.(t);
    };
    const machine: Machine = {
      group: this.group,
      parts: this.parts,
      labelAnchor: new THREE.Vector3(...(o.labelAnchor ?? [0, size[1] + 0.3, 0])),
      ...(cut || o.onCut ? { setCutaway, cutFacing: facing, ...(cut ? { turnCut: (f: number) => { cut.o.facing = f; machine.cutFacing = f; } } : {}) } : {}),
      ...(this.moves.length ? { setExploded: (t: number) => { for (const m of this.moves) m.o.position.copy(m.home).addScaledVector(m.by, t); } } : {}),
      ...(o.update ? { update: o.update } : {}),
      ...(o.shapes ? { shapes: o.shapes } : {}),
      ...(o.enclosed ? { enclosed: true } : {}),
      dispose: () => { cut?.dispose(); o.dispose?.(); },
    };
    return machine;
  }
}

/** Calm visual turning speeds, radians per real second at machine speed 1. Real shafts turn far too fast to follow. */
export const SPIN = { slow: 0.7, medium: 2.4, fast: 5 } as const;
