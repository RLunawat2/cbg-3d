/** Calm outline round the selected or hovered thing, and a soft tint for one part. No glow, no pulsing. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Geo } from './parts';

export const SELECT_COLOUR = '#2f5f86';
export const HOVER_COLOUR = '#6d8ea6';
/** Name of every outline mesh, so that nobody takes one for a piece of a machine */
export const OUTLINE = 'outline';

function outlineMaterial(colour: string, px: number, size: { value: THREE.Vector2 }, ref: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'outline',
    uniforms: { uColour: { value: new THREE.Color(colour) }, uSize: size, uPx: { value: px } },
    vertexShader: `
      uniform vec2 uSize; uniform float uPx;
      void main() {
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vec2 d = (projectionMatrix * vec4(n, 0.0)).xy;
        float l = length(d);
        if (l > 1e-5) p.xy += d / l * uPx * 2.0 / uSize * p.w;
        gl_Position = p;
      }`,
    fragmentShader: `
      uniform vec3 uColour;
      void main() {
        gl_FragColor = vec4(uColour, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    stencilWrite: true, stencilRef: ref, stencilFunc: THREE.NotEqualStencilFunc,
  });
}
/** Marks every pixel the thing itself covers, so that the outline can only show around it: never on open sheets, cones or inside edges */
const cover = (ref: number): THREE.Material => new THREE.MeshBasicMaterial({ name: 'cover', side: THREE.DoubleSide, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: ref, stencilZPass: THREE.ReplaceStencilOp });
/** Same shape with shared, smoothed normals, so the outline stays closed at sharp edges. */
export function hull(g: Geo): Geo {
  const bare = new THREE.BufferGeometry();
  bare.setAttribute('position', g.getAttribute('position').clone());
  bare.setIndex(g.index!.clone());
  const out = mergeVertices(bare, 1e-3);
  bare.dispose();
  out.computeVertexNormals();
  return out;
}

export class Outline {
  private meshes: THREE.Mesh[] = [];
  private readonly material: THREE.ShaderMaterial;
  private readonly cover: THREE.Material;
  /** `ref`: a number of its own, 1 to 255 */
  constructor(private readonly scene: THREE.Object3D, colour: string, px: number, size: { value: THREE.Vector2 }, private readonly ref: number) { this.material = outlineMaterial(colour, px, size, ref); this.cover = cover(ref); }
  /** `g` is in the frame given by `matrix`, or hangs on `parent` and moves with it; the outline takes ownership of nothing */
  show(g: Geo | null, matrix?: THREE.Matrix4, parent = this.scene): void {
    this.clear();
    if (!g || !g.getAttribute('position').count) return;
    for (const m of this.add(g, parent)) {
      m.matrixAutoUpdate = false;
      if (matrix) m.matrix.copy(matrix);
    }
  }
  /** Outline moving pieces: each outline hangs on its own piece */
  follow(pieces: readonly THREE.Mesh[]): void { this.clear(); for (const p of pieces) this.add(p.geometry as Geo, p); }
  private add(g: Geo, to: THREE.Object3D): THREE.Mesh[] {
    const geo = hull(g);
    const pair = [this.cover, this.material].map((look, i) => {
      const m = new THREE.Mesh(geo, look);
      m.name = OUTLINE;
      m.renderOrder = 2 * this.ref + i; // after the plant, and all covers of one outline before the outline
      return m;
    });
    to.add(...pair);
    this.meshes.push(...pair);
    return pair;
  }
  clear(): void { for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); } this.meshes = []; }
  dispose(): void { this.clear(); this.material.dispose(); this.cover.dispose(); }
}
