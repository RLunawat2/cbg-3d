/** Puts the plant on screen: builds machines, pipes and site, follows the simulation, and handles pointer, labels and camera. */
import * as THREE from 'three';
import { CONNECTIONS, EQUIPMENT } from '../data/equipment';
import type { EquipmentItem, EquipmentType } from '../data/equipment';
import { fill } from '../data/i18n';
import { MEDIA } from '../data/media';
import type { MediumId } from '../data/media';
import type { CameraState, NamedView, Picked, PlantView, PlantViewOptions, Quality, ViewStats } from './api';
import { bake, MachineBatch, sortMeshes } from './batch';
import type { BatchInput, MachineMeshes } from './batch';
import { contains, emptyBounds, growBounds, pick, shapeBounds } from './core/shapes';
import type { Bounds, Pickable, Ray, Shape } from './core/shapes';
import { findViewpoint } from './core/viewpoint';
import type { Area } from './core/declutter';
import type { Footprint } from './core/walk';
import { FlowMarkers } from './flow';
import { HOVER_COLOUR, OUTLINE, Outline, SELECT_COLOUR } from './highlight';
import { frame as frameOf, Labels } from './labels';
import { lookInto } from './see';
import type { LabelSpec, Sight } from './labels';
import { buildMachine } from './machines';
import type { FrameContext, Machine } from './machines/types';
import { truckDocked } from './machines/vehicles';
import { FAULTS } from '../sim';
import type { FaultId } from '../sim';
import { Rig } from './nav';
import { MAT } from './parts';
import type { Geo } from './parts';
import { isBuried, PipeSet } from './pipes';
import { findSupports } from './core/supports';
import { buildSite, INNER_TREES, SKY } from './site';
import type { Site } from './site';

const OPEN_SECONDS = 0.8;
/** Machines smaller than this on screen (radius in pixels) use the simple version */
const FAR_PX = 46;
const HOSE = 'filling-hose';
/** Items with a side that tells most, in their own frame: a safety valve in profile, with its bonnet and outlet; the front of a stop button */
const SIDE: Partial<Record<EquipmentType, number>> = { 'valve-relief': Math.PI / 2, estop: Math.PI / 2 };

export interface Unit {
  readonly item: EquipmentItem;
  readonly machine: Machine;
  readonly meshes: MachineMeshes;
  shapes: readonly Shape[];
  readonly radius: number;
  far: boolean;
  /** Current and wanted opening, 0..1 */
  cut: number; cutTo: number; apart: number; apartTo: number;
  /** Opened by the view itself because something inside is selected */
  autoOpen: boolean;
  live: boolean; inside: boolean;
  /** Inside the uncut part of its open parent: only hinted, as a pale shape behind the cut face */
  covered: boolean;
  ghost: THREE.Mesh[];
}

/** Local shapes of a machine turned and moved to the site. */
export function siteShapes(item: EquipmentItem, m: Machine): Shape[] {
  const [w, h, d] = item.size;
  const local: readonly Shape[] = m.shapes ?? (item.shape === 'cyl' ? [{ kind: 'cyl', x: 0, y: 0, z: 0, r: Math.max(w, d) / 2, h }] : [{ kind: 'box', x: 0, y: h / 2, z: 0, hx: w / 2, hy: h / 2, hz: d / 2 }]);
  const a = (item.rotation * Math.PI) / 180;
  const [px, py, pz] = item.position;
  const at = (x: number, z: number): [number, number] => [px + x * Math.cos(a) + z * Math.sin(a), pz - x * Math.sin(a) + z * Math.cos(a)];
  return local.map((s): Shape => {
    if (s.kind === 'seg') { const [ax, az] = at(s.a[0], s.a[2]); const [bx, bz] = at(s.b[0], s.b[2]); return { ...s, a: [ax, s.a[1] + py, az], b: [bx, s.b[1] + py, bz] }; }
    const [x, z] = at(s.x, s.z);
    if (s.kind === 'box') return { ...s, x, y: s.y + py, z, ry: (s.ry ?? 0) + a };
    if (s.kind === 'ball') return { ...s, x, y: s.y + py, z, ...(s.minY !== undefined ? { minY: s.minY + py } : {}) };
    return { ...s, x, y: s.y + py, z };
  });
}
/** What walkers bump into. */
export const walkSolids = (): Footprint[] =>
  EQUIPMENT.filter((i) => !i.parentId && i.type !== 'weighbridge' && (!i.inline || i.type === 'gas-detector' || i.type === 'estop')).map((i) =>
    i.shape === 'cyl' ? { kind: 'round', x: i.position[0], z: i.position[2], r: Math.max(i.size[0], i.size[2]) / 2 } : { kind: 'rect', x: i.position[0], z: i.position[2], hx: i.size[0] / 2, hz: i.size[2] / 2 });

const ease = (t: number): number => t * t * (3 - 2 * t);
const setLayer = (list: readonly THREE.Mesh[], on: boolean): void => { for (const m of list) if (on) m.layers.enable(0); else m.layers.disable(0); };

