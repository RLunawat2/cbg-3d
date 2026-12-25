/** What every panel can use. Panels never talk to each other directly: they go through the store or these actions. */
import type { PlantView } from '../scene/api';
import type { Sim } from '../sim';
import type { AlarmFeed } from './logic/alarmFeed';
import type { TrendStore } from './logic/trends';
import type { Store } from './store';

export interface SelectOptions {
  /** Move the camera there too (default true) */
  readonly fly?: boolean;
  /** Open the details panel even in the diagram (default true) */
  readonly reveal?: boolean;
  /** Light this connection too */
  readonly pipe?: string;
}
export interface Opened { cutaway: boolean; exploded: number }
export interface App {
  readonly sim: Sim;
  readonly store: Store;
  readonly trends: TrendStore;
  /** Alarms as of the last refresh */
  readonly alarms: () => AlarmFeed;
  /** The 3D view, or null when it is not there */
  readonly plant: () => PlantView | null;
  select(id: string | null, options?: SelectOptions): void;
  flyTo(id: string): void;
  /** Cutaway and exploded state of a machine, remembered while the page is open */
  opened(id: string): Readonly<Opened>;
  setOpened(id: string, patch: Partial<Opened>): void;
  setSpeed(simPerReal: number): void;
  openFault(id: string): void;
  restart(): void;
  /** Short message, shown for a few seconds and read out by screen readers */
  say(message: string): void;
  /** Call after the reader changed the plant: explains why nothing moves while the simulation is paused */
  touched(): void;
}
export interface Panel {
  readonly el: HTMLElement;
  /** Refresh live values. Called a few times a second while the panel is visible */
  update(): void;
  /** Called at every refresh, also while the panel is out of sight. Only for things that must not be missed */
  watch?(): void;
}
