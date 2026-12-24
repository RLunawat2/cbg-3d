import { createSim } from '../../src/sim';
import type { Controls, Sim } from '../../src/sim';

export const DAY = 86_400;
export const HOUR = 3600;
export function makeSim(controls: Partial<Controls> = {}): Sim {
  return createSim({ controls: { timeSpeed: DAY, ...controls } });
}
/** Run for some days in one-hour frames. */
export function run(sim: Sim, days: number): Sim {
  for (let i = 0; i < Math.round(days * 24); i++) sim.step(HOUR);
  return sim;
}
/** Largest and smallest value a function takes while running, checked every `every` seconds. */
export function watch(sim: Sim, days: number, value: () => number, every = HOUR): { min: number; max: number } {
  let [min, max] = [Infinity, -Infinity];
  for (let i = 0; i < (days * DAY) / every; i++) {
    sim.step(every);
    min = Math.min(min, value());
    max = Math.max(max, value());
  }
  return { min, max };
}
