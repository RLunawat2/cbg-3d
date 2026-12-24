/** Camera control: orbit, gliding moves and walking at eye height. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SITE } from '../data/equipment';
import type { ViewMode } from './api';
import type { P3, Viewpoint } from './core/viewpoint';
import { EYE_HEIGHT, pushOut, RUN_SPEED, WALK_SPEED, walkStep } from './core/walk';
import type { Footprint } from './core/walk';

const FLY_SECONDS = 1.2;
const AREA = { minX: SITE.bounds.minX, maxX: SITE.bounds.maxX, minZ: SITE.bounds.minZ, maxZ: SITE.bounds.maxZ };
const MOVES: Record<string, readonly [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const typing = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export class Rig {
  readonly camera = new THREE.PerspectiveCamera(36, 1, 0.5, 1400);
  readonly controls: OrbitControls;
  mode: ViewMode = 'orbit';
  reduced = false;
  private fly: { t: number; from: THREE.Spherical; to: THREE.Spherical; a: THREE.Vector3; b: THREE.Vector3; then?: () => void } | null = null;
  private yaw = 0;
  private pitch = 0;
  private readonly keys = new Set<string>();
  private readonly spot = { x: 0, z: 0 };
  private drag: { id: number; x: number; y: number } | null = null;
  private readonly offset = new THREE.Vector3();
  private readonly ball = new THREE.Spherical();
  private readonly seen = new THREE.Vector3();
  private readonly seenTurn = new THREE.Quaternion();
  private readonly cleanup: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement, private readonly solids: readonly Footprint[], private readonly onMode: (m: ViewMode) => void) {
    const c = (this.controls = new OrbitControls(this.camera, canvas));
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.minDistance = 1.2;
    c.maxDistance = 320;
    c.minPolarAngle = 0.02;
    c.maxPolarAngle = Math.PI / 2 - 0.03;
    c.rotateSpeed = 0.65;
    c.zoomSpeed = 0.9;
    c.zoomToCursor = true;
    c.screenSpacePanning = false;
    const listen = <K extends keyof WindowEventMap>(t: Window | HTMLElement, type: K, f: (e: WindowEventMap[K]) => void) => { t.addEventListener(type, f as EventListener); this.cleanup.push(() => t.removeEventListener(type, f as EventListener)); };
    listen(window, 'keydown', (e) => {
      if (this.mode !== 'walk' || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape') { this.setMode('orbit'); this.onMode('orbit'); return; }
      if (e.code in MOVES || e.key === 'Shift') { this.keys.add(e.key === 'Shift' ? 'Shift' : e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
    });
    listen(window, 'keyup', (e) => { this.keys.delete(e.key === 'Shift' ? 'Shift' : e.code); });
    listen(window, 'blur', () => this.keys.clear());
    listen(canvas, 'pointerdown', (e) => { this.fly = null; this.updateEnabled(); if (this.mode === 'walk') { this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); } });
    listen(canvas, 'wheel', () => { if (this.fly) { this.fly = null; this.updateEnabled(); } });
    listen(canvas, 'pointermove', (e) => {
      if (this.mode !== 'walk' || this.drag?.id !== e.pointerId) return;
      this.yaw -= (e.clientX - this.drag.x) * 0.0032;
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - (e.clientY - this.drag.y) * 0.0032));
      this.drag.x = e.clientX; this.drag.y = e.clientY;
    });
    const end = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) this.drag = null; };
    listen(canvas, 'pointerup', end);
    listen(canvas, 'pointercancel', end);
  }
  get flying(): boolean { return this.fly !== null; }
  get target(): THREE.Vector3 { return this.controls.target; }
  private updateEnabled(): void { this.controls.enabled = this.mode === 'orbit' && !this.fly; }

  /** Glide (or jump, with reduced motion) to a camera position and target. */
  go(position: P3, target: P3, then?: () => void): void {
    const b = new THREE.Vector3(...target);
    const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...position).sub(b));
    // Throw away left-over damping so the glide ends exactly where it should
    this.controls.enabled = false;
    this.controls.enableDamping = false;
    if (this.mode === 'orbit') this.controls.update();
    this.controls.enableDamping = true;
    if (this.reduced) {
      this.fly = null;
      this.controls.target.copy(b);
      this.camera.position.set(...position);
      this.camera.lookAt(b);
      then?.();
      this.updateEnabled();
      return;
    }
    const a = this.controls.target.clone();
    const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(a));
    to.theta = from.theta + Math.atan2(Math.sin(to.theta - from.theta), Math.cos(to.theta - from.theta));
    this.fly = { t: 0, from, to, a, b, ...(then ? { then } : {}) };
    this.updateEnabled();
  }
  /** Move along with something that drives. A person on foot stays where they are */
  shift(by: THREE.Vector3): void {
    if (this.fly) this.fly.b.add(by);
    else if (this.mode === 'orbit') { this.camera.position.add(by); this.controls.target.add(by); }
  }
  goTo(v: Viewpoint): void { this.go(v.position, v.target); }

  setMode(mode: ViewMode): void {
    if (mode === this.mode) return;
    this.keys.clear();
    this.drag = null;
    const forward = new THREE.Vector3();
    if (mode === 'walk') {
      // Stand a few metres in front of what the user was looking at
      const t = this.controls.target;
      this.offset.copy(this.camera.position).sub(t).setY(0);
      const back = Math.min(14, Math.max(5, this.offset.length() * 0.3));
      this.offset.setLength(back);
      const s = pushOut({ x: t.x + this.offset.x, z: t.z + this.offset.z }, this.solids, AREA);
      this.spot.x = s.x; this.spot.z = s.z;
      forward.set(t.x - s.x, 0, t.z - s.z);
      if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
      forward.normalize();
      this.yaw = Math.atan2(-forward.x, -forward.z);
      this.pitch = 0.04;
      this.go([s.x, EYE_HEIGHT, s.z], [s.x + forward.x * 6, EYE_HEIGHT + 0.24, s.z + forward.z * 6]);
      this.mode = 'walk';
    } else {
      this.camera.getWorldDirection(forward);
      this.mode = 'orbit';
      const p = this.camera.position;
      this.controls.target.set(p.x + forward.x * 10, Math.max(0.5, p.y + forward.y * 10), p.z + forward.z * 10);
      const f = Math.atan2(forward.z, forward.x);
      const t: P3 = [this.controls.target.x, 1, this.controls.target.z];
      this.go([t[0] - Math.cos(f) * 20, 13, t[2] - Math.sin(f) * 20], t);
    }
    this.updateEnabled();
  }
  /** Leave walk mode without a glide of its own, because another move follows. */
  leaveWalk(): boolean {
    if (this.mode !== 'walk') return false;
    this.mode = 'orbit';
    const f = this.camera.getWorldDirection(new THREE.Vector3());
    this.controls.target.copy(this.camera.position).addScaledVector(f, 8);
    return true;
  }

  /** Advance by dt real seconds. Returns true when the picture changed. */
  update(dt: number): boolean {
    if (this.fly) {
      const f = this.fly;
      f.t = Math.min(1, f.t + dt / FLY_SECONDS);
      const e = f.t * f.t * f.t * (f.t * (6 * f.t - 15) + 10);
      this.controls.target.lerpVectors(f.a, f.b, e);
      this.ball.set(Math.exp(Math.log(f.from.radius) * (1 - e) + Math.log(f.to.radius) * e), f.from.phi + (f.to.phi - f.from.phi) * e, f.from.theta + (f.to.theta - f.from.theta) * e);
      this.camera.position.setFromSpherical(this.ball).add(this.controls.target);
      this.camera.position.y = Math.max(0.6, this.camera.position.y);
      this.camera.lookAt(this.controls.target);
      if (f.t >= 1) { this.fly = null; this.updateEnabled(); f.then?.(); }
    } else if (this.mode === 'walk') this.walk(dt);
    else {
      this.controls.update(dt);
      const t = this.controls.target;
      const x = Math.min(AREA.maxX, Math.max(AREA.minX, t.x)) - t.x;
      const y = Math.min(16, Math.max(0, t.y)) - t.y;
      const z = Math.min(AREA.maxZ, Math.max(AREA.minZ, t.z)) - t.z;
      if (x || y || z) { t.x += x; t.y += y; t.z += z; this.camera.position.x += x; this.camera.position.y += y; this.camera.position.z += z; }
      if (this.camera.position.y < 0.6) this.camera.position.y = 0.6;
    }
    // A nearer near plane only when close, so distant surfaces do not shimmer
    const near = this.mode === 'walk' ? 0.12 : Math.min(1.5, Math.max(0.1, this.camera.position.distanceTo(this.controls.target) * 0.03));
    if (Math.abs(near - this.camera.near) > this.camera.near * 0.15) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    const moved = this.seen.distanceToSquared(this.camera.position) > 1e-9 || 1 - Math.abs(this.seenTurn.dot(this.camera.quaternion)) > 1e-10;
    this.seen.copy(this.camera.position);
    this.seenTurn.copy(this.camera.quaternion);
    return moved;
  }
  private walk(dt: number): void {
    let [side, ahead] = [0, 0];
    for (const k of this.keys) { const m = MOVES[k]; if (m) { side += m[0]; ahead += m[1]; } }
    const l = Math.hypot(side, ahead);
    if (l > 0) {
      const v = ((this.keys.has('Shift') ? RUN_SPEED : WALK_SPEED) * dt) / l;
      const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      walkStep(this.spot, (side * c - ahead * s) * v, (-side * s - ahead * c) * v, this.solids, AREA);
    }
    this.camera.position.set(this.spot.x, EYE_HEIGHT, this.spot.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.controls.target.set(this.spot.x - Math.sin(this.yaw) * 6, EYE_HEIGHT, this.spot.z - Math.cos(this.yaw) * 6);
  }
  dispose(): void { this.cleanup.forEach((f) => f()); this.controls.dispose(); }
}
