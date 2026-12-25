/**
 * The whole plant shares these few materials and named colours.
 * Colour is stored in the geometry (vertex colours), so one material draws everything and machines can be merged.
 */
import * as THREE from 'three';
import { mayGiveWay } from '../see';

/** Calm, matte, mid-tone. No pure white or black. */
export const PALETTE = {
  concrete: '#a8a498', concreteDark: '#8a877c', plinth: '#b3afa2',
  galvanised: '#99a2a3', steel: '#83908f', steelDark: '#5d686b', stainless: '#adb5b4', castIron: '#4e585c',
  tank: '#a9ae9f', tankBand: '#7f8a7c', membrane: '#8c9f8a', membraneInner: '#c0b48c', cladding: '#93a5a6', claddingDark: '#72868a',
  machine: '#5a7d92', machineDark: '#456070', motor: '#5f7f74', vessel: '#b0ada0', vesselBand: '#7b8794',
  roof: '#78899a', wall: '#c2bba6', wallDark: '#9f9883', door: '#5c6f78', window: '#5a7283', trim: '#6a7672',
  safety: '#c6a03e', fire: '#a84a3e', warnRed: '#b0554a', rubber: '#454b4c', timber: '#94795a', brass: '#b0934f',
  grass: '#8a9a5b', dung: '#6f5a41', pressMud: '#574a3c', straw: '#b39c5e', slurry: '#66692f', slurryTop: '#918e58', fibre: '#94785a', water: '#5f8fb0', carbon: '#4b4e4f', beads: '#c9b98f',
  lawn: '#94a077', lawnDark: '#839168', gravel: '#b3ac9a', asphalt: '#74787a', marking: '#d5d0bf', leaf: '#6f8a57', leafDark: '#5c774c', bark: '#7a6550',
  tractor: '#5f8453', trailer: '#a9663f', truck: '#5d7894', truckBed: '#8a8f8d', flame: '#d08a4a', flameCore: '#e0b36a',
  lampGreen: '#5f9a6c', lampAmber: '#c99a3f', lampRed: '#b8584b', lampOff: '#7c8481', white: '#d8d6cb',
  insulation: '#c9b27a', sand: '#b8a67e', foam: '#cdbf98', crust: '#8f7450', sour: '#96895a',
} as const;
export type PaintName = keyof typeof PALETTE;
/** A palette name, or a hex colour for things coloured by medium (see src/data/media.ts). */
export type Paint = PaintName | `#${string}`;

const cache = new Map<string, THREE.Color>();
/** Working-space colour. Shared object: copy it before changing it. */
export function colourOf(paint: Paint): THREE.Color {
  let c = cache.get(paint);
  if (!c) cache.set(paint, (c = new THREE.Color(paint in PALETTE ? PALETTE[paint as PaintName] : paint)));
  return c;
}
/** Mix two paints, returned as a hex paint. */
export function mix(a: Paint, b: Paint, t: number): Paint {
  return `#${colourOf(a).clone().lerp(colourOf(b), t).getHexString()}`;
}

/**
 * Shared materials. Never change them; clone if a machine needs its own (and dispose the clone).
 * Lambert has no highlight at all, so nothing can glare or sparkle.
 */
export const MAT = {
  /** Everything opaque */
  solid: mayGiveWay(new THREE.MeshLambertMaterial({ name: 'solid', vertexColors: true })),
  /** Thin walls that a cutaway opens: both sides are drawn once open */
  shell: mayGiveWay(new THREE.MeshLambertMaterial({ name: 'shell', vertexColors: true, side: THREE.DoubleSide })),
  /** Sight glasses, windows of the control room, mesh screens */
  glass: new THREE.MeshLambertMaterial({ name: 'glass', vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false }),
};

/**
 * A private material whose colours can slide towards one other colour: amount.value 0 = as painted, 1 = that colour.
 * For things that change with the plant (cooling pipes, souring slurry). Costs one draw call; free `material` in dispose.
 */
export function fading(to: Paint, from: THREE.MeshLambertMaterial = MAT.solid): { material: THREE.MeshLambertMaterial; amount: { value: number } } {
  const material = from.clone();
  const amount = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.uFadeTo = { value: colourOf(to) };
    s.uniforms.uFade = amount;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFadeTo; uniform float uFade;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uFadeTo, uFade);');
  };
  return { material, amount };
}
