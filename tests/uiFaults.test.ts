import { describe, expect, it } from 'vitest';
import { FAULT_TEXT } from '../src/data/content/faults';
import { createSim, FAULT_IDS, FAULTS } from '../src/sim';
import type { FaultId } from '../src/sim';
import { EFFECT_TESTS, startOf } from '../src/ui/logic/faultEffects';

/** Days to wait for the last effect */
const LIMIT: Record<FaultId, number> = {
  'digester-cooling': 40, acidification: 20, foaming: 2, 'agitator-failure': 8, 'saturated-carbon': 12, 'blocked-pipe': 7, 'stuck-vpsa-valve': 0.5, 'compressor-trip': 0.4, 'gas-leak': 0.5,
};
describe('knock-on effects checklist', () => {
  it.each(FAULT_IDS)('%s: every effect shown really happens, and none is there at the start', (id) => {
    const tests = EFFECT_TESTS[id];
    expect(tests).toHaveLength(FAULT_TEXT[id].effects.length);
    const sim = createSim();
    const was = startOf(sim);
    expect(tests.map((t) => t(sim, was))).toEqual(tests.map(() => false));
    sim.injectFault(id);
    const at = tests.map(() => -1);
    const step = Math.min(3600, FAULTS[id].speed * 0.05);
    for (let t = 0; t < LIMIT[id] * 86_400 && at.includes(-1); t += step) {
      sim.step(step);
      tests.forEach((test, i) => { if (at[i] === -1 && test(sim, was)) at[i] = t; });
    }
    expect(at.map((t) => t >= 0), `seen at ${at.map((t) => (t / 3600).toFixed(1)).join(', ')} h`).toEqual(at.map(() => true));
  });
});
