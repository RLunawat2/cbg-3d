/**
 * Looking into an open machine: everything of the plant that stands between the camera and its box is drawn see-through.
 * Worked out per pixel in the one shader all matte materials share, so that it works for pipes, posts, neighbours and flow marks alike.
 */
import * as THREE from 'three';

/** Box of the open machine (min x y z, max x y z) and how far the rest gives way, 0..1. Read by every Lambert material */
const box = new Float32Array(7);
/** What is left of a thing in front: a pale hint, never nothing */
const LEFT = 0.25;

const { lambert } = THREE.ShaderLib;
lambert.uniforms.uSee = { value: box }; // three.js copies uniforms per material, but shares a typed array
lambert.fragmentShader = lambert.fragmentShader
  .replace('void main() {', 'uniform float uSee[7];\nvoid main() {')
  .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  if (uSee[6] > 0.0) {
    vec3 toPixel = -vViewPosition * mat3(viewMatrix);
    vec3 a = (vec3(uSee[0], uSee[1], uSee[2]) - cameraPosition) / toPixel;
    vec3 b = (vec3(uSee[3], uSee[4], uSee[5]) - cameraPosition) / toPixel;
    vec3 near = min(a, b);
    vec3 far = max(a, b);
    float enter = max(near.x, max(near.y, near.z));
    // The box lies on this line of sight, and beyond the pixel
    if (enter > 1.0 && enter < min(far.x, min(far.y, far.z))) gl_FragColor.a *= 1.0 - ${(1 - LEFT).toFixed(2)} * uSee[6];
  }`);
/** Solid things have no real transparency: the amount becomes a share of the samples in each pixel, which needs no sorting. */
export function mayGiveWay<T extends THREE.Material>(m: T): T { m.alphaToCoverage = true; return m; }

export function lookInto(b: THREE.Box3 | null, amount: number): void {
  if (b) box.set([...b.min.toArray(), ...b.max.toArray()]);
  box[6] = b ? amount : 0;
}
