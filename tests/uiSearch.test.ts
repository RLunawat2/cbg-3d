import { describe, expect, it } from 'vitest';
import { EQUIPMENT, SECTIONS } from '../src/data/equipment';
import { searchEquipment, sectionTree } from '../src/ui/logic/search';
import { ITEM_WORDS } from '../src/ui/logic/searchWords';

const ids = (q: string) => searchEquipment(q).map((i) => i.id);
describe('equipment search', () => {
  it('finds every item first by its exact name, and by its tag', () => {
    for (const i of EQUIPMENT) {
      expect(ids(i.name)[0], i.name).toBe(i.id);
      if (i.tag) expect(ids(i.tag).slice(0, 4), i.tag).toContain(i.id);
      if (i.tag) expect(ids(i.tag.toLowerCase().replace('-', '')), i.tag).toContain(i.id);
    }
  });
  it('finds things by everyday words', () => {
    const cases: [string, string][] = [
      ['stirrer', 'agitator-p1'], ['fridge', 'chiller'], ['thermometer', 'tt-primary'], ['truck', 'cascade-truck'], ['rotten egg', 'h2s-scrubber'],
      ['balloon', 'gas-holder'], ['chimney', 'offgas-stack'], ['fire', 'flare'], ['electricity', 'electrical-panel'], ['fertiliser', 'digestate-loading'], ['pumps', 'feed-pump'],
      ['one-way valve', 'nrv-feed'], ['leak', 'gd-cleaning'], ['emergency stop', 'esd-digestion'],
    ];
    for (const [q, id] of cases) expect(ids(q), q).toContain(id);
  });
  it('finds a whole section, and nothing for nonsense', () => {
    expect(ids('gas cleaning')).toEqual(expect.arrayContaining(['carbon-filter', 'biogas-blower', 'chiller']));
    expect(ids('zzzz')).toEqual([]);
    expect(ids('  ')).toHaveLength(EQUIPMENT.length);
    expect(ids('gas holder')[0]).toBe('gas-holder');
  });
  it('lists all items once, with parts after their machine', () => {
    const all = SECTIONS.flatMap((s) => sectionTree(s.id).map((n) => n.item.id));
    expect(all.length).toBe(EQUIPMENT.length);
    expect(new Set(all).size).toBe(EQUIPMENT.length);
    const dig = sectionTree('digestion').map((n) => n.item.id);
    expect(dig.indexOf('agitator-p1')).toBeGreaterThan(dig.indexOf('primary-digester'));
    expect(dig.indexOf('agitator-p1')).toBeLessThan(dig.indexOf('secondary-digester'));
  });
  it('extra words belong to real items', () => {
    const known = new Set(EQUIPMENT.map((i) => i.id));
    expect(Object.keys(ITEM_WORDS).filter((id) => !known.has(id))).toEqual([]);
  });
});
