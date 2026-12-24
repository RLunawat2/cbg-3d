import { describe, expect, it } from 'vitest';
import { BALANCE, DESIGN_FLOWS } from '../../src/data/balance';
import { d } from '../../src/data/design';
import type { FlowKey } from '../../src/data/equipment';
import { DAY, makeSim, run } from './helpers';

const off = (a: number, b: number) => Math.abs(a - b) / b;

describe('a normal day', () => {
  // Days 30 to 40, taken as an average so that truck and tanker visits do not matter
  const sim = makeSim();
  const first = { ph: sim.readings.primaryPH, ch4: sim.readings.ch4Made };
  run(sim, 30);
  const sent = sim.state.trucksSent;
  sim.step(10 * DAY);

  it('every flow settles at the design balance within 2%', () => {
    for (const [key, design] of Object.entries(DESIGN_FLOWS)) {
      if (design.value === 0) expect(sim.flows[key as FlowKey].value, key).toBe(0);
      else expect(off(sim.flows[key as FlowKey].value, design.value), key).toBeLessThan(0.02);
    }
  });
  it('makes 5 t/day of CBG at 95% methane', () => {
    expect(off(sim.readings.cbgRate, d('cbgOutput'))).toBeLessThan(0.01);
    expect(sim.readings.productCH4).toBeCloseTo(95, 0);
    expect(off((sim.state.trucksSent - sent) * d('truckCapacity'), 10 * d('cbgOutput'))).toBeLessThan(0.03);
  });
  it('needs 11,000 to 12,000 Nm3/day of raw gas at 55% methane and 97% recovery', () => {
    const raw = sim.flows.upgradingGas.value * 24;
    expect(raw).toBeGreaterThan(11_000);
    expect(raw).toBeLessThan(12_000);
    expect(sim.readings.rawCH4).toBeCloseTo(55, 0);
    expect(sim.readings.recovery).toBeCloseTo(97, 0);
  });
  it('makes the design amount of methane', () => expect(off(sim.readings.ch4Made, BALANCE.ch4Generated)).toBeLessThan(0.01));
  it('keeps healthy digester readings', () => {
    expect(sim.readings.primaryPH).toBeCloseTo(d('digesterPH'), 1);
    expect(sim.readings.vfaRatio).toBeCloseTo(d('vfaAlkRatio'), 1);
    expect(sim.readings.primaryTemp).toBeCloseTo(d('digesterTemp'), 1);
  });
  it('starts settled and does not drift', () => {
    expect(Math.abs(sim.readings.primaryPH - first.ph)).toBeLessThan(0.01);
    expect(off(sim.readings.ch4Made, first.ch4)).toBeLessThan(0.002);
  });
  it('raises no alarm', () => expect(sim.state.alarmLog).toEqual([]));
});
