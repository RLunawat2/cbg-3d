import { describe, expect, it } from 'vitest';
import { DAY, makeSim } from './helpers';

describe('overfeeding', () => {
  const sim = makeSim({ feedRate: 350 });
  const start = { ...sim.readings };
  const days = [start];
  for (let i = 0; i < 40; i++) {
    sim.step(DAY);
    days.push({ ...sim.readings });
  }
  const firstDay = (test: (r: typeof start) => boolean) => days.findIndex(test);
  const ratioHigh = firstDay((r) => r.vfaRatio > 0.4);
  const phLow = firstDay((r) => r.primaryPH < 6.9);
  const gasLow = firstDay((r) => r.ch4Made < start.ch4Made);
  const dead = firstDay((r) => r.ch4Made < 0.5 * start.ch4Made);

  it('is gradual: acids, then ratio, then pH, then methane', () => {
    expect(days[1]!.primaryPH).toBeGreaterThan(7.25);
    expect(days[1]!.acids).toBeGreaterThan(start.acids);
    expect(ratioHigh).toBeGreaterThanOrEqual(2);
    expect(ratioHigh).toBeLessThanOrEqual(7);
    expect(phLow).toBeGreaterThan(ratioHigh + 3);
    expect(phLow).toBeLessThanOrEqual(21);
    expect(gasLow).toBeGreaterThanOrEqual(phLow);
    expect(dead).toBeGreaterThan(gasLow);
  });
  it('gives more gas at first, which hides the trouble', () => expect(Math.max(...days.map((r) => r.ch4Made))).toBeGreaterThan(1.15 * start.ch4Made));
  it('raises the share of carbon dioxide', () => expect(days[phLow]!.primaryGasCO2).toBeGreaterThan(start.primaryGasCO2 + 5));
  it('a small increase does not turn the tank sour', () => {
    const mild = makeSim({ feedRate: 205 });
    mild.step(60 * DAY);
    expect(mild.readings.primaryPH).toBeGreaterThan(7.2);
    expect(mild.readings.ch4Made).toBeGreaterThan(1.1 * start.ch4Made);
  });
  it('recovers slowly when the feed is cut in time', () => {
    const s = makeSim({ feedRate: 350 });
    s.step(9 * DAY);
    expect(s.readings.vfaRatio).toBeGreaterThan(0.6);
    s.setControl('feedRate', 70);
    s.step(DAY);
    expect(s.readings.vfaRatio).toBeGreaterThan(0.4);
    s.step(19 * DAY);
    expect(s.readings.vfaRatio).toBeLessThan(0.3);
    s.setControl('feedRate', 175);
    s.step(40 * DAY);
    expect(s.readings.ch4Made / start.ch4Made).toBeCloseTo(1, 1);
    expect(s.readings.primaryPH).toBeGreaterThan(7.2);
  });
  it('does not recover while overfeeding goes on', () => {
    sim.step(30 * DAY);
    expect(sim.readings.primaryPH).toBeLessThan(6.5);
  });
});
