/** Every connection: pipes, belts, screws, hose, haul road and buried cables, with their pick shapes and highlight. */
import * as THREE from 'three';
import { CONNECTIONS, EQUIPMENT, getItem, pointAlong } from '../data/equipment';
import type { Connection, Vec3 } from '../data/equipment';
import { MEDIA } from '../data/media';
import type { MediumId } from '../data/media';
import { RoutePath, newSample, roundCorners, sag } from './core/route';
import type { Pickable, Shape } from './core/shapes';
import { findSupports } from './core/supports';
import { SELECT_COLOUR } from './highlight';
import { holdsPipe } from './machines/lineValves';
import { bar, box, beam, casing, column, cyl, flange, flangePair, isHigh, join, mix, motor, pipePost, pipeRadius, pipeRun, put, revolve, rod, tube, withDetail } from './parts';
import type { Detail, Geo, Paint } from './parts';
import { mayGiveWay } from './see';

/** Belts are open and carry lumps; long screws are closed tubes. */
const BELTS = new Set(['bunker-to-shredder', 'shredder-to-conveyor', 'conveyor-to-trap', 'separator-solids']);
/** Short screws with an open trough; the spiral belongs to the machine that turns it */
const TROUGHS = new Set(['trap-to-mixing', 'trap-rejects']);
export const isBelt = (c: Connection): boolean => BELTS.has(c.id) || TROUGHS.has(c.id);
/** Distance along the drawn, rounded path of the place `at` metres along the route. */
export function onPath(c: Connection, path: RoutePath, at: number): number {
  const s = newSample();
  const p = pointAlong(c.route, at).pos;
  let [best, found] = [Infinity, 0];
  for (let d = Math.max(0, at - 4); d <= Math.min(path.length, at + 0.2); d += 0.02) { path.sample(d, s); const g = Math.hypot(s.x - p[0], s.y - p[1], s.z - p[2]); if (g < best) { best = g; found = d; } }
  return found;
}
/** The pipe in pieces: it stops at every valve and meter that shows its own inside. */
function pieces(c: Connection, path: RoutePath): Vec3[][] {
  const gaps = c.inline.map(({ item, at }) => ({ at, half: holdsPipe(getItem(item), c.dn) })).filter((g) => g.half).map((g) => ({ at: onPath(c, path, g.at), half: g.half })).sort((a, b) => a.at - b.at);
  const s = newSample();
  const point = (d: number): Vec3 => { path.sample(d, s); return [s.x, s.y, s.z]; };
  let run = 0;
  const cum = path.points.map((p, i) => (run += i ? Math.hypot(p[0] - path.points[i - 1]![0], p[1] - path.points[i - 1]![1], p[2] - path.points[i - 1]![2]) : 0));
  return [...gaps, null].map((g, i) => { const [from, to] = [i ? gaps[i - 1]!.at + gaps[i - 1]!.half : 0, g ? g.at - g.half : path.length]; return [point(from), ...path.points.filter((_, j) => cum[j]! > from + 0.001 && cum[j]! < to - 0.001), point(to)]; });
}
export const isBuried = (c: Connection): boolean => c.kind === 'cable' || c.route.some((p) => p[1] < -0.1);
/** Height at which painted route marks lie on the ground */
const MARK = 0.075;

/** Centre line used by the drawing, the markers and the labels. */
export function pathOf(c: Connection, detail: Detail = 'high'): RoutePath {
  if (c.kind === 'hose') return new RoutePath(sag(c.route, 1.2, 0.35));
  const r = pipeRadius(c.dn);
  if (isBelt(c) || c.kind === 'haul') return new RoutePath(c.route);
  return new RoutePath(roundCorners(c.route, c.kind === 'conveyor' ? r * 2 : Math.max(0.09, r * 3), detail === 'high' ? 6 : 3));
}

