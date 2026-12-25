import { describe, expect, it, vi } from 'vitest';
import { CONNECTIONS, EQUIPMENT } from '../src/data/equipment';
import { createSim } from '../src/sim';
import type { Alarm } from '../src/sim';
import { EXPLANATIONS } from '../src/ui/explain';
import { createAlarmFeed, LINGER_MS } from '../src/ui/logic/alarmFeed';
import { clockText, durationText, flowText, formatValue, speedText } from '../src/ui/logic/format';
import { inOut } from '../src/ui/logic/inOut';
import { createTick } from '../src/ui/logic/loop';
import { linkMix, wholePercents } from '../src/ui/logic/mix';
import { loadSettings, saveSettings } from '../src/ui/settings';
import { createStore, parseHash, toHash } from '../src/ui/store';
import type { UiState } from '../src/ui/store';

describe('words and numbers', () => {
  it('formats values with sensible decimals', () => {
    expect(formatValue(37.04, '°C')).toBe('37.0 °C');
    expect(formatValue(7.3254, '')).toBe('7.33');
    expect(formatValue(4994.4, 'kg/day')).toBe('4,994 kg/day');
    expect(formatValue(481.38, 'Nm³/h')).toBe('481 Nm³/h');
    expect(formatValue(50.006, '%')).toBe('50%');
    expect(formatValue(-0.001, 'Nm³/h')).toBe('0.00 Nm³/h');
    expect(formatValue('Running')).toBe('Running');
    expect(formatValue(NaN, 'm')).toBe('no reading m');
  });
  it('gives small flows in units people can picture', () => {
    expect(flowText({ value: 0.25, unit: 'm3/h' })).toBe('250 litres/h');
    expect(flowText({ value: 0.02, unit: 't/h' })).toBe('20 kg/h');
    expect(flowText({ value: 0, unit: 'Nm3/h' })).toBe('Not flowing now');
    expect(flowText({ value: 13.2, unit: 'm3/h' })).toBe('13.2 m³/h');
    expect(flowText({ value: 1, unit: 'on' })).toBe('Signal healthy');
    expect(flowText({ value: 177, unit: 'kW' })).toBe('Power on');
  });
  it('says times and speeds in words', () => {
    expect(clockText(0)).toBe('Day 1, 00:00');
    expect(clockText(2 * 86_400 + 14 * 3600 + 20 * 60)).toBe('Day 3, 14:20');
    expect([1, 60, 120, 600, 3600, 21_600, 43_200, 86_400, 172_800].map(speedText)).toEqual([
      'Real time', '1 minute per second', '2 minutes per second', '10 minutes per second', '1 hour per second', '6 hours per second', '12 hours per second', '1 day per second', '2 days per second']);
    expect(durationText(90 * 60)).toBe('1 hour');
    expect(durationText(28 * 3600)).toBe('1 day 4 hours');
  });
});

