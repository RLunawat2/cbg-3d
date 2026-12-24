/**
 * The VPSA cycle as pure functions of the cycle position, so any view can ask "what is vessel B doing at position x?".
 *
 * One full cycle takes 12 simulated minutes in four equal steps. The vessels run a quarter cycle apart, so one is always cleaning gas.
 * With one vessel shut off the other three run a third of a cycle apart, and each cleans for a third of the time.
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
/** Pressure of the outside air, bar. bar(g) = bar(a) - ATM */
export const ATM = 1.013;

export const cyclePhase = (runSeconds: number): number => (runSeconds / CYCLE_SECONDS) % 1;
/** Cycles to add to the displayed position for some simulated seconds at a time speed. */
export const displayAdvance = (simSeconds: number, timeSpeed: number): number =>
  simSeconds * Math.min(1 / CYCLE_SECONDS, 1 / (MIN_DISPLAY_CYCLE * Math.max(1e-6, timeSpeed)));

/** Carbon dioxide the beads would hold at a partial pressure in bar(a), 0 to 1. Only used to compare settings; a vessel's `loading` counts a full bed as 1 */
export const held = (partialPressure: number): number => {
  const b = d('adsorptionStrength') * Math.max(0, partialPressure);
  return b / (1 + b);
};

export interface VesselConditions {
  /** Adsorption pressure, bar(g) */
  pressure: number;
  /** Share of the capacity in use, 1 = all */
  load: number;
  /** Carbon dioxide left after vacuum, 0 to 1 */
  residual: number;
  /** The vacuum valve does not open */
  stuck: boolean;
  /** Vessel that is shut off, 0..3, or -1. The other three then share the round */
  out: number;
  /** Gas is going through the unit. When it stops, all valves shut and every vessel stays as it was */
  running: boolean;
}

/** Write the state of vessel `index` (0..3) at a cycle position into `out`. */
export function vesselAt(phase: number, index: number, c: VesselConditions, out: VesselReading): void {
  const inService = c.out < 0 ? 4 : 3;
  const turn = 1 / inService; // cleaning, so that one vessel always is; the three other steps share the rest equally
  const rest = (1 - turn) / 3;
  const slot = c.out >= 0 && index > c.out ? index - 1 : index;
  const x = (((phase - slot * turn) % 1) + 1) % 1;
  const n = x < turn ? 0 : Math.min(3, 1 + Math.floor((x - turn) / rest));
  const t = n === 0 ? x / turn : (x - turn) / rest - (n - 1);
  const high = c.pressure + ATM;
  const low = c.stuck ? ATM : d('vpsaVacuum');
  const full = Math.max(clamp(c.load, 0, 1), c.residual);
  const base = full * c.residual;
  const ease = 1 - Math.exp(-4 * t);
  const v = out.valves;
  out.isolated = index === c.out;
  out.stopped = !c.running && !out.isolated;
  out.step = STEPS[n]!;
  out.stepProgress = t;
  const moving = c.running && !out.isolated;
  v.feed = v.product = moving && n === 0;
  v.blowdown = moving && n === 1;
  v.vacuum = moving && !c.stuck && n === 2;
  v.repressurise = moving && n === 3;
  if (out.isolated) {
    out.pressure = ATM;
    out.loading = full;
    return;
  }
  const slightlyLess = base + (full - base) * (1 - d('letDownShare'));
  if (n === 0) { out.pressure = high; out.loading = base + (full - base) * t; }
  else if (n === 1) { out.pressure = high + (ATM - high) * ease; out.loading = full + (slightlyLess - full) * t; }
  else if (n === 2) { out.pressure = ATM + (low - ATM) * ease; out.loading = slightlyLess + (base - slightlyLess) * ease; }
  else { out.pressure = low + (high - low) * t; out.loading = base; }
}
