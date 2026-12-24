import { describe, expect, it } from 'vitest';
import { FAULT_IDS, FAULTS } from '../../src/sim';
import { makeSim, run } from './helpers';

const check = (sim: ReturnType<typeof makeSim>) => {
  const b = sim.balanceCheck();
  expect(Math.abs(b.massResidual)).toBeLessThan(1e-9);
  expect(Math.abs(b.ch4Residual)).toBeLessThan(1e-9);
};

describe('mass and methane balance through every fault', () => {
  it.each(FAULT_IDS)('%s left alone for 40 days', (id) => {
    const sim = makeSim();
    sim.injectFault(id);
    check(run(sim, 40));
  });
  it.each(FAULT_IDS)('%s with every action tried', (id) => {
    const sim = makeSim();
    sim.injectFault(id);
    run(sim, 5);
    for (const a of [...FAULTS[id].actions].reverse()) {
      sim.respond(id, a.id);
      run(sim, 2);
    }
    check(run(sim, 10));
  });
  it('all nine at once', () => {
    const sim = makeSim();
    for (const id of FAULT_IDS) sim.injectFault(id);
    run(sim, 20);
    for (const id of FAULT_IDS) sim.clearFault(id);
    check(run(sim, 20));
  });
});
