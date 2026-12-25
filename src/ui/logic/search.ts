/** Search for the equipment list: by name, tag, section or everyday words. Pure functions. */
import { EQUIPMENT, SECTIONS } from '../../data/equipment';
import type { EquipmentItem } from '../../data/equipment';
import { tr } from '../../data/i18n';
import { ROLES } from '../../data/content/roles';
import { ITEM_WORDS, TYPE_WORDS } from './searchWords';

const fold = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[₂]/g, '2').replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim();
interface Entry { readonly item: EquipmentItem; readonly name: string; readonly hindi: string; readonly tag: string; readonly words: string; readonly section: string; readonly role: string }
const sectionNames = new Map(SECTIONS.map((s) => [s.id, s.name]));
const ENTRIES: readonly Entry[] = EQUIPMENT.map((item) => ({
  item,
  name: ` ${fold(item.name)}`,
  hindi: ` ${fold(`${tr(item.name)} ${tr(ROLES[item.id] ?? '')}`)}`,
  tag: ` ${fold(item.tag ?? '')} ${fold(item.tag ?? '').replace(/ /g, '')}`,
  words: ` ${fold(`${TYPE_WORDS[item.type] ?? ''} ${ITEM_WORDS[item.id] ?? ''}`)}`,
  section: ` ${fold(sectionNames.get(item.section)!)}`,
  role: ` ${fold(ROLES[item.id] ?? '')}`,
}));
/** Words match from their start, so "gas" finds "gas holder" but not "degas". */
function score(e: Entry, word: string): number {
  const w = ` ${word}`;
  if (e.name.startsWith(w)) return 60;
  if (e.name.includes(w)) return 40;
  if (e.tag.includes(w)) return 35;
  if (e.hindi.includes(w)) return 30;
  if (e.words.includes(w)) return 20;
  if (e.section.includes(w)) return 8;
  if (e.role.includes(w)) return 5;
  return 0;
}
/** Best match first. An empty search returns everything in plant order. */
export function searchEquipment(query: string): EquipmentItem[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [...EQUIPMENT];
  // Plurals and simple endings: "pumps" should find "pump"
  const stem = (w: string) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w);
  const exactTag = /\d/.test(query);
  const hits: { item: EquipmentItem; s: number; i: number }[] = [];
  ENTRIES.forEach((e, i) => {
    let total = 0;
    for (const w of words) {
      const s = score(e, stem(w));
      if (!s) return;
      total += s;
    }
    if (e.name === ` ${fold(query)}`) total += 100;
    if (exactTag && (fold(e.item.tag ?? '') === fold(query) || e.tag.endsWith(` ${words.join('')}`))) total += 200;
    hits.push({ item: e.item, s: total + (e.item.major ? 3 : 0), i });
  });
  return hits.sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.item);
}

/** Items of one section with parts listed straight after the machine they belong to. */
export function sectionTree(section: string): { item: EquipmentItem; depth: 0 | 1 }[] {
  const all = EQUIPMENT.filter((i) => i.section === section);
  const ids = new Set(all.map((i) => i.id));
  const out: { item: EquipmentItem; depth: 0 | 1 }[] = [];
  for (const item of all) {
    if (item.parentId && ids.has(item.parentId)) continue;
    out.push({ item, depth: 0 });
    for (const child of all) if (child.parentId === item.id) out.push({ item: child, depth: 1 });
  }
  return out;
}