/** Tube vertices may be thickened on screen by the shader: `grow` holds their radius, or a big number for pieces that must not grow. */
function withGrow(g: Geo, radius: number | null): Geo {
  const n = g.getAttribute('position').count;
  g.setAttribute('grow', new THREE.BufferAttribute(new Float32Array(n).fill(radius ?? 1e4), 1));
  return g;
}

function belt(c: Connection, paint: Paint): Geo {
  const w = c.dn / 1000 + 0.12;
  const out: Geo[] = [];
  c.route.slice(1).forEach((b, i) => {
    const a = c.route[i]!;
    const down = (p: Vec3, d: number): Vec3 => [p[0], p[1] + d, p[2]];
    if (Math.abs(b[1] - a[1]) > 0.01) {
      // Drop: a closed shaft between two level belts
      out.push(put(casing(w + 0.25, Math.abs(b[1] - a[1]) + 0.7, w + 0.25, 'galvanised', 0.03), a[0], Math.min(a[1], b[1]) - 0.3, a[2]));
      return;
    }
    const along: 0 | 2 = Math.abs(b[0] - a[0]) > 0.01 ? 0 : 2;
    const side = (s: number): Vec3 => (along === 0 ? [0, 0, (s * w) / 2] : [(s * w) / 2, 0, 0]);
    const off = (p: Vec3, s: number, y: number): Vec3 => { const q = side(s); return [p[0] + q[0], p[1] + y, p[2] + q[2]]; };
    out.push(bar(down(a, -0.12), down(b, -0.12), w, 0.04, 'rubber'), bar(down(a, -0.36), down(b, -0.36), w * 0.9, 0.04, 'rubber'));
    for (const s of [-1, 1]) out.push(bar(off(a, s, -0.06), off(b, s, -0.06), 0.05, 0.3, paint), bar(off(a, s, -0.28), off(b, s, -0.28), 0.07, 0.12, 'galvanised'));
    const l = Math.abs(b[along] - a[along]);
    const n = Math.max(1, Math.floor(l / 1.4));
    for (let k = 0; k <= n; k++) { const t = Math.min(0.97, Math.max(0.03, k / n)); const p: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] - 0.24, a[2] + (b[2] - a[2]) * t]; const q = side(1); out.push(rod([p[0] - q[0], p[1], p[2] - q[2]], [p[0] + q[0], p[1], p[2] + q[2]], 0.07, 'steel')); }
    // Legs under long belts
    if (l > 2) for (const t of a[1] < 2 ? [0.25, 0.75] : [0.4]) { const p: Vec3 = [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]; for (const s of [-1, 1]) { const q = off(p, s, 0); out.push(bar(q, [q[0], a[1] - 0.3, q[2]], 0.1, 0.1, 'galvanised')); } }
  });
  return join(...out);
}
/** Half-round trough, open at the top so that the spiral can be seen at work */
function trough(c: Connection): Geo {
  const [a, b] = [c.route[0]!, c.route[1]!];
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const R = pipeRadius(c.dn);
  const half = revolve([[R, 0], [R + 0.025, 0], [R + 0.025, l], [R, l], [R, 0]], 'galvanised', { from: 0, sweep: Math.PI, seg: isHigh() ? 14 : 7 });
  const g = join(put(half, 0, 0, 0, Math.PI / 2), ...[-1, 1].map((s) => put(box(0.06, 0.03, l, 'galvanised'), s * (R + 0.03), -0.01, l / 2)), ...[0.25, 0.75].map((t) => put(box(2 * R + 0.14, 0.05, 0.05, 'steelDark'), 0, -R - 0.06, l * t)));
  return put(g, a[0], a[1], a[2], 0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0);
}
function screw(c: Connection, path: RoutePath, paint: Paint): Geo {
  const r = pipeRadius(c.dn);
  const end = c.route[c.route.length - 1]!;
  const [a, b] = [c.route[0]!, c.route[1]!];
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const bends = c.route.slice(1, -1).map((p) => put(casing(r * 2.7, r * 2.7, r * 2.7, 'galvanised', 0.03), p[0], p[1] - r * 1.35, p[2]));
  // Posts under the high run
  const legs = c.route.slice(1).flatMap((q, i) => { const p = c.route[i]!; const l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l < 5) return []; return Array.from({ length: Math.round(l / 5) }, (_, k) => { const t = (k + 0.5) / Math.round(l / 5); return put(column(p[1] - r, 0.14), p[0] + (q[0] - p[0]) * t, 0, p[2] + (q[2] - p[2]) * t); }); });
  return join(tube(path.points, r, paint), ...bends, ...legs, put(motor(r * 0.55, r * 1.8, r * 0.7).body, a[0] + d.x * r, a[1] + r * 1.5, a[2] + d.z * r, 0, Math.atan2(-d.z, d.x) + Math.PI, 0), put(casing(r * 2.6, r * 2.6, r * 2.6, 'galvanised', 0.03), end[0], end[1] - r * 1.3, end[2]));
}
/** Dashes painted on the ground above something buried. */
function groundMarks(c: Connection, paint: Paint): Geo {
  const out: Geo[] = [];
  const s = newSample();
  const path = new RoutePath(c.route);
  const step = isHigh() ? 1.6 : 3.2;
  for (let at = step / 2; at < path.length; at += step) {
    path.sample(at, s);
    if (s.y > 0 || Math.abs(s.dy) > 0.5) continue;
    out.push(put(box(0.8, 0.012, 0.14, paint), s.x, MARK, s.z, 0, Math.atan2(-s.dz, s.dx), 0));
  }
  return join(...out);
}

