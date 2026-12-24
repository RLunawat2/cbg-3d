import { describe, expect, it } from 'vitest';
import { CONTROL_SPECS } from '../../src/sim';
import type { Controls, NumberControl } from '../../src/sim';
import { makeSim, run } from './helpers';

const cases: Array<[string, Partial<Controls>]> = [['normal', {}]];
for (const key of Object.keys(CONTROL_SPECS) as NumberControl[]) {
  if (key === 'timeSpeed') continue;
  cases.push([`${key} at minimum`, { [key]: CONTROL_SPECS[key].min }], [`${key} at maximum`, { [key]: CONTROL_SPECS[key].max }]);
}
cases.push(['agitators off', { agitatorOn: false }], ['compressors off', { compressorOn: false }], ['no trucks', { truckAvailable: false }],
  ['untreated cotton stalk', { cottonFeed: 15, cottonPretreat: false }], ['no feed types chosen', { napierPart: 0, dungPart: 0, pressMudPart: 0 }]);

describe('nothing is created or lost', () => {
  it.each(cases)('%s', (_name, controls) => {
    const sim = run(makeSim(controls), 20);
    const b = sim.balanceCheck();
    // The brief asks for 0.5%; the engine moves everything from one place to another, so rounding is all that is left
    expect(Math.abs(b.massResidual)).toBeLessThan(1e-9);
    expect(Math.abs(b.ch4Residual)).toBeLessThan(1e-9);
    expect(b.massIn + b.massOut).toBeGreaterThan(0);
    for (const [k, v] of Object.entries(sim.readings)) expect(Number.isFinite(v), k).toBe(true);
    for (const tank of [sim.state.mix, sim.state.d1, sim.state.d2, sim.state.liquid]) expect(Math.min(...tank.x)).toBeGreaterThanOrEqual(0);
    for (const gas of [sim.state.holder, sim.state.buffer, sim.state.cascade, sim.state.d1.head]) expect(Math.min(...gas)).toBeGreaterThanOrEqual(0);
    // Stores never overflow
    expect(sim.readings.liquidTankLevel).toBeLessThan(100);
    expect(sim.readings.solidsStoreLevel).toBeLessThan(100);
    expect(sim.readings.holderLevel).toBeLessThan(105);
    expect(sim.readings.primaryLevel).toBeLessThan(11);
  });
});
