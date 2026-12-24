/**
 * When has each knock-on effect of a fault really happened? The wording is FAULT_TEXT[id].effects, in the same order.
 * Each test compares the live plant with the moment the fault began, so the checklist follows the model and not a script.
 */
import type { FaultId, Sim } from '../../sim';
import { d } from '../../data/design';

export interface Start { readonly temp: number; readonly methane: number; readonly acids: number; readonly level: number; readonly trapped: number; readonly gasCO2: number; readonly h2s: number; readonly gasUse: number }
const trapped = (sim: Sim): number => sim.state.d1.trapped.reduce((a: number, b: number) => a + b, 0);
export const startOf = (sim: Sim): Start => ({
  temp: sim.readings.primaryTemp, methane: sim.readings.ch4Made, acids: sim.readings.acids, level: sim.readings.primaryLevel, trapped: trapped(sim),
  gasCO2: sim.readings.primaryGasCO2, h2s: sim.readings.productH2S, gasUse: Math.max(1, sim.readings.upgradingFlow),
});
type Test = (sim: Sim, was: Start) => boolean;
const flareBusy: Test = (sim) => sim.readings.flareFlow > 20;

export const EFFECT_TESTS: Readonly<Record<FaultId, readonly Test[]>> = {
  'digester-cooling': [
    (s, was) => s.readings.primaryTemp < was.temp - 0.3,
    (s, was) => s.readings.ch4Made < 0.97 * was.methane,
    (s, was) => s.readings.acids > 1.15 * was.acids,
    (s, was) => s.readings.primaryPH < 6.9 && s.readings.ch4Made < 0.75 * was.methane,
  ],
  acidification: [
    (s, was) => s.readings.ch4Made > 1.02 * was.methane,
    (s, was) => s.readings.acids > 1.2 * was.acids,
    (s) => s.readings.vfaRatio > d('vfaAlkAlarm'),
    (s) => s.readings.primaryPH < 6.9,
    (s, was) => s.readings.activity < 60 && s.readings.primaryGasCO2 > was.gasCO2 + 2,
  ],
  foaming: [(s) => s.readings.foamHeight > 0.5, (s) => s.readings.foamHeight > 1.1, (s) => s.readings.primaryPressure > 20, (s) => s.readings.ventFlow > 0.5],
  'agitator-failure': [
    (s, was) => s.readings.ch4Made < 0.75 * was.methane,
    (s, was) => trapped(s) > 1.5 * was.trapped,
    (s) => s.readings.crust > 20,
    (s, was) => s.readings.acids > 1.1 * was.acids,
  ],
  'saturated-carbon': [(s) => s.readings.h2sCarbon > 6, (s, was) => s.readings.productH2S > 2 * was.h2s, (s) => s.state.offSpec, flareBusy],
  'blocked-pipe': [
    (s, was) => s.readings.primaryLevel > was.level + 0.1,
    (s) => s.state.feedTrip,
    (s) => s.state.mixFull,
    (s, was) => s.readings.ch4Made < 0.95 * was.methane,
  ],
  'stuck-vpsa-valve': [(s) => s.state.bedResidual[2]! > 0.5, (s) => s.readings.productCO2 > 4, (s) => s.state.offSpec, flareBusy],
  'compressor-trip': [
    (s) => s.readings.hpTemp > 145 || s.state.hpTripped,
    (s) => s.state.hpTripped,
    (s, was) => s.readings.upgradingFlow < 0.3 * was.gasUse,
    flareBusy,
  ],
  'gas-leak': [(s) => s.readings.highestLEL > 5, (s) => s.readings.highestLEL >= d('gasAlarmLow'), (s) => s.state.esd, (s) => s.state.esd && flareBusy(s, startOf(s))],
};