function drawConnection(c: Connection, detail: Detail): Geo {
  const paint = MEDIA[c.medium].colour as Paint;
  const path = pathOf(c, detail);
  const r = pipeRadius(c.dn);
  if (TROUGHS.has(c.id)) return withGrow(trough(c), null);
  if (isBelt(c)) return withGrow(belt(c, paint), null);
  if (c.kind === 'haul') {
    // Arrows painted on the road; the tractor itself shows the traffic
    const s = newSample();
    const arrow = (): Geo => join(put(box(1.5, 0.012, 0.16, 'marking'), -0.4, 0), ...[-1, 1].map((t) => bar([0.62, 0.006, 0], [0.05, 0.006, t * 0.4], 0.16, 0.012, 'marking')));
    return withGrow(join(...Array.from({ length: Math.floor(path.length / 7) }, (_, i) => { path.sample(3.5 + i * 7, s); return put(arrow(), s.x, 0.05, s.z, 0, Math.atan2(-s.dz, s.dx), 0); })), null);
  }
  if (c.kind === 'conveyor') return withGrow(screw(c, path, mix(paint, 'galvanised', 0.25)), null);
  if (c.kind === 'cable') return withGrow(join(groundMarks(c, mix(paint, 'lawn', 0.3)), ...[c.route[0]!, c.route[c.route.length - 1]!].map((p) => put(cyl(0.05, p[1] + 0.05, paint), p[0], 0, p[2]))), null);
  if (c.kind === 'hose') return withGrow(tube(path.points, r * 1.3, 'rubber'), r * 1.3);
  const buried = isBuried(c);
  // Only the part above ground is drawn for buried mains
  const line = buried ? join(...c.route.slice(1).flatMap((b, i) => { const a = c.route[i]!; return Math.max(a[1], b[1]) > 0.05 ? [rod([a[0], Math.max(-0.1, a[1]), a[2]], [b[0], Math.max(-0.1, b[1]), b[2]], r, paint)] : []; })) : join(...pieces(c, path).map((p) => pipeRun(p, c.dn, paint)));
  const fixed: Geo[] = [];
  const aimX = (g: Geo, d: Vec3, p: Vec3) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...d)); return g.applyQuaternion(q).translate(...p); };
  const unit = (a: Vec3, b: Vec3): Vec3 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };
  const n = c.route.length;
  if (c.route[0]![1] > 0.05) fixed.push(aimX(flange(c.dn), unit(c.route[0]!, c.route[1]!), c.route[0]!));
  if (c.route[n - 1]![1] > 0.05) fixed.push(aimX(flange(c.dn), unit(c.route[n - 1]!, c.route[n - 2]!), c.route[n - 1]!));
  if (detail === 'high' && !buried) {
    // Bolted joints every so often on long straight runs
    let run = 0;
    c.route.slice(1).forEach((b, i) => {
      const a = c.route[i]!;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const k = Math.floor(l / 6);
      for (let j = 1; j <= k; j++) { const t = j / (k + 1); if (c.inline.every((q) => Math.abs(q.at - run - l * t) > 0.7)) fixed.push(aimX(flangePair(c.dn), unit(a, b), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])); }
      run += l;
    });
  }
  const marks = buried ? groundMarks(c, mix(paint, 'lawn', 0.3)) : null;
  const all = [withGrow(line, r), fixed.length ? withGrow(join(...fixed), null) : null, marks && marks.getAttribute('position').count ? withGrow(marks, null) : null];
  return join(...all.filter((g) => g && g.getAttribute('position').count > 0));
}

