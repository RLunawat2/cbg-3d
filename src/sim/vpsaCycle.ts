/**
 * The VPSA cycle as pure functions of the cycle position, so any view can ask "what is vessel B doing at position x?".
 *
 * One full cycle takes 12 simulated minutes in four equal steps. The vessels run a quarter cycle apart, so one is always cleaning gas.
 *
 * Two positions exist:
 *   cyclePhase   = running time / 12 min: the true cycle.
 *   displayPhase = what to draw. It moves at the true speed when that is calm, and never faster than one cycle per 8 real seconds.
 * The flows in the engine are cycle averages, so they stay right at any time speed.
 */
import { d } from '../data/design';
import { clamp } from './gas';
import type { VesselReading, VpsaStep } from './types';

export const VESSELS = ['a', 'b', 'c', 'd'] as const;
export const CYCLE_SECONDS = d('vpsaCycle') * 60;
export const MIN_DISPLAY_CYCLE = 8; // real seconds
export const STEPS: readonly VpsaStep[] = ['adsorption', 'depressurise', 'vacuum', 'repressurise'];
const ATM = 1.013;

export const cyclePhase = (runSeconds: number): number => (runSeconds / CYCLE_SECONDS) % 1;
/** Cycles to add to the displayed position for some simulated seconds at a time speed. */
export const displayAdvance = (simSeconds: number, timeSpeed: number): number =>
  simSeconds * Math.min(1 / CYCLE_SECONDS, 1 / (MIN_DISPLAY_CYCLE * Math.max(1e-6, timeSpeed)));

/** Carbon dioxide held by the beads at a partial pressure in bar(a), 0 to 1 */
export const held = (partialPressure: number): number => {
  const b = d('adsorptionStrength') * Math.max(0, partialPressure);
  return b / (1 + b);
};

export interface VesselConditions {
  /** Adsorption pressure, bar(g) */
  pressure: number;
  /** Carbon dioxide share of the feed gas */
  co2: number;
  /** Share of the capacity in use, 1 = all */
  load: number;
  /** Carbon dioxide left after vacuum, 0 to 1 */
  residual: number;
  /** The vacuum valve does not open */
  stuck: boolean;
  isolated: boolean;
}

/** Write the state of vessel `index` (0..3) at a cycle position into `out`. */
export function vesselAt(phase: number, index: number, c: VesselConditions, out: VesselReading): void {
  const x = (((phase - index / 4) % 1) + 1) % 1;
  const n = Math.min(3, Math.floor(x * 4));
  const t = x * 4 - n;
  const high = c.pressure + ATM;
  const low = c.stuck ? ATM : d('vpsaVacuum');
  const empty = held(low * 0.9);
  const full = empty + (held(high * c.co2) - empty) * clamp(c.load, 0, 1);
  const base = empty + (full - empty) * c.residual;
  const ease = 1 - Math.exp(-4 * t);
  const v = out.valves;
  out.isolated = c.isolated;
  out.step = STEPS[n]!;
  out.stepProgress = t;
  v.feed = !c.isolated && n === 0;
  v.product = !c.isolated && n === 0;
  v.blowdown = !c.isolated && n === 1;
  v.vacuum = !c.isolated && !c.stuck && n === 2;
  v.repressurise = !c.isolated && n === 3;
  if (c.isolated) {
    out.pressure = ATM;
    out.loading = full;
    return;
  }
  const slightlyLess = base + (full - base) * 0.85;
  if (n === 0) { out.pressure = high; out.loading = base + (full - base) * t; }
  else if (n === 1) { out.pressure = high + (ATM - high) * ease; out.loading = full + (slightlyLess - full) * t; }
  else if (n === 2) { out.pressure = ATM + (low - ATM) * ease; out.loading = slightlyLess + (base - slightlyLess) * ease; }
  else { out.pressure = low + (high - low) * t; out.loading = base; }
}
