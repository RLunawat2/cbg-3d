/** Loose feed: many small pieces in one draw call. The recipe in the controls decides which of them are grass, dung or press mud. */
import * as THREE from 'three';
import type { Controls } from '../../sim/types';
import { box, chance, colourOf, drop, isHigh, join, lamp, mix, place, put } from '../parts';
import type { Geo, Paint } from '../parts';
import { feedOf, shares } from '../core/recipe';
import type { Kit, AddOptions } from './kit';

const TONES = [['grass', mix('grass', 'straw', 0.45), mix('grass', 'leafDark', 0.35)], ['dung', mix('dung', 'straw', 0.2)], ['pressMud', mix('pressMud', 'dung', 0.4)]].map((l) => l.map((p) => colourOf(p as Paint)));

export class Pieces {
  readonly mesh: THREE.InstancedMesh;
  private readonly kind: Uint8Array;
  private last = -1;
  constructor(k: Kit, key: string, readonly n: number, o: AddOptions = {}, shape: Geo = drop('white')) {
    this.mesh = k.add(key, shape, { role: 'inside', count: n, ...o }) as THREE.InstancedMesh;
    this.kind = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, TONES[0]![i % 3]!);
  }
  /** Follow the recipe; does nothing while that stays the same */
  recipe(q: Controls): void {
    const part = shares(q);
    const [a, b] = part;
    if (a * 7 + b === this.last) return;
    this.last = a * 7 + b;
    for (let i = 0; i < this.n; i++) {
      const kind = (this.kind[i] = feedOf(chance(i, 41), part));
      this.mesh.setColorAt(i, TONES[kind]![i % TONES[kind]!.length]!);
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  /** One colour for all, for feed that does not follow the recipe */
  paint(p: Paint): void { for (let i = 0; i < this.n; i++) this.mesh.setColorAt(i, colourOf(mix(p, 'white', 0.18 * chance(i, 42)))); }
  /** Grass is a stalk of half length l along (dx, dy, dz); dung and press mud are lumps. s = 0 hides the piece */
  set(i: number, x: number, y: number, z: number, s: number, l: number, dx = 1, dy = 0, dz = 0): void {
    if (this.kind[i]) place(this.mesh, i, x, y, z, s * (0.035 + 0.025 * chance(i, 43)), s * 0.055, dx, dy, dz);
    else place(this.mesh, i, x, y, z, s * 0.014, s * l, dx, dy, dz);
  }
  done(): void { this.mesh.instanceMatrix.needsUpdate = true; }
}
export const some = (high: number): number => (isHigh() ? high : Math.round(high / 2));
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x));

/** Lamp on a switch box, facing +z: green while the machine runs, amber when it stands, red when it was tripped. Returns the function that sets it. */
export function runLamp(k: Kit, key: string, x: number, y: number, z: number, r = 0.045): (runs: boolean, tripped?: boolean) => void {
  const [on, off, trip] = (['lampGreen', 'lampAmber', 'lampRed'] as const).map((p) => k.add(key, join(put(box(r * 3, r * 3, r, 'steelDark'), 0, -r * 1.5), put(lamp(r, p), 0, 0, r / 2)), { role: 'moving', at: [x, y, z] }));
  const set = (runs: boolean, tripped = false): void => { on!.visible = runs; trip!.visible = tripped && !runs; off!.visible = !runs && !tripped; };
  set(true);
  return set;
}
