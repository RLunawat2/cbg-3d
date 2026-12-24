/** Calm outline round the selected or hovered thing, and a soft tint for one part. No glow, no pulsing. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Geo } from './parts';

export const SELECT_COLOUR = '#2f5f86';
export const HOVER_COLOUR = '#6d8ea6';

function outlineMaterial(colour: string, px: number, size: { value: THREE.Vector2 }): THREE.ShaderMaterial {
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
  });
}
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
  private mesh: THREE.Mesh | null = null;
  private readonly material: THREE.ShaderMaterial;
  constructor(private readonly scene: THREE.Object3D, colour: string, px: number, size: { value: THREE.Vector2 }) { this.material = outlineMaterial(colour, px, size); }
  /** `g` is in the frame given by `matrix`, or hangs on `parent` and moves with it; the outline takes ownership of nothing */
  show(g: Geo | null, matrix?: THREE.Matrix4, parent = this.scene): void {
    this.clear();
    if (!g || !g.getAttribute('position').count) return;
    this.mesh = new THREE.Mesh(hull(g), this.material);
    this.mesh.matrixAutoUpdate = false;
    if (matrix) this.mesh.matrix.copy(matrix);
    this.mesh.renderOrder = 1;
    parent.add(this.mesh);
  }
  clear(): void { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh = null; } }
  dispose(): void { this.clear(); this.material.dispose(); }
}
