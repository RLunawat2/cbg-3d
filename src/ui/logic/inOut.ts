/** What goes into and out of any item, worked out from the connections. Never written by hand. */
import { CONNECTIONS, EQUIPMENT, getConnection, getItem } from '../../data/equipment';
import type { Connection, EquipmentItem } from '../../data/equipment';
import { fill } from '../../data/i18n';
import { MEDIA } from '../../data/media';

export interface FlowRow {
  readonly connection: Connection;
  /** The item at the other end */
  readonly other: EquipmentItem;
  /** Set when the line joins a smaller item that belongs to this one, for example heating coils */
  readonly via?: EquipmentItem;
}
export interface InOut {
  readonly into: readonly FlowRow[];
  readonly outOf: readonly FlowRow[];
  /** The line this item sits on */
  readonly on: Connection | null;
  /** Set when the rows belong to the bigger item, because this one has no pipe of its own */
  readonly borrowedFrom: EquipmentItem | null;
  /** One sentence when the lists need explaining */
  readonly note: string;
}
export const childrenOf = (id: string): EquipmentItem[] => EQUIPMENT.filter((i) => i.parentId === id);
export const parentOf = (id: string): EquipmentItem | null => {
  const p = getItem(id).parentId;
  return p ? getItem(p) : null;
};

const byImportance = (a: FlowRow, b: FlowRow) => Number(MEDIA[a.connection.medium].kind === 'energy') - Number(MEDIA[b.connection.medium].kind === 'energy');

function ownRows(id: string): { into: FlowRow[]; outOf: FlowRow[] } {
  const family = new Set([id, ...childrenOf(id).map((i) => i.id)]);
  const into: FlowRow[] = [];
  const outOf: FlowRow[] = [];
  const row = (connection: Connection, mine: string, other: string): FlowRow => ({ connection, other: getItem(other), ...(mine === id ? {} : { via: getItem(mine) }) });
  for (const q of CONNECTIONS) {
    const [a, b] = [q.from.item, q.to.item];
    const loop = a === b;
    if (family.has(b) && (loop || !family.has(a))) into.push(row(q, b, a));
    if (family.has(a) && (loop || !family.has(b))) outOf.push(row(q, a, b));
  }
  return { into: into.sort(byImportance), outOf: outOf.sort(byImportance) };
}

export function inOut(id: string): InOut {
  const it = getItem(id);
  if (it.inline) {
    const q = getConnection(it.inline.connectionId);
    const isLoop = q.from.item === q.to.item;
    return {
      into: [{ connection: q, other: getItem(q.from.item) }], outOf: [{ connection: q, other: getItem(q.to.item) }], on: q, borrowedFrom: null,
      note: isLoop ? 'Its signal travels on a cable loop that starts and ends in the control room.' : '',
    };
  }
  const own = ownRows(id);
  if (own.into.length || own.outOf.length) return { ...own, on: null, borrowedFrom: null, note: it.standalone ?? '' };
  const parent = parentOf(id);
  if (!parent) return { into: [], outOf: [], on: null, borrowedFrom: null, note: it.standalone ?? 'Nothing is piped to this item.' };
  const what = it.type === 'instrument' ? 'It only measures, so nothing flows through it.' : it.type === 'agitator' ? 'It only stirs, so nothing is piped to it.' : 'It has no pipe of its own.';
  return { ...ownRows(parent.id), on: null, borrowedFrom: parent, note: `${what} ${fill('These are the flows of the {x}, which it belongs to.', { x: lowerName(parent.name) })}` };
}
/** Name inside a sentence: "Primary digester" becomes "primary digester", but "VPSA skid" and "H2S scrubber" stay. */
const lowerName = (name: string): string => (/^[A-Z][a-z]/.test(name) ? name[0]!.toLowerCase() + name.slice(1) : name);
