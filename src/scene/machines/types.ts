/** The contract between the plant view and every machine. Read src/scene/README.md before adding one. */
import type * as THREE from 'three';
import type { Connection, EquipmentItem, Vec3 } from '../../data/equipment';
import type { Sim } from '../../sim';
import type { Shape } from '../core/shapes';
import type { Detail } from '../parts/geo';

/** What a builder gets. Everything is local to the item: origin at the centre of its base, metres, y up, x east, z south. */
export interface BuildContext {
  readonly item: EquipmentItem;
  readonly detail: Detail;
  /** Items whose parentId is this item. They are built separately; leave room for them */
  readonly children: readonly EquipmentItem[];
  /** Diameter (mm) of the line at each port, and the line itself */
  readonly lines: Readonly<Record<string, { readonly dn: number; readonly connection: Connection; readonly incoming: boolean }>>;
  /** Only for items that sit on a line: which line, and its direction at that point (local, so usually +x) */
  readonly on?: { readonly connection: Connection; readonly dn: number; readonly dir: Vec3 };
}

/** Handed to update() every frame that is not paused. Read the simulation, never write to it. */
export interface FrameContext {
  /** Real seconds since the last frame, at most 0.1. Multiply by a machine speed for turning parts */
  readonly dt: number;
  /** Real seconds of unpaused animation so far */
  readonly time: number;
  readonly sim: Sim;
  /** 0..1.5 from sim.machines, or 0 when the item has no entry */
  readonly speed: number;
  /** How far open, 0..1, from sim.valves; 1 when the item is not a valve */
  readonly open: number;
  /** The inside pieces are being drawn now. When false, skip the work of moving them */
  readonly inside: boolean;
}

export interface Machine {
  /** Local origin = centre of the base. The view positions and turns it; builders must not */
  readonly group: THREE.Group;
  /** Same keys as parts[].key in src/data/content/explain, so a panel can point at them */
  readonly parts: Readonly<Record<string, THREE.Object3D>>;
  /** Points that part names point at, best first; they move with the pieces */
  readonly partLabels: Readonly<Record<string, readonly THREE.Object3D[]>>;
  /** Label position, local */
  readonly labelAnchor: THREE.Vector3;
  /** 0 = closed, 1 = fully open. The view animates the value */
  setCutaway?(t: number): void;
  /** Compass direction the opening faces, radians, local: 0 = east, PI/2 = south. fly-to uses it while the machine is open */
  cutFacing?: number;
  /**
   * Turn the opening toward another side, so that something inside can be seen; without an angle, back to the usual side.
   * `beside`: put a cut face right at that angle, to slice through what sits in the wall. Call before setCutaway
   */
  turnCut?(facing?: number, beside?: boolean): void;
  /** Is the wall or roof at this place (local x, z) cut away now? What is mounted there goes with it */
  removes?(x: number, z: number): boolean;
  /** 0 = assembled, 1 = fully apart. The view animates the value */
  setExploded?(t: number): void;
  update?(ctx: FrameContext): void;
  /** A vehicle that leaves its place: update() moves its pieces, `shapes` and `labelAnchor`, and the view reads those every frame. Give its pieces the role 'always' */
  roams?: boolean;
  /** Rough solid shapes, local, used for picking, for hiding labels and for finding a clear camera side. Default: the item's box or cylinder */
  readonly shapes?: readonly Shape[];
  /** The part of a tall machine worth looking at once it is open; fly-to frames this instead of the whole */
  readonly focus?: Shape;
  /** True when the item sits inside its closed parent: hidden and not pickable until the parent opens */
  readonly enclosed?: boolean;
  /** True when the item goes through the wall or roof of its parent: selecting it opens the parent right beside it */
  readonly through?: boolean;
  /** For an item all round the inside of its parent: the angle the parent's opening should reach to when this is selected, if not the usual one */
  readonly side?: number;
  /** Set when the item drives about: everything hangs on this group. Its name and outline follow it, and disappear with it */
  readonly carrier?: THREE.Group;
  /** Free private materials and textures. The view frees all geometry */
  dispose?(): void;
}
export type MachineBuilder = (ctx: BuildContext) => Machine;

/**
 * How a mesh is drawn; set by Kit, inherited by children.
 * static: merged with the rest of the plant.  moving: drawn by itself when near, merged at rest when far away.
 * always: drawn by itself at any distance.  inside: only drawn while the machine is cut open, exploded or a part is highlighted.
 */
export type Role = 'static' | 'moving' | 'always' | 'inside';
