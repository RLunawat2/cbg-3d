import { describe, expect, it } from 'vitest';
import { BALANCE as b } from '../src/data/balance';
import { PIECE_NAMES, STOPS } from '../src/data/content/tour';
import { d } from '../src/data/design';
import { getConnection, getItem } from '../src/data/equipment';
import { accountAt, STAGES } from '../src/data/tonne';

describe('one tonne of feed', () => {
  const kg = (stage: (typeof STAGES)[number], id: string) => accountAt(stage).pieces.find((p) => p.id === id)!;
  it.each(STAGES)('adds up when %s: 1,000 kg plus what joined it', (stage) => {
    const { pieces, joined } = accountAt(stage);
    expect(pieces.reduce((n, p) => n + p.kg, 0)).toBeCloseTo(1000 + joined.water + joined.recycled + joined.air, 6);
    for (const p of pieces) expect(p.kg, p.id).toBeGreaterThan(0);
  });
  it('gives the plant totals back when multiplied by the daily feed', () => {
    const daily = (x: number) => x * b.feedTotal; // kg per tonne x tonnes a day
    expect(daily(kg('pressed', 'cbg').kg)).toBeCloseTo(d('cbgOutput'), 0);
    expect(daily(kg('pressed', 'cbg').nm3!)).toBeCloseTo(b.productNm3, 6);
    expect(daily(kg('secondary', 'gas').nm3!)).toBeCloseTo(b.rawTotal, 6);
    expect(daily(kg('pressed', 'fibre').kg)).toBeCloseTo(b.solids * 1000, 6);
    expect(kg('pressed', 'returned').kg).toBeCloseTo(accountAt('mixed').joined.recycled, 9);
  });
});

describe('tour stops', () => {
  it('there are 16 to 20, each with a real item and a pipe that touches the story', () => {
    expect(STOPS.length).toBeGreaterThanOrEqual(16);
    expect(STOPS.length).toBeLessThanOrEqual(20);
    expect(new Set(STOPS.map((s) => s.item)).size).toBe(STOPS.length);
    for (const s of STOPS) { getItem(s.item); getConnection(s.pipe); }
  });
  it('the tonne only moves forward, and every piece shown exists at that stop and has a name', () => {
    const order = STOPS.map((s) => STAGES.indexOf(s.stage));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    for (const s of STOPS) {
      const ids = accountAt(s.stage).pieces.map((p) => p.id);
      for (const id of s.here) expect(ids, s.item).toContain(id);
      for (const id of ids) expect(PIECE_NAMES[id]).toBeTruthy();
    }
  });
  it('every card has 2 to 4 short sentences', () => {
    for (const s of STOPS) {
      const sentences = s.text.split(/(?<=[.?!]) (?=[A-Z])/);
      expect(sentences.length, s.title).toBeGreaterThanOrEqual(2);
      expect(sentences.length, s.title).toBeLessThanOrEqual(4);
      for (const t of sentences) expect(t.split(' ').length, t).toBeLessThanOrEqual(27);
    }
  });
});
