/**
 * Draws all machines with a handful of draw calls. Each machine's still pieces are merged into one geometry per material and put in a
 * BatchedMesh, so every machine keeps its own culling, visibility and detail level but costs no draw call of its own.
 */
import * as THREE from 'three';
import { MAT, join } from './parts';
import type { Geo } from './parts';
import type { Machine, Role } from './machines/types';

export const roleOf = (o: THREE.Object3D, root: THREE.Object3D): Role => {
  for (let n: THREE.Object3D | null = o; n && n !== root; n = n.parent) if (n.userData.role) return n.userData.role as Role;
  return 'static';
};
const isGlass = (m: THREE.Mesh) => m.material === MAT.glass;
const isShared = (m: THREE.Mesh) => m.material === MAT.solid || m.material === MAT.shell || isGlass(m);

export interface MachineMeshes {
  /** In the batch while the machine is closed */ statics: THREE.Mesh[];
  moving: THREE.Mesh[]; always: THREE.Mesh[]; inside: THREE.Mesh[];
}
export function sortMeshes(m: Machine): MachineMeshes {
  const out: MachineMeshes = { statics: [], moving: [], always: [], inside: [] };
  m.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const role = roleOf(o, m.group);
    (role === 'inside' ? out.inside : role === 'always' ? out.always : role === 'moving' ? out.moving : isShared(o) ? out.statics : out.always).push(o);
  });
  return out;
}
/** One geometry in the machine's own frame from many meshes. */
export function bake(root: THREE.Object3D, meshes: readonly THREE.Mesh[]): Geo | null {
  if (!meshes.length) return null;
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert();
  return join(...meshes.map((m) => (m.geometry as Geo).clone().applyMatrix4(back.clone().multiply(m.matrixWorld))));
}

interface Entry { instance: number; near: number; far: number }
export interface BatchInput { id: string; matrix: THREE.Matrix4; near: Geo | null; far: Geo | null }

export class MachineBatch {
  readonly mesh: THREE.BatchedMesh;
  private readonly entries = new Map<string, Entry>();
  constructor(inputs: readonly BatchInput[], material: THREE.Material) {
    const used = inputs.filter((i) => i.near && i.near.getAttribute('position').count);
    const geos = used.flatMap((i) => (i.far ? [i.near!, i.far] : [i.near!]));
    const sum = (f: (g: Geo) => number) => geos.reduce((n, g) => n + f(g), 0);
    this.mesh = new THREE.BatchedMesh(Math.max(1, used.length), Math.max(3, sum((g) => g.getAttribute('position').count)), Math.max(3, sum((g) => g.index!.count)), material);
    for (const i of used) {
      const near = this.mesh.addGeometry(i.near!);
      const far = i.far ? this.mesh.addGeometry(i.far) : near;
      const instance = this.mesh.addInstance(near);
      this.mesh.setMatrixAt(instance, i.matrix);
      this.entries.set(i.id, { instance, near, far });
    }
    for (const g of geos) g.dispose();
    this.mesh.computeBoundingSphere();
  }
  show(id: string, on: boolean): void {
    const e = this.entries.get(id);
    if (e) this.mesh.setVisibleAt(e.instance, on);
  }
  setFar(id: string, far: boolean): void {
    const e = this.entries.get(id);
    if (e) this.mesh.setGeometryIdAt(e.instance, far ? e.far : e.near);
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.dispose(); }
}