export function createPlantView(container: HTMLElement, options: PlantViewOptions): PlantView {
  const { sim } = options;
  let quality: Quality = options.quality ?? 'high';
  let paused = false;
  let dirty = true;
  let width = 1;
  let height = 1;
  let px = 0.001;

  // Our own context, because the one three.js makes has a see-through canvas: what gives way (see.ts) would let the page shine through
  const own = document.createElement('canvas');
  const context = own.getContext('webgl2', { alpha: false, antialias: true, stencil: true, powerPreference: 'high-performance' });
  if (!context) throw new Error('No WebGL 2');
  const renderer = new THREE.WebGLRenderer({ canvas: own, context });
  renderer.localClippingEnabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline-offset:-3px';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '3D view of the plant. Every machine can also be opened from the equipment list.');
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY.horizon);
  scene.fog = new THREE.Fog(SKY.horizon, 300, 780);
  const plant = new THREE.Group();
  scene.add(plant);

  // ------------------------------------------------------------ building
  let units = new Map<string, Unit>();
  let batches: { solid: MachineBatch; glass: MachineBatch } | null = null;
  let pipes!: PipeSet;
  let flow!: FlowMarkers;
  let site!: Site;
  let pickables: Pickable[] = [];
  const pickOf = new Map<string, Pickable>();
  let solids: Shape[] = [];
  const children = new Map<string, EquipmentItem[]>();
  for (const i of EQUIPMENT) if (i.parentId) children.set(i.parentId, [...(children.get(i.parentId) ?? []), i]);

  function build(): void {
    const lines: Record<'solid' | 'glass', BatchInput[]> = { solid: [], glass: [] };
    units = new Map();
    pickOf.clear();
    for (const item of EQUIPMENT) {
      const machine = buildMachine(item, quality);
      const g = machine.group;
      const meshes = sortMeshes(machine);
      const glass = meshes.statics.filter((m) => m.material === MAT.glass);
      const solid = meshes.statics.filter((m) => m.material !== MAT.glass);
      const near = bake(g, solid);
      const nearGlass = bake(g, glass);
      let far: Geo | null = null;
      if (quality === 'high') {
        // Simple version for far away, with moving pieces at rest
        const small = buildMachine(item, 'low');
        const parts = sortMeshes(small);
        far = bake(small.group, [...parts.statics.filter((m) => m.material !== MAT.glass), ...parts.moving.filter((m) => m.visible && !(m instanceof THREE.InstancedMesh))]);
        small.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
        small.dispose?.();
      }
      g.position.set(...item.position);
      g.rotation.y = (item.rotation * Math.PI) / 180;
      g.updateMatrixWorld(true);
      g.traverse((o) => { if (o instanceof THREE.Mesh) { o.receiveShadow = true; o.castShadow = meshes.statics.includes(o) || (meshes.moving.includes(o) && o.material === MAT.shell); } });
      for (const m of meshes.statics) { m.matrixAutoUpdate = true; }
      setLayer(meshes.statics, false);
      setLayer(meshes.inside, false);
      plant.add(g);
      lines.solid.push({ id: item.id, matrix: g.matrixWorld.clone(), near, far });
      lines.glass.push({ id: item.id, matrix: g.matrixWorld.clone(), near: nearGlass, far: null });
      const shapes = siteShapes(item, machine);
      const b = emptyBounds();
      for (const s of shapes) shapeBounds(s, b);
      units.set(item.id, { item, machine, meshes, shapes, radius: Math.hypot(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ) / 2, far: false, cut: 0, cutTo: 0, apart: 0, apartTo: 0, autoOpen: false, live: false, inside: false, covered: false, ghost: [] });
    }
    batches = { solid: new MachineBatch(lines.solid, MAT.solid), glass: new MachineBatch(lines.glass, MAT.glass) };
    batches.solid.mesh.castShadow = batches.solid.mesh.receiveShadow = true;
    plant.add(batches.solid.mesh, batches.glass.mesh);
    pipes = new PipeSet(quality);
    flow = new FlowMarkers(pipes.paths, quality);
    site = buildSite(quality);
    scene.add(pipes.group, flow.group, site.group);
    pickables = [...pipes.pickables];
    for (const u of units.values()) {
      const p: Pickable = { id: u.item.id, kind: 'item', shapes: u.shapes, bonus: u.machine.enclosed ? 60 : u.item.parentId ? 1.6 : u.item.inline ? 0.5 : 0, thin: u.radius < 1.2, exposed: !u.machine.enclosed };
      pickables.push(p);
    }
    for (const p of pickables) pickOf.set(p.id, p);
    findSolids();
    // An enclosed item starts hidden
    for (const u of units.values()) if (u.machine.enclosed) { batches.solid.show(u.item.id, false); batches.glass.show(u.item.id, false); setLayer(u.meshes.moving, false); }
    renderer.shadowMap.enabled = quality === 'high';
    renderer.shadowMap.needsUpdate = true;
    renderer.setPixelRatio(quality === 'high' ? Math.min(window.devicePixelRatio || 1, 1.75) : 1);
  }
  function tearDown(): void {
    selectLine.clear(); hoverLine.clear();
    tint(null, null);
    for (const u of units.values()) {
      u.machine.group.removeFromParent();
      u.machine.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); } });
      u.machine.dispose?.();
    }
    batches?.solid.dispose(); batches?.glass.dispose();
    pipes.dispose(); flow.dispose(); site.dispose();
  }
  /** Shapes that hide labels: machines big enough to matter */
  function findSolids(): void {
    solids = [...units.values()].filter((u) => !u.item.parentId && !u.item.inline && u.radius > 1.4).flatMap((u) => u.shapes);
  }

  // ------------------------------------------------------------ highlights
  const screen = { value: new THREE.Vector2(1, 1) };
  const selectLine = new Outline(scene, SELECT_COLOUR, 2.6, screen, 1);
  const hoverLine = new Outline(scene, HOVER_COLOUR, 1.8, screen, 2);
  let selected: string | null = null;
  let hovered: string | null = null;
  let extraLine: string | null = null;
  let filter: ReadonlySet<MediumId> | null = null;
  let part: { id: string; key: string } | null = null;
  const tintMaterials = [true, false].map((test) => new THREE.MeshLambertMaterial({ name: 'tint', color: '#4f8fb8', emissive: '#2c5876', transparent: true, opacity: test ? 0.62 : 0.5, depthTest: test, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  let tints: THREE.Mesh[] = [];

  /** Drawn only where something stands in front of it */
  const ghostLook = new THREE.MeshLambertMaterial({ name: 'ghost', color: '#d9dcc4', transparent: true, opacity: 0.3, depthWrite: false, depthFunc: THREE.GreaterDepth });
  const ghosts: THREE.Material[] = [];
  function makeGhost(u: Unit, parent: Unit): void {
    // shortcut: taken as the filling height of every tank; give machines a level of their own if one is filled differently
    const surface = new THREE.Plane(new THREE.Vector3(0, -1, 0), parent.item.position[1] + parent.item.size[1] * 0.62);
    const look = Object.assign(ghostLook.clone(), { clippingPlanes: [surface] });
    ghosts.push(look);
    const still = bake(u.machine.group, u.meshes.statics);
    u.ghost = [...(still ? [[u.machine.group, still] as const] : []), ...u.meshes.moving.map((m) => [m, m.geometry as Geo] as const)].map(([on, geo]) => {
      const g = new THREE.Mesh(geo, look);
      g.renderOrder = 5;
      on.add(g);
      return g;
    });
  }
  /** Swarms have no single shape to outline or tint */
  const solidPiece = (o: THREE.Object3D): o is THREE.Mesh => o instanceof THREE.Mesh && o.visible && !(o instanceof THREE.InstancedMesh) && !ghosts.includes(o.material as THREE.Material) && o.name !== OUTLINE;
  function outlineOf(id: string | null, line: Outline): void {
    const u = id ? units.get(id) : undefined;
    // An open machine shows by itself that it is chosen, and lines round every piece would hide its inside
    if (!u || u.live) { line.clear(); return; }
    const g = u.machine.group;
    g.updateMatrixWorld(true);
    if (u.machine.roams) { line.follow(u.meshes.always.filter((m) => solidPiece(m) && m.material === MAT.solid)); return; }
    // The outline stands still, so turning pieces are left out; a soft roof only shifts a little
    const still = u.meshes.moving.filter((m) => m.material === MAT.shell);
    const list = [...(u.meshes.statics.length ? u.meshes.statics : u.meshes.moving), ...still, ...u.meshes.always].filter((m) => solidPiece(m) && m.material !== MAT.glass); // a pane must stay clear
    const { carrier } = u.machine;
    const baked = bake(carrier ?? g, list);
    if (carrier) line.show(baked, undefined, carrier); else line.show(baked, g.matrixWorld);
    baked?.dispose();
  }
  /** Colour one part softly. The tint hangs on the part's own meshes, so it follows every movement. */
  function tint(id: string | null, key: string | null): void {
    for (const m of tints) { m.removeFromParent(); if (!tintMaterials.includes(m.material as THREE.MeshLambertMaterial)) (m.material as THREE.Material).dispose(); }
    tints = [];
    const u = id ? units.get(id) : undefined;
    const p = u && key ? u.machine.parts[key] : undefined;
    part = u && p && key ? { id: u.item.id, key } : null;
    if (!u || !p) return;
    const targets: THREE.Mesh[] = [];
    p.traverse((o) => { if (solidPiece(o)) targets.push(o); });
    for (const o of targets) {
      const hidden = u.meshes.inside.includes(o) && !u.inside;
      let look = tintMaterials[hidden ? 1 : 0]!;
      // A sliced piece gets a sliced tint, or the tint would close the opening again
      const { clippingPlanes } = o.material as THREE.Material;
      if (clippingPlanes?.length) look = Object.assign(look.clone(), { clippingPlanes, clipIntersection: true });
      const m = new THREE.Mesh(o.geometry, look);
      m.renderOrder = 6;
      tints.push(m);
      o.add(m);
    }
  }
  function refreshGhosts(): void {
    const chosen = [selected, extraLine].filter((id): id is string => !!id && pickOf.get(id)?.kind === 'connection');
    const ids = new Set<string>(chosen);
    if (filter) for (const c of CONNECTIONS) if (isBuried(c) && filter.has(c.medium)) ids.add(c.id);
    pipes.setGhosts([...ids], chosen);
    flow.setGhosts([...ids]);
  }

  // ------------------------------------------------------------ opening machines
  const isOpen = (u: Unit): boolean => u.cut > 0 || u.apart > 0;
  function applyState(u: Unit): void {
    const live = isOpen(u);
    const parent = u.item.parentId ? units.get(u.item.parentId) : undefined;
    const inside = live || (!!parent && isOpen(parent));
    // Seen from the parent's axis, where the item stands
    const [dx, dz] = parent ? [u.item.position[0] - parent.item.position[0], u.item.position[2] - parent.item.position[2]] : [0, 0];
    const inGap = !!parent && Math.hypot(dx, dz) > 2 && !!parent.machine.removes?.(dx, dz);
    const hidden = u.machine.enclosed ? !(parent && isOpen(parent)) : inGap && u.item.id !== selected;
    u.covered = !!u.machine.enclosed && parent?.item.shape === 'cyl' && parent.cut > 0.5 && !inGap && Math.hypot(dx, dz) > 2;
    if (u.covered && !u.ghost.length) makeGhost(u, parent!);
    u.live = live;
    u.inside = inside;
    setLayer(u.meshes.statics, live && !hidden);
    setLayer(u.meshes.inside, inside && !hidden);
    setLayer(u.meshes.always, !hidden);
    setLayer(u.meshes.moving, !hidden && (live || !u.far));
    batches!.solid.show(u.item.id, !live && !hidden);
    batches!.glass.show(u.item.id, !live && !hidden);
    pickOf.get(u.item.id)!.exposed = !hidden;
    for (const c of children.get(u.item.id) ?? []) { const k = units.get(c.id); if (k && k !== u) applyState(k); }
  }
  function openUnits(dt: number): boolean {
    let changed = false;
    for (const u of units.values()) {
      if (u.cut === u.cutTo && u.apart === u.apartTo) continue;
      const step = rig.reduced ? 1 : dt / OPEN_SECONDS;
      const move = (a: number, b: number) => (Math.abs(b - a) <= step ? b : a + Math.sign(b - a) * step);
      u.cut = move(u.cut, u.cutTo);
      u.apart = move(u.apart, u.apartTo);
      u.machine.setCutaway?.(ease(u.cut));
      u.machine.setExploded?.(ease(u.apart));
      applyState(u);
      changed = true;
      if (u.cut === u.cutTo && u.apart === u.apartTo) {
        if (selected && (selected === u.item.id || units.get(selected)?.item.parentId === u.item.id)) outlineOf(selected, selectLine);
        if (part?.id === u.item.id) tint(part.id, part.key);
        nameParts();
        measure();
      }
    }
    if (changed) { gaugeOpen(); renderer.shadowMap.needsUpdate = true; labels.recheck(); }
    return changed;
  }
  function autoOpen(id: string | null): void {
    const u = id ? units.get(id) : undefined;
    const parent = u?.item.parentId ? units.get(u.item.parentId) : undefined;
    const want = u?.machine.enclosed || u?.machine.through ? parent : undefined;
    for (const o of units.values()) if (o.autoOpen && o !== want) { o.autoOpen = false; o.cutTo = 0; }
    if (!parent?.machine.setCutaway || !(want || parent.cutTo)) return;
    // Open the side where the hidden item sits. For anything else, turn back, or the item may be on the piece that was cut away
    const [dx, dz] = [u!.item.position[0] - parent.item.position[0], u!.item.position[2] - parent.item.position[2]];
    parent.machine.turnCut?.(want && Math.hypot(dx, dz) > 2 ? Math.atan2(dz, dx) : want && u!.machine.side, u!.machine.through);
    parent.cut = Math.min(parent.cut, 0.999);
    if (parent.cutTo === 0) { parent.autoOpen = true; parent.cutTo = 1; }
  }
  /** Room taken by the machine whose parts are named */
  const namedBox = new THREE.Box3();
  function measure(): void { 
    const u = named ? units.get(named) : undefined;
    if (!u) return;
    const b = lineBounds(u.item.id);
    if (u.apart > 0 || u.machine.through) namedBox.setFromObject(u.machine.group);
    else { namedBox.min.set(b.minX, b.minY, b.minZ); namedBox.max.set(b.maxX, b.maxY, b.maxZ); }
  }
  /** The open machine that the user looks at: the selected one, the one the selected item sits in, or one left open */
  function openUnit(): Unit | undefined {
    const s = selected ? units.get(selected) : undefined;
    const parent = s?.item.parentId ? units.get(s.item.parentId) : undefined;
    return [s, parent].find((o) => o && isOpen(o)) ?? [...units.values()].find((o) => isOpen(o) && !o.autoOpen);
  }
  const openBox = new THREE.Box3();
  /** All pieces of the open machine as they stand now. Its rough shapes are not enough: a piece outside them would turn see-through */
  function gaugeOpen(): void {
    const u = openUnit();
    if (!u) return;
    openBox.setFromObject(u.machine.group);
    openBox.min.y = Math.max(openBox.min.y, 0.15); // above the slab, or the ground in front would give way too
  }
  /** What stands in front of the open machine gives way, unless the camera is far off */
  function lookIn(): void {
    const u = openUnit();
    const size = openBox.getSize(probe).length();
    lookInto(u ? openBox : null, u ? ease(Math.max(u.cut, u.apart)) * Math.min(1, Math.max(0, 5 - openBox.distanceToPoint(rig.camera.position) / size)) : 0);
  }
  /** Name the parts of the open machine: the selected item if it is in sight, else one that the user opened. */
  let named: string | null = null;
  function nameParts(): void {
    const s = selected ? units.get(selected) : undefined;
    const u = s ? (s.inside ? s : undefined) : [...units.values()].find((o) => isOpen(o) && !o.autoOpen && !o.machine.enclosed && !o.machine.through);
    if ((u?.item.id ?? null) === named) return;
    named = u?.item.id ?? null;
    labels.named = named;
    measure();
    const names = u ? (options.partNames?.(u.item.id) ?? []) : [];
    const size = Math.max(16, 3.6 * namedBox.getSize(probe).length());
    labels.setParts(names.flatMap(({ key, name }, i): LabelSpec[] => {
      const points = u!.machine.partLabels[key];
      return points ? [{ id: `${u!.item.id}/${key}`, kind: 'part', text: name, anchor: new THREE.Vector3(), points, priority: 70 - i, range: size }] : [];
    }));
  }

  // ------------------------------------------------------------ camera
  const rig = new Rig(canvas, walkSolids(), (m) => options.onMode?.(m));
  rig.reduced = options.reducedMotion ?? false;
  const lens = () => ({ fov: (rig.camera.fov * Math.PI) / 180, aspect: rig.camera.aspect });
  const lineBounds = (id: string): Bounds => { const b = emptyBounds(); for (const s of pickOf.get(id)!.shapes) shapeBounds(s, b); return b; };
  const boundsOf = (id: string): Bounds | null => {
    const p = pickOf.get(id);
    return p ? lineBounds(id) : null;
  };
  const cameraAngle = (): number => Math.atan2(rig.camera.position.z - rig.target.z, rig.camera.position.x - rig.target.x);
  function leaveWalk(): void { if (rig.leaveWalk()) options.onMode?.('orbit'); }

  const supports = findSupports(EQUIPMENT, CONNECTIONS);
  function flyTo(id: string): void {
    const u = units.get(id);
    const focus = u && (u.cutTo > 0 || u.apartTo > 0) ? u.machine.focus : undefined;
    const b = focus ? shapeBounds(siteShapes(u!.item, { ...u!.machine, shapes: [focus] })[0]!, emptyBounds()) : boundsOf(id);
    if (!b) return;
    leaveWalk();
    if (u && (u.apartTo > 0 || u.machine.through)) {
      // Make room for the pieces where they will be, or for what reaches into the tank
      u.machine.setExploded?.(ease(u.apartTo));
      const real = new THREE.Box3().setFromObject(u.machine.group);
      u.machine.setExploded?.(ease(u.apart));
      // Of something very long, like pipes all round a tank, the part near its connections is enough
      const near = u.apartTo > 0 ? Infinity : 4;
      const { minX, minY, minZ, maxX, maxY, maxZ } = b;
      growBounds(b, Math.max(real.min.x, minX - near), Math.max(real.min.y, minY - (focus ? 0 : near)), Math.max(real.min.z, minZ - near));
      growBounds(b, Math.min(real.max.x, maxX + near), Math.min(real.max.y, maxY + near), Math.min(real.max.z, maxZ + near));
    }
    const family = new Set([id, u?.item.parentId, ...(u ? (children.get(id) ?? []).map((c) => c.id) : [])]);
    const blockers = [...units.values()].filter((o) => !family.has(o.item.id) && !o.machine.enclosed && o.radius > 0.5).flatMap((o) => o.shapes);
    for (const [x, z] of INNER_TREES) blockers.push({ kind: 'cyl', x, y: 0, z, r: 2.6, h: 8 });
    for (const p of supports.portals) for (const z of [p.z0, p.z1]) blockers.push({ kind: 'cyl', x: p.x, y: 0, z, r: 0.3, h: p.beams[p.beams.length - 1]! });
    // Pipes and rack beams only matter in front of an opening
    if (u && (u.cutTo > 0 || u.apartTo > 0)) {
      for (const p of pipes.pickables) if (p.exposed) blockers.push(...p.shapes);
      for (const p of supports.portals) for (const y of p.beams) blockers.push({ kind: 'seg', a: [p.x, y, p.z0], b: [p.x, y, p.z1], r: 0.1 });
    }
    for (const p of supports.posts) if (p.top > 2) blockers.push({ kind: 'cyl', x: p.x, y: 0, z: p.z, r: 0.2, h: p.top });
    // A part on a big machine must not be hidden by that machine
    const parent = u?.item.parentId ? units.get(u.item.parentId) : undefined;
    const opened = u && u.cutTo > 0 ? u : parent && (parent.cutTo > 0 || u!.machine.enclosed) ? parent : undefined;
    if (parent && !opened) blockers.push(...parent.shapes.map((s): Shape => (s.kind === 'cyl' ? { ...s, r: s.r - 0.15, h: s.h - 0.1 } : s.kind === 'ball' ? { ...s, r: s.r - 0.15 } : s.kind === 'box' ? { ...s, hx: s.hx * 0.9, hy: s.hy * 0.9, hz: s.hz * 0.9 } : s)));
    // The opening is given in the machine's own frame, and items on a pipe are turned with it
    const facing = opened?.machine.cutFacing === undefined ? undefined : opened.machine.cutFacing - (opened.item.rotation * Math.PI) / 180;
    const outward = parent && !opened && u && u.item.id !== parent.item.id ? Math.atan2(u.item.position[2] - parent.item.position[2], u.item.position[0] - parent.item.position[0]) : undefined;
    const span = Math.max(b.maxX - b.minX, b.maxY - b.minY, b.maxZ - b.minZ);
    const small = span < 1.5;
    rig.goTo(findViewpoint(b, blockers, lens(), {
      azimuth: facing ?? (u && u.item.type in SIDE ? SIDE[u.item.type]! - (u.item.rotation * Math.PI) / 180 : outward !== undefined && small ? outward : rig.flying ? 1.05 : cameraAngle() * 0.35 + 1.05 * 0.65),
      // Leave room beside an open machine for the names of its parts
      fill: small ? 0.42 : span > 8 && u && (u.cutTo > 0 || u.apartTo > 0) && rig.camera.aspect < 1.3 ? 0.74 : span <= 12 ? 0.66 : 0.9, minDistance: small ? (opened === u ? 1.5 : 2.6) : 3.2, only: facing !== undefined,
    }));
    dirty = true;
  }
  function goToView(name: NamedView): void {
    leaveWalk();
    const fit = (b: Bounds, azimuth: number, el: number, fill: number) => rig.goTo(findViewpoint(b, [], lens(), { azimuth, elevations: [el], fill, only: true }));
    if (name === 'overview') fit({ minX: -76, maxX: 76, minY: 0, maxY: 8, minZ: -46, maxZ: 46 }, 1.2, 0.58, 0.98);
    else if (name === 'top') rig.go([0, 205, 6], [0, 0, 0]);
    else if (name === 'gate') rig.go([30, 8, 88], [6, 4, 0]);
    else {
      const b = emptyBounds();
      for (const u of units.values()) if (u.item.section === name && !u.item.parentId && !u.item.inline && !['hydrant', 'gas-detector', 'estop'].includes(u.item.type) && !['flare', 'weighbridge'].includes(u.item.id)) for (const s of u.shapes) shapeBounds(s, b);
      const [az, el] = ({ feed: [1.1, 0.5], digestion: [1.3, 0.52], cleaning: [1.2, 0.42], upgrading: [1.25, 0.45], dispatch: [0.75, 0.42], digestate: [-1.2, 0.5], safety: [1.3, 0.42] } as const)[name];
      fit(b, az, el, 1.0);
    }
    dirty = true;
  }

  // ------------------------------------------------------------ labels
  const linePoints = new Map<string, readonly THREE.Vector3[]>();
  const specs: LabelSpec[] = [];
  function labelSpecs(): void {
    for (const u of units.values()) {
      const i = u.item;
      const size = Math.max(...i.size);
      const g = u.machine.labelAnchor.clone().applyMatrix4(u.machine.group.matrixWorld);
      const ground = !i.parentId && !i.inline && i.type !== 'hydrant';
      const range = i.major && !i.parentId ? 480 : ground ? Math.max(80, size * 16) : i.type === 'hydrant' ? 40 : i.parentId ? 26 : 20;
      specs.push({ id: i.id, kind: 'item', text: i.name, anchor: g, priority: (i.major && !i.parentId ? 62 : ground ? 42 : 18) + Math.min(64, 2 * size), range: size > 13 && ground ? 480 : range });
    }
    for (const c of CONNECTIONS) {
      const path = pipes.paths.get(c.id)!;
      const s = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
      const n = Math.max(2, Math.min(40, Math.round(path.length / 1.5)));
      linePoints.set(c.id, Array.from({ length: n - 1 }, (_, i) => { path.sample((path.length * (i + 1)) / n, s); return new THREE.Vector3(s.x, Math.max(0.2, s.y) + 0.25, s.z); }));
      const to = EQUIPMENT.find((i) => i.id === c.to.item)!.name;
      const last = to.toLowerCase().split(' ').pop()!;
      specs.push({ id: c.id, kind: 'connection', text: c.name.includes(' to ') || c.name.toLowerCase().includes(last) ? c.name : fill('{x} → {y}', { x: c.name, y: to }), anchor: linePoints.get(c.id)![0]!.clone(), priority: 8, range: isBuried(c) ? 0 : 24, colour: MEDIA[c.medium].colour });
    }
  }
  /** Pipe labels sit where the line passes nearest to the middle of the view. */
  const focus = new THREE.Vector3();
  function movePipeLabels(): void {
    focus.copy(rig.target).lerp(rig.camera.position, 0.25);
    for (const s of specs) {
      if (s.kind !== 'connection') continue;
      let best = Infinity;
      for (const p of linePoints.get(s.id)!) { const d = p.distanceToSquared(focus); if (d < best) { best = d; s.anchor.copy(p); } }
    }
  }

  build();
  labelSpecs();
  const labels = new Labels(container, specs);
  labels.setCalm(rig.reduced);

  // ------------------------------------------------------------ pointer
  const ray: Ray = { ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0 };
  const probe = new THREE.Vector3();
  function pickAt(x: number, y: number): Picked | null {
    rig.camera.updateMatrixWorld();
    probe.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(rig.camera).sub(rig.camera.position).normalize();
    const c = rig.camera.position;
    ray.ox = c.x; ray.oy = c.y; ray.oz = c.z; ray.dx = probe.x; ray.dy = probe.y; ray.dz = probe.z;
    const p = pick(pickables, ray, px * 5);
    return p ? { kind: p.kind, id: p.id } : null;
  }
  let pointer: { x: number; y: number } | null = null;
  let press: { x: number; y: number; id: number } | null = null;
  const local = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const onDown = (e: PointerEvent) => { press = e.button === 0 && e.isPrimary ? { ...local(e), id: e.pointerId } : null; canvas.focus({ preventScroll: true }); };
  const onMove = (e: PointerEvent) => { if (e.pointerType !== 'touch') { pointer = e.buttons ? null : local(e); dirty = true; } };
  const onUp = (e: PointerEvent) => {
    const p = local(e);
    if (press && press.id === e.pointerId && Math.hypot(p.x - press.x, p.y - press.y) < 5) { const hit = pickAt(p.x, p.y); select(hit?.id ?? null); options.onSelect?.(hit); }
    press = null;
  };
  const onLeave = () => { pointer = null; setHover(null); dirty = true; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  function setHover(p: Picked | null): void {
    if ((p?.id ?? null) === hovered) return;
    hovered = p?.id ?? null;
    labels.hover = hovered;
    canvas.style.cursor = p ? 'pointer' : '';
    outlineOf(hovered !== selected && p?.kind === 'item' ? hovered : null, hoverLine);
    dirty = true;
    options.onHover?.(p);
  }
  function select(id: string | null): void {
    const known = id && pickOf.has(id) ? id : null;
    const before = selected;
    selected = known;
    labels.hot = known;
    if (hovered === known) hoverLine.clear();
    autoOpen(known);
    for (const i of [before, known]) { const p = i ? units.get(units.get(i)?.item.parentId ?? '') : undefined; if (p) applyState(p); }
    nameParts();
    gaugeOpen();
    outlineOf(known, selectLine);
    refreshGhosts();
    dirty = true;
  }

  // ------------------------------------------------------------ frame
  let time = 0;
  const ctx: { -readonly [K in keyof FrameContext]: FrameContext[K] } = { dt: 0, time: 0, sim, speed: 0, open: 1, inside: false };
  function updateMachines(dt: number): void {
    ctx.dt = dt; ctx.time = time;
    const c = rig.camera.position;
    for (const u of units.values()) {
      const [x, y, z] = u.item.position;
      if (quality === 'high' && !u.live) {
        const size = u.radius / (Math.hypot(c.x - x, c.y - y, c.z - z) * px);
        const far = size < (u.far ? FAR_PX * 1.15 : FAR_PX);
        if (far !== u.far) { u.far = far; batches!.solid.setFar(u.item.id, far); applyState(u); }
      } else if (quality === 'low' && !u.live) {
        const far = u.radius / (Math.hypot(c.x - x, c.y - y, c.z - z) * px) < FAR_PX * 0.7;
        if (far !== u.far) { u.far = far; applyState(u); }
      }
      if (u.ghost.length) { const on = u.covered && faces(units.get(u.item.parentId!)!); for (const g of u.ghost) g.visible = on; }
      if (!u.machine.update) continue;
      ctx.speed = sim.machines[u.item.id]?.speed ?? 0;
      ctx.open = sim.valves[u.item.id] ?? 1;
      ctx.inside = u.inside;
      u.machine.update(ctx);
      if (u.machine.roams) carry(u);
      const { carrier } = u.machine;
      if (carrier) {
        pickOf.get(u.item.id)!.exposed = carrier.visible;
        specs.find((q) => q.id === u.item.id)!.anchor.copy(u.machine.labelAnchor).applyMatrix4(carrier.matrixWorld);
      }
    }
  }
  /** Name, pick shape and, when it is selected, the camera go along with a vehicle */
  const went = new THREE.Vector3();
  function carry(u: Unit): void {
    u.shapes = pickOf.get(u.item.id)!.shapes = siteShapes(u.item, u.machine);
    const { anchor } = specs.find((s) => s.id === u.item.id)!;
    went.copy(anchor);
    anchor.copy(u.machine.labelAnchor).applyMatrix4(u.machine.group.matrixWorld);
    went.subVectors(anchor, went);
    pickOf.get(u.item.id)!.exposed = u.machine.group.visible;
    if (selected === u.item.id && !rig.reduced && went.lengthSq() < 4 && Math.hypot(anchor.x - rig.target.x, anchor.z - rig.target.z) < 15) rig.shift(went);
  }
  /** The filling hose is only a line of the plant while a truck stands at its end; the filling point shows it hung up otherwise */
  function showHose(): void {
    const on = truckDocked(sim);
    const hose = pickOf.get(HOSE)!;
    if (hose.exposed === on) return;
    hose.exposed = on;
    pipes.show(HOSE, on); flow.show(HOSE, on);
  }
  let [fps, cpu, frames, since] = [0, 0, 0, performance.now()];
  let last = performance.now();
  let renderedAt = 0;
  function draw(): void {
    site.follow(rig.camera);
    renderer.render(scene, rig.camera);
  }
  const alarmed = new Set<string>();
  const eye = new THREE.Raycaster();
  const toward = new THREE.Vector3();
  const sight: Sight = {
    get solids() { return solids; },
    exposed: (id) => pickOf.get(id)?.exposed ?? false,
    opened: (id) => units.get(id)?.inside ?? false,
    alarmed: (id) => alarmed.has(id),
    outline: { left: 0, right: 0, top: 0, bottom: 0 },
    kept: [],
    displays: [],
    clear(id, at) {
      const own = units.get(id.split('/')[0]!)!;
      const u = own.live || !own.item.parentId ? own : units.get(own.item.parentId)!;
      const from = rig.camera.position;
      if (own.covered) return faces(u);
      toward.copy(at).sub(from);
      const far = toward.length();
      eye.set(from, toward.normalize());
      // Points lie on or just inside what they name
      eye.far = far - Math.max(0.05, u.radius * 0.05);
      const between = (m: THREE.Mesh): boolean => {
        const look = m.material as THREE.Material;
        if (look.transparent) return false;
        const cuts = look.clippingPlanes;
        return eye.intersectObject(m, false).some((h) => !cuts?.length || !cuts.every((p) => p.distanceToPoint(h.point) < 0));
      };
      const { statics, moving, inside } = u.meshes;
      const shown = (m: THREE.Mesh): boolean => { for (let n: THREE.Object3D | null = m; n && n !== plant; n = n.parent) if (!n.visible) return false; return solidPiece(m); };
      return ![...statics, ...moving, ...inside].some((m) => shown(m) && between(m));
    },
  };
  /** Does the camera look into the opening of this machine? */
  const faces = (u: Unit): boolean => !!u.machine.removes?.(rig.camera.position.x - u.item.position[0], rig.camera.position.z - u.item.position[2]);
  const onScreen = (p: THREE.Vector3): [number, number] => { p.project(rig.camera); return [(p.x * 0.5 + 0.5) * width, (0.5 - p.y * 0.5) * height]; };
  interface Corner { readonly x: number; readonly y: number; readonly z: number }
  /** Where a box is on screen; nothing when it reaches behind the camera */
  function areaOf({ min, max }: { readonly min: Corner; readonly max: Corner }): Area | null {
    const p: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) { p.push(onScreen(probe.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z))); if (probe.z > 1) return null; }
    return frameOf(p);
  }
  /** The four corners of a display, if it faces the camera */
  function cornersOf(m: THREE.Mesh): Array<[number, number]> | null {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const { min, max } = m.geometry.boundingBox!;
    if (m.worldToLocal(probe.copy(rig.camera.position)).z <= 0) return null;
    return [[min.x, min.y], [max.x, min.y], [max.x, max.y], [min.x, max.y]].map(([x, y]) => onScreen(m.localToWorld(probe.set(x! * 1.04, y! * 1.04, 0))));
  }
  function labelPass(force: boolean): void {
    movePipeLabels();
    alarmed.clear();
    for (const a of Object.values(sim.state.activeAlarms)) for (const id of [a.itemId, ...(a.also ?? [])]) alarmed.add(id);
    for (const [id, f] of Object.entries(sim.state.faults)) if (f.stage === 'running') alarmed.add(FAULTS[id as FaultId].itemId);
    if (named) Object.assign(sight.outline, areaOf(namedBox));
    sight.kept.length = sight.displays.length = 0;
    const open = openUnit();
    for (const u of new Set([open, selected ? units.get(selected) : undefined])) {
      if (!u) continue;
      const b = lineBounds(u.item.id);
      const area = areaOf(u === open && u.apart > 0 ? openBox : { min: { x: b.minX, y: b.minY, z: b.minZ }, max: { x: b.maxX, y: b.maxY, z: b.maxZ } });
      // Of an open machine only what sits in or on it is named across it, not a pump beside it
      if (area) sight.kept.push({ area, own: (id) => { const o = units.get(id.split('/')[0]!); return !!o && (o === u || (o.item.parentId === u.item.id && (u !== open || o.machine.enclosed || o.machine.through || (o.item.position[1] > 0.1 && u.shapes.some((s) => contains(s, ...o.item.position, 0.6)))))); } });
      for (const m of u.meshes.moving.concat(u.meshes.always)) if ((m.material as THREE.Material).name === 'screen') { const d = cornersOf(m); if (d) sight.displays.push(d); }
    }
    labels.update(rig.camera, width, height, sight, force);
  }
  function frame(now: number): void {
    const passed = Math.max(0, (now - last) / 1000);
    const real = Math.min(0.1, passed);
    last = now;
    const t0 = performance.now();
    options.onFrame?.(real);
    const moved = rig.update(rig.flying ? passed : real); // a glide takes 1.2 s on a slow computer too
    if (pointer && !rig.flying && (moved || dirty)) setHover(pickAt(pointer.x, pointer.y));
    const opening = openUnits(real);
    const dt = paused ? 0 : real;
    time += dt;
    // Nothing moves and nothing changed: leave the last picture on screen. A slow heartbeat catches late label changes
    if (paused && !moved && !opening && !dirty && now - renderedAt > 400) return;
    if (moved || opening || dirty || !paused) renderedAt = now;
    dirty = false;
    updateMachines(dt);
    lookIn();
    showHose();
    flow.update(sim, dt, rig.camera, px);
    draw();
    labelPass(false);
    cpu += performance.now() - t0;
    frames++;
    if (now - since > 500) { fps = (frames * 1000) / (now - since); cpuMs = cpu / frames; frames = 0; cpu = 0; since = now; }
  }
  let cpuMs = 0;
  function resize(): void {
    width = Math.max(1, container.clientWidth);
    height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    rig.camera.aspect = width / height;
    rig.camera.updateProjectionMatrix();
    px = (2 * Math.tan((rig.camera.fov * Math.PI) / 360)) / height;
    pipes.setPixel(px);
    screen.value.set(width, height);
    dirty = true;
  }
  const watch = new ResizeObserver(() => { resize(); draw(); });
  resize();
  const wasReduced = rig.reduced;
  rig.reduced = true;
  goToView('overview');
  rig.reduced = wasReduced;
  watch.observe(container);
  renderer.setAnimationLoop(frame);

  const state = (): CameraState => {
    const [p, t] = [rig.camera.position, rig.target];
    return { mode: rig.mode, position: [p.x, p.y, p.z], target: [t.x, t.y, t.z], moving: rig.flying };
  };

  return {
    canvas,
    select,
    flyTo,
    goToView,
    resetView: () => goToView('overview'),
    setMode(mode) { rig.setMode(mode); dirty = true; },
    setPaused(p) { paused = p; dirty = true; },
    setQuality(q) {
      if (q === quality) return;
      const keep = [...units.values()].filter((u) => u.cutTo || u.apartTo).map((u) => [u.item.id, u.cutTo, u.apartTo, u.autoOpen] as const);
      const tinted = part;
      tearDown();
      quality = q;
      build();
      resize();
      for (const [id, cut, apart, auto] of keep) Object.assign(units.get(id)!, { cutTo: cut, apartTo: apart, autoOpen: auto });
      named = null;
      autoOpen(selected);
      nameParts();
      pipes.setFilter(filter); flow.setFilter(filter);
      refreshGhosts();
      outlineOf(selected, selectLine);
      if (tinted) tint(tinted.id, tinted.key);
      dirty = true;
    },
    setLabels(o) { labels.equipment = o.equipment ?? labels.equipment; labels.pipes = o.pipes ?? labels.pipes; labelPass(true); dirty = true; },
    setCutaway(id, on) { const u = units.get(id); if (u?.machine.setCutaway) { if (on && u.cutTo === 0) u.machine.turnCut?.(); u.cutTo = on ? 1 : 0; u.autoOpen = false; dirty = true;
      // An opening on the far side would show nothing: go round to it
      const off = cameraAngle() - (u.machine.cutFacing ?? cameraAngle());
      if (on && rig.mode !== 'walk' && Math.cos(off) < 0.7) flyTo(id);
    } },
    setExploded(id, amount) { const u = units.get(id); if (u?.machine.setExploded) { u.apartTo = Math.min(1, Math.max(0, amount)); dirty = true; } },
    abilities(id) { const m = units.get(id)?.machine; return { cutaway: !!m?.setCutaway, exploded: !!m?.setExploded, parts: m ? Object.keys(m.parts) : [] }; },
    setFlowFilter(media) { filter = media ? new Set(media) : null; pipes.setFilter(filter); flow.setFilter(filter); refreshGhosts(); dirty = true; },
    highlightConnection(id) { extraLine = id && pickOf.get(id)?.kind === 'connection' ? id : null; refreshGhosts(); dirty = true; },
    highlightPart(id, key) { tint(id, key); dirty = true; },
    getCameraState: state,
    setReducedMotion(on) { rig.reduced = on; labels.setCalm(on); },
    resize() { resize(); draw(); },
    renderOnce() { rig.update(0); openUnits(0); updateMachines(0); lookIn(); flow.update(sim, 0, rig.camera, px); draw(); labelPass(true); },
    pickAt,
    screenBox(id) {
      const b = boundsOf(id);
      if (!b) return null;
      rig.camera.updateMatrixWorld();
      return areaOf({ min: { x: b.minX, y: b.minY, z: b.minZ }, max: { x: b.maxX, y: b.maxY, z: b.maxZ } });
    },
    stats: (): ViewStats => ({ fps, cpuMs, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, markers: flow.count, labels: labels.shown, quality }),
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointerleave', onLeave);
      tearDown();
      selectLine.dispose(); hoverLine.dispose(); tintMaterials.forEach((m) => m.dispose()); ghostLook.dispose(); ghosts.forEach((m) => m.dispose());
      labels.dispose(); rig.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
