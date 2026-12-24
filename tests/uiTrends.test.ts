import { describe, expect, it } from 'vitest';
import { DAY } from '../src/ui/logic/format';
import { niceAxis, spanFor, SPANS, timeTicks, TrendStore } from '../src/ui/logic/trends';

describe('trend history', () => {
  it('keeps a full window at every length without growing', () => {
    const s = new TrendStore(['a', 'b']);
    for (let t = 0; t <= 120 * DAY; t += 900) s.push(t, [t, -t]);
    for (const span of SPANS) {
      const v = s.view('b', span);
      expect(v.t.length).toBeLessThanOrEqual(250);
      expect(v.t.length).toBeGreaterThan(span <= 1 ? 20 : 200);
      expect(v.to).toBe(120 * DAY);
      expect(v.t[v.t.length - 1]).toBe(120 * DAY);
      expect(v.t[0]! - v.from).toBeLessThan((span * DAY) / 100 + 900);
      v.t.forEach((t, i) => expect(v.v[i]).toBe(-t));
      for (let i = 1; i < v.t.length; i++) expect(v.t[i]!).toBeGreaterThan(v.t[i - 1]!);
    }
  });
  it('grows from the left at the start, and starts again after a restart', () => {
    const s = new TrendStore(['a']);
    s.push(0, [1]);
    s.push(3600, [2]);
    expect(s.view('a', 7)).toMatchObject({ from: 0, to: 7 * DAY, v: [1, 2] });
    s.push(10, [5]);
    expect(s.view('a', 7).v).toEqual([5]);
    s.push(10, [6]);
    expect(s.view('a', 7).v).toEqual([5]);
  });
  it('picks a window that suits the time speed', () => {
    expect([1, 60, 600, 3600, 21_600, 43_200, 172_800].map(spanFor)).toEqual([0.25, 0.25, 1, 7, 30, 90, 90]);
  });
  it('makes round axis marks', () => {
    expect(niceAxis(6.1, 7.9).ticks).toEqual([6, 7, 8]);
    expect(niceAxis(0, 100).ticks).toEqual([0, 50, 100]);
    const flat = niceAxis(5000, 5000);
    expect(flat.max).toBeGreaterThan(flat.min);
    for (const [a, b] of [[4500, 5500], [0.2, 0.4], [6.9, 7.8]] as const) {
      const x = niceAxis(a, b);
      expect(x.min <= a && x.max >= b && x.ticks.length >= 3 && x.ticks.length <= 5, `${a}..${b}: ${x.ticks}`).toBe(true);
    }
    for (const span of SPANS) {
      const n = timeTicks(3 * DAY, (3 + span) * DAY).length;
      expect(n >= 3 && n <= 5, `${span} days: ${n}`).toBe(true);
    }
  });
});
