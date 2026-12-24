/** What the page is showing now. The plant itself lives in the simulation; nothing here copies its values. */
import { CONNECTIONS, EQUIPMENT } from '../data/equipment';
import type { ViewMode } from '../scene/api';
import type { Settings } from './settings';

export type View = 'plant' | 'diagram';
export type LeftTab = 'equipment' | 'controls' | 'faults';
export type RightTab = 'item' | 'overview' | 'trends' | 'alarms';
export interface UiState {
  view: View;
  /** Equipment or connection id */
  selected: string | null;
  leftTab: LeftTab;
  rightTab: RightTab;
  /** Panels remember being open separately for each view, because the diagram needs the full width */
  open: Record<View, { left: boolean; right: boolean }>;
  simPaused: boolean;
  mode: ViewMode;
  settings: Settings;
}
export type Listener = (state: Readonly<UiState>, changed: ReadonlySet<keyof UiState>) => void;

export interface Store {
  readonly state: Readonly<UiState>;
  set(patch: Partial<UiState>): void;
  subscribe(run: Listener): void;
}
export function createStore(initial: UiState): Store {
  let state = initial;
  const listeners = [] as Listener[];
  return {
    get state() { return state; },
    set(patch) {
      const changed = new Set((Object.keys(patch) as (keyof UiState)[]).filter((k) => state[k] !== patch[k]));
      if (!changed.size) return;
      state = { ...state, ...patch };
      for (const run of listeners) run(state, changed);
    },
    subscribe(run) {
      listeners.push(run);
    },
  };
}
const itemIds = new Set(EQUIPMENT.map((i) => i.id));
const connectionIds = new Set(CONNECTIONS.map((q) => q.id));
export const isItem = (id: string | null): id is string => id !== null && itemIds.has(id);
export const isConnection = (id: string | null): id is string => id !== null && connectionIds.has(id);
/** The part of the address after #: "diagram/boiler" */
export function parseHash(hash: string): { view: View | null; selected: string | null } {
  const [view, id = ''] = hash.replace(/^#/, '').split('/');
  return { view: view === 'plant' || view === 'diagram' ? view : null, selected: isItem(id) || isConnection(id) ? id : null };
}
export const toHash = (view: View, selected: string | null): string => `#${view}${selected ? `/${selected}` : ''}`;