export function pipeSupports(): Geo {
  const { posts, portals } = findSupports(EQUIPMENT, CONNECTIONS);
  return join(
    ...posts.map((p) => put(pipePost(p.top, p.dn, p.across), p.x, 0, p.z)),
    ...portals.map((p) => { const top = p.beams[p.beams.length - 1]!; return join(...[p.z0, p.z1].map((z) => join(put(box(0.5, 0.16, 0.5, 'plinth'), p.x, 0, z), put(column(top, 0.18), p.x, 0, z))), ...p.beams.map((y) => beam([p.x, y - 0.08, p.z0], [p.x, y - 0.08, p.z1], 0.14, 0.16))); }),
  );
}

function shapesOf(c: Connection): Shape[] {
  const r = c.kind === 'haul' ? 0.5 : Math.max(0.04, c.kind === 'conveyor' ? pipeRadius(c.dn) + 0.05 : pipeRadius(c.dn));
  return c.route.slice(1).flatMap((b, i): Shape[] => {
    const a = c.route[i]!;
    const lift = (p: Vec3): [number, number, number] => [p[0], Math.max(MARK, p[1]), p[2]];
    const [p, q] = [lift(a), lift(b)];
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.02 ? [] : [{ kind: 'seg', a: p, b: q, r }];
  });
}

export class PipeSet {
  readonly group = new THREE.Group();
  readonly paths = new Map<string, RoutePath>();
  readonly pickables: Pickable[] = [];
  private readonly batch: THREE.BatchedMesh;
  private readonly material: THREE.MeshLambertMaterial;
  private readonly overlay: THREE.MeshLambertMaterial[] = [];
  private readonly instances = new Map<string, number>();
  private readonly uniforms = { uPx: { value: 0.001 }, uMinPx: { value: 3 } };
  private ghosts: THREE.Mesh[] = [];

