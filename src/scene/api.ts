/** Public types of the 3D view. The app shell needs only this and createPlantView. */
import type { SectionId, Vec3 } from '../data/equipment';
import type { MediumId } from '../data/media';
import type { Sim } from '../sim';

/** An item (equipment.ts EQUIPMENT) or a pipe, conveyor, hose or cable (CONNECTIONS). IDs are unique across both. */
export type Picked = { readonly kind: 'item' | 'connection'; readonly id: string };
export type Quality = 'high' | 'low';
export type ViewMode = 'orbit' | 'walk';

export interface PlantViewOptions {
  /** Read only: the view never changes it and never steps it */
  readonly sim: Sim;
  /** The user clicked something, or empty ground (null). Not called by select() */
  readonly onSelect?: (picked: Picked | null) => void;
  readonly onHover?: (picked: Picked | null) => void;
  /** Called at the start of every frame with real seconds, before the view reads the sim. The place to call sim.step() */
  readonly onFrame?: (dt: number) => void;
  /** The view changed mode by itself (Escape leaves walk mode) */
  readonly onMode?: (mode: ViewMode) => void;
  /** Names of the parts of an item, keyed like Machine.parts. Shown beside the parts while the item is open or apart */
  readonly partNames?: (id: string) => ReadonlyArray<{ readonly key: string; readonly name: string }>;
  /** Camera moves are instant instead of gliding */
  readonly reducedMotion?: boolean;
  readonly quality?: Quality;
}
export interface LabelOptions {
  /** Names of equipment */
  equipment?: boolean;
  /** Names and direction of pipes near the camera or selected */
  pipes?: boolean;
}
export type NamedView = 'overview' | 'top' | 'gate' | SectionId;
export interface CameraState { readonly mode: ViewMode; readonly position: Vec3; readonly target: Vec3; readonly moving: boolean }
export interface ViewStats {
  readonly fps: number;
  /** Time the page spends per frame, ms */
  readonly cpuMs: number;
  readonly drawCalls: number; readonly triangles: number;
  readonly markers: number; readonly labels: number;
  readonly quality: Quality;
}
export interface HelpLine { readonly keys: string; readonly does: string }

export interface PlantView {
  /** Outline an item or connection; null clears it. An item hidden inside a machine opens that machine while selected */
  select(id: string | null): void;
  /** Glide to an item or connection and frame it from a clear side */
  flyTo(id: string): void;
  /** Back to the default overview, in orbit mode */
  resetView(): void;
  goToView(name: NamedView): void;
  setMode(mode: ViewMode): void;
  /** Stops all motion in the plant. The camera still works */
  setPaused(paused: boolean): void;
  setQuality(quality: Quality): void;
  setLabels(options: LabelOptions): void;
  setCutaway(id: string, on: boolean): void;
  /** 0 = assembled, 1 = fully apart */
  setExploded(id: string, amount: number): void;
  /** Can this item be opened or taken apart? For showing or hiding buttons */
  abilities(id: string): { cutaway: boolean; exploded: boolean; parts: readonly string[] };
  /** Show only these media in full colour; null shows all. Buried cables and mains appear when their medium is listed */
  setFlowFilter(media: readonly MediumId[] | null): void;
  /** Outline one connection, visible even through machines and ground, besides the selection */
  highlightConnection(id: string | null): void;
  /** Calmly tint one part (parts[].key in the explanation). Does nothing if the machine has no such part */
  highlightPart(id: string, partKey: string | null): void;
  getCameraState(): CameraState;
  setReducedMotion(on: boolean): void;
  /** Call when the container changes size (the view also watches it by itself) */
  resize(): void;
  renderOnce(): void;
  /** What is under a point, in CSS pixels from the top left of the view */
  pickAt(x: number, y: number): Picked | null;
  /** Box around an item or connection on screen, CSS pixels; null when behind the camera */
  screenBox(id: string): { left: number; top: number; right: number; bottom: number } | null;
  dispose(): void;
  readonly stats: () => ViewStats;
  /** The canvas, for focus and screenshots */
  readonly canvas: HTMLCanvasElement;
}

/** On-screen help for each mode, ready to show. */
export const VIEW_HELP: Readonly<Record<ViewMode, readonly HelpLine[]>> = {
  orbit: [
    { keys: 'Drag', does: 'turn the view' },
    { keys: 'Right-drag', does: 'move sideways' },
    { keys: 'Scroll', does: 'move closer or further away' },
    { keys: 'Click', does: 'open a machine or pipe' },
  ],
  walk: [
    { keys: 'W A S D or arrow keys', does: 'walk' },
    { keys: 'Drag', does: 'look around' },
    { keys: 'Shift', does: 'walk faster' },
    { keys: 'Click', does: 'open a machine or pipe' },
    { keys: 'Esc', does: 'go back to the overview controls' },
  ],
};
export const NAMED_VIEWS: ReadonlyArray<{ readonly id: NamedView; readonly name: string }> = [
  { id: 'overview', name: 'Whole plant' }, { id: 'top', name: 'From above' }, { id: 'gate', name: 'From the gate' },
  { id: 'feed', name: 'Feed' }, { id: 'digestion', name: 'Digestion' }, { id: 'cleaning', name: 'Gas cleaning' }, { id: 'upgrading', name: 'Upgrading' },
  { id: 'dispatch', name: 'Dispatch' }, { id: 'digestate', name: 'Digestate' }, { id: 'safety', name: 'Safety and utilities' },
];