describe('feed mix', () => {
  it('always adds up to 100 and keeps the other two in proportion', () => {
    const m = linkMix([54.3, 20, 25.7], 0, 80);
    expect(m[0] + m[1] + m[2]).toBeCloseTo(100, 9);
    expect(m[1] / m[2]).toBeCloseTo(20 / 25.7, 9);
    expect(linkMix([100, 0, 0], 0, 40)).toEqual([40, 30, 30]);
    expect(linkMix([54, 20, 26], 2, 100)).toEqual([0, 0, 100]);
    for (const x of [[1, 1, 1], [54.3, 20, 25.7], [0, 0, 5]] as const) expect(wholePercents(x).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe('what goes in and out', () => {
  it('has rows for every one of the items, from real connections', () => {
    const ids = new Set(CONNECTIONS.map((q) => q.id));
    for (const i of EQUIPMENT) {
      const x = inOut(i.id);
      expect(x.into.length + x.outOf.length, i.id).toBeGreaterThan(0);
      for (const r of [...x.into, ...x.outOf]) {
        expect(ids.has(r.connection.id)).toBe(true);
        const isLoop = r.connection.from.item === r.connection.to.item;
        if (!isLoop) expect(r.other.id, i.id).not.toBe(i.id);
      }
      if (x.borrowedFrom) expect(x.note.length, i.id).toBeGreaterThan(20);
    }
  });
  it('shows every connection at both of its ends', () => {
    for (const q of CONNECTIONS) {
      expect(inOut(q.from.item).outOf.some((r) => r.connection.id === q.id), q.id).toBe(true);
      expect(inOut(q.to.item).into.some((r) => r.connection.id === q.id), q.id).toBe(true);
    }
  });
  it('knows a valve sits on a line, and that hot water enters a digester through its coils', () => {
    const valve = inOut('v-transfer');
    expect(valve.on?.id).toBe('digester-transfer');
    expect([valve.into[0]!.other.id, valve.outOf[0]!.other.id]).toEqual(['primary-digester', 'secondary-digester']);
    expect(inOut('primary-digester').into.find((r) => r.connection.id === 'hot-supply-primary')?.via?.id).toBe('primary-heating-coils');
    expect(inOut('agitator-p1').borrowedFrom?.id).toBe('primary-digester');
  });
});

describe('alarm feed', () => {
  const alarm = (id: string, o: Partial<Alarm> = {}): Alarm => ({ id, severity: 'warning', message: id, itemId: 'flare', time: 0, clearedAt: null, count: 1, ...o });
  it('keeps a cleared alarm for a few real seconds, even when it came and went between two looks', () => {
    const feed = createAlarmFeed();
    const quick = alarm('quick', { clearedAt: 5 });
    const state = { activeAlarms: {} as Record<string, Alarm>, alarmLog: [quick] };
    let f = feed(state, 1000);
    expect([f.fresh, f.justCleared, f.earlier]).toEqual([[quick], [quick], []]);
    f = feed(state, 1000 + LINGER_MS - 1);
    expect([f.fresh.length, f.justCleared.length]).toEqual([0, 1]);
    f = feed(state, 1000 + LINGER_MS + 1);
    expect([f.justCleared.length, f.earlier.length]).toEqual([0, 1]);
    quick.count = 2;
    expect(feed(state, 9000).fresh).toEqual([quick]);
  });
  it('puts the most serious first', () => {
    const [a, b, c] = [alarm('a', { severity: 'notice', time: 9 }), alarm('b', { severity: 'alarm' }), alarm('c', { time: 3 })];
    expect(createAlarmFeed()({ activeAlarms: { a, b, c }, alarmLog: [a, b, c] }, 0).active.map((x) => x.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('main loop', () => {
  it('caps long frames, stops when paused, and refreshes a few times a second', () => {
    let paused = false;
    const [step, refresh] = [vi.fn(), vi.fn()];
    const tick = createTick({ step, refresh, paused: () => paused, refreshEveryMs: () => 200 });
    tick(0.016, 16);
    expect(step).toHaveBeenLastCalledWith(0.016);
    tick(5, 5000);
    expect(step).toHaveBeenLastCalledWith(0.05);
    paused = true;
    refresh.mockClear();
    for (let t = 10_000; t < 11_000; t += 16) tick(0.016, t);
    expect(step).toHaveBeenCalledTimes(2);
    expect(refresh.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(refresh.mock.calls.length).toBeLessThanOrEqual(6);
  });
});

describe('page state', () => {
  it('survives blocked or damaged storage', () => {
    const blocked = () => { throw new Error('blocked'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
    expect(loadSettings(false)).toEqual({ quality: 'high', labels: true, motionPaused: false, tourSeen: false, lang: 'en' });
    expect(() => saveSettings({ quality: 'low', labels: true, motionPaused: true, tourSeen: true, lang: 'en' })).not.toThrow();
    let kept = '{"quality":"ultra","labels":false';
    vi.stubGlobal('localStorage', { getItem: () => kept });
    expect(loadSettings(true)).toEqual({ quality: 'high', labels: true, motionPaused: true, tourSeen: false, lang: 'en' });
    kept = '{"quality":"low","labels":false,"motionPaused":false,"tourSeen":true}';
    expect(loadSettings(true)).toEqual({ quality: 'low', labels: false, motionPaused: false, tourSeen: true, lang: 'en' });
    vi.unstubAllGlobals();
  });
  it('reads and writes the address', () => {
    expect(parseHash(toHash('diagram', 'boiler'))).toEqual({ view: 'diagram', selected: 'boiler' });
    expect(parseHash('#plant/flare-line').selected).toBe('flare-line');
    expect(parseHash('#nonsense/<b>')).toEqual({ view: null, selected: null });
  });
  it('tells listeners only about real changes', () => {
    const store = createStore({ view: 'plant', selected: null } as UiState);
    const seen: string[][] = [];
    store.subscribe((_s, changed) => seen.push([...changed]));
    store.set({ view: 'plant' });
    store.set({ view: 'diagram', selected: 'boiler' });
    expect(seen).toEqual([['view', 'selected']]);
  });
});

it('every item has a full explanation', () => {
  expect(EQUIPMENT.filter((i) => !EXPLANATIONS[i.id]).map((i) => i.id)).toEqual([]);
});
it('every live value of every item can be shown as text', () => {
  const sim = createSim();
  for (const i of EQUIPMENT) {
    const rows = sim.itemReadings(i.id);
    expect(rows.length, i.id).toBeGreaterThan(0);
    for (const r of rows) expect(formatValue(r.value, r.unit), `${i.id} ${r.label}`).toMatch(/\S/);
  }
});