  constructor(detail: Detail) {
    const geos = withDetail(detail, () => CONNECTIONS.map((c) => [c, drawConnection(c, detail)] as const));
    this.material = mayGiveWay(new THREE.MeshLambertMaterial({ name: 'pipes', vertexColors: true }));
    this.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float grow;\nuniform float uPx;\nuniform float uMinPx;')
        // Batch colour: x = 1 full colour, 0 = faded out by the flow filter
        .replace('#include <color_vertex>', 'vColor = vec4( mix( vec3( 0.36, 0.37, 0.35 ), color, getBatchingColor( getIndirectIndex( gl_DrawID ) ).x ), 1.0 );')
        // Far away, thin pipes keep a minimum width on screen so they never flicker out
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat away = -( modelViewMatrix * vec4( position, 1.0 ) ).z;\ntransformed += objectNormal * max( 0.0, 0.5 * uMinPx * uPx * away - grow );');
    };
    this.batch = new THREE.BatchedMesh(geos.length, geos.reduce((n, [, g]) => n + g.getAttribute('position').count, 0), geos.reduce((n, [, g]) => n + g.index!.count, 0), this.material);
    const one = new THREE.Color(1, 1, 1);
    for (const [c, g] of geos) {
      const id = this.batch.addInstance(this.batch.addGeometry(g));
      this.batch.setMatrixAt(id, new THREE.Matrix4());
      this.batch.setColorAt(id, one);
      this.instances.set(c.id, id);
      this.paths.set(c.id, pathOf(c, detail));
      this.pickables.push({ id: c.id, kind: 'connection', shapes: shapesOf(c), bonus: 0.05, thin: true, exposed: true });
      g.dispose();
    }
    this.batch.castShadow = this.batch.receiveShadow = true;
    this.group.add(this.batch);
  }
  /** px = metres per pixel at one metre distance */
  setPixel(px: number): void { this.uniforms.uPx.value = px; }

  show(id: string, on: boolean): void { this.batch.setVisibleAt(this.instances.get(id)!, on); }
  setFilter(media: ReadonlySet<MediumId> | null): void {
    for (const c of CONNECTIONS) this.batch.setColorAt(this.instances.get(c.id)!, new THREE.Color(!media || media.has(c.medium) ? 1 : 0.0, 1, 1));
  }
  /**
   * Draw connections on top of everything, softly, so buried and hidden lines can be followed.
   * Chosen lines get the selection blue with a clear edge; the others keep the colour of what they carry.
   */
  setGhosts(ids: readonly string[], chosen: readonly string[] = []): void {
    for (const m of this.ghosts) { m.removeFromParent(); m.geometry.dispose(); }
    for (const m of this.overlay) m.dispose();
    this.overlay.length = 0;
    this.ghosts = [];
    const add = (id: string, colour: string, wider: number, minPx: number, o: THREE.MeshLambertMaterialParameters, order: number): void => {
      const c = CONNECTIONS.find((q) => q.id === id)!;
      const m = new THREE.MeshLambertMaterial({ name: 'ghost', color: colour, emissive: colour, emissiveIntensity: 0.25, ...o });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uPx: this.uniforms.uPx, uMinPx: { value: minPx } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float grow;\nuniform float uPx;\nuniform float uMinPx;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat away = -( modelViewMatrix * vec4( position, 1.0 ) ).z;\n// The normal of a back face is turned round by the shader, so grow along the attribute\ntransformed += normal * max( 0.0, 0.5 * uMinPx * uPx * away - grow );');
      };
      m.customProgramCacheKey = () => `ghost${minPx}`;
      this.overlay.push(m);
      const r = (c.kind === 'haul' ? 0.3 : isBelt(c) ? c.dn / 1800 : pipeRadius(c.dn)) * wider + 0.012;
      const mesh = new THREE.Mesh(withGrow(tube(this.paths.get(id)!.points, r, 'steel', { seg: 12 }), r), m);
      mesh.renderOrder = order;
      this.group.add(mesh);
      this.ghosts.push(mesh);
    };
    for (const id of ids) {
      const blue = chosen.includes(id);
      const colour = blue ? SELECT_COLOUR : MEDIA[CONNECTIONS.find((q) => q.id === id)!.medium].colour;
      add(id, colour, 1.15, 5, { transparent: true, opacity: blue ? 0.3 : 0.5, depthTest: false, depthWrite: false }, 5);
      if (blue) add(id, colour, 1.35, 9, { side: THREE.BackSide }, 1);
    }
  }
  dispose(): void { this.setGhosts([]); this.batch.dispose(); this.material.dispose(); this.group.removeFromParent(); }
}
