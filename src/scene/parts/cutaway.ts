/**
 * Opens a machine by slicing a wedge out of its outer pieces. Works on any mesh: it swaps the shared material for a private one
 * with two clipping planes, so nothing has to be rebuilt.
 */
import * as THREE from 'three';
import { MAT } from './palette';

export class WedgeCut {
  private readonly planes = [new THREE.Plane(), new THREE.Plane()];
  private readonly material: THREE.MeshLambertMaterial;
  private readonly meshes: THREE.Mesh[];
  private readonly at = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private on = false;
  /**
   * @param root the machine group (placed in the scene, so the cut follows its position and rotation)
   * @param meshes outer pieces to slice
   * @param o.facing direction the opening looks, radians in the machine's own plan: 0 = +x, PI/2 = +z (south)
   * @param o.angle size of the fully open wedge, radians (less than PI)
   */
  constructor(private readonly root: THREE.Object3D, meshes: readonly THREE.Mesh[], readonly o: { facing: number; readonly angle: number; centre?: readonly [number, number, number] }) {
    this.meshes = meshes.filter((m) => m.material === MAT.solid || m.material === MAT.shell);
    this.material = MAT.shell.clone();
    this.material.clippingPlanes = this.planes;
    this.material.clipIntersection = true;
  }
  /** 0 = closed, 1 = fully open */
  set(t: number): void {
    const on = t > 0.001;
    if (on !== this.on) for (const m of this.meshes) m.material = on ? this.material : MAT.shell;
    this.on = on;
    if (!on) return;
    this.root.updateWorldMatrix(true, false);
    this.at.set(...(this.o.centre ?? [0, 0, 0])).applyMatrix4(this.root.matrixWorld);
    const half = (this.o.angle / 2) * t;
    [1, -1].forEach((s, i) => {
      // Each plane holds the vertical axis and one edge of the wedge. Points inside the wedge are behind both planes and disappear
      const a = this.o.facing + s * half;
      this.normal.set(-s * Math.sin(a), 0, s * Math.cos(a)).transformDirection(this.root.matrixWorld);
      this.planes[i]!.setFromNormalAndCoplanarPoint(this.normal, this.at);
    });
  }
  dispose(): void { this.material.dispose(); }
}
