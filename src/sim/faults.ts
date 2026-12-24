/**
 * Faults. Starting one only sets a physical cause (a failed pump, a stuck valve); everything after that comes out of the model.
 * The explanations for readers are in src/data/content/faults.ts, under the same fault and action ids.
 */
import { d } from '../data/design';
import { CONTROL_SPECS, NORMAL_CONTROLS } from './controls';
import { clamp } from './gas';
import { F, M } from './state';
import type { SimState } from './state';
import type { FaultId, NumberControl, ResponseResult } from './types';
import { P } from './params';

interface Action {
  readonly id: string;
  readonly result: Exclude<ResponseResult, 'refused'>;
  readonly run: (st: SimState) => void;
  /** Returns false when the plant is not in a safe state for this step */
  readonly allowed?: (st: SimState) => boolean;
}
export interface FaultSpec {
  readonly id: FaultId;
  /** Item to look at first */
  readonly itemId: string;
  /** Other items and lines that carry the cause, so the 3D view can mark them */
  readonly items: readonly string[];
  readonly connectionId?: string;
  /** Good viewing speed, simulated seconds per real second */
  readonly speed: number;
  readonly start: (st: SimState) => void;
  readonly causeGone: (st: SimState) => boolean;
  /** Plant back to normal once the cause has gone */
  readonly recovered: (st: SimState) => boolean;
  readonly actions: readonly Action[];
}

const set = (st: SimState, key: NumberControl, value: number) => {
  st.controls[key] = clamp(value, CONTROL_SPECS[key].min, CONTROL_SPECS[key].max);
};
const cutFeed: Action = { id: 'cut-feed', result: 'helps', run: (st) => set(st, 'feedRate', 0.4 * NORMAL_CONTROLS.feedRate) };
const feedMore: Action = { id: 'feed-more', result: 'wrong', run: (st) => set(st, 'feedRate', Math.max(st.controls.feedRate, 1.3 * NORMAL_CONTROLS.feedRate)) };
const fix = (id: string, run: Action['run'], allowed?: Action['allowed']): Action => ({ id, result: 'fix', run, ...(allowed ? { allowed } : {}) });
const helps = (id: string, run: Action['run'], allowed?: Action['allowed']): Action => ({ id, result: 'helps', run, ...(allowed ? { allowed } : {}) });
const wrong = (id: string, run: Action['run']): Action => ({ id, result: 'wrong', run });
const addBuffer = helps('add-buffer', (st) => { st.bufferToAdd = 8 * d('bufferDose'); });
const biologyFine = (st: SimState) => st.d1.ratio < d('vfaAlkAlarm') && st.d1.ph > 7;
const gasFlowing = (st: SimState) => st.holderLevel < 0.905 && !st.offSpec && st.rates.productGas > 0.5 * P.product;

export const FAULTS: Readonly<Record<FaultId, FaultSpec>> = {
  'digester-cooling': {
    id: 'digester-cooling', itemId: 'hot-water-pump', items: ['boiler', 'primary-heating-coils', 'tt-primary'], connectionId: 'hot-supply-primary', speed: 86_400,
    start: (st) => { st.causes.hotWaterPumpFailed = true; },
    causeGone: (st) => !st.causes.hotWaterPumpFailed,
    // The boiler tops out near 41 °C, so a higher setting must not keep the fault open
    recovered: (st) => st.d1.t > Math.min(st.controls.digesterTemp, 40) - 0.5 && biologyFine(st),
    actions: [
      fix('start-standby-pump', (st) => { st.causes.hotWaterPumpFailed = false; }),
      cutFeed,
      addBuffer,
      wrong('raise-setpoint', (st) => set(st, 'digesterTemp', 42)),
      feedMore,
    ],
  },
  acidification: {
    id: 'acidification', itemId: 'primary-digester', items: ['weighbridge', 'feed-bunker', 'ph-primary'], connectionId: 'feed-line', speed: 43_200,
    start: (st) => { st.causes.weighingError = d('overfeedError'); },
    causeGone: (st) => st.causes.weighingError === 1,
    recovered: biologyFine,
    actions: [
      fix('correct-the-scale', (st) => { st.causes.weighingError = 1; }),
      cutFeed,
      addBuffer,
      // Tankers take away half of the sour slurry and bring the same weight of healthy slurry
      helps('reseed', (st) => {
        const x = st.d1.x;
        const kg = 0.5 * x[M]!;
        for (let i = 0; i < x.length; i++) x[i] = 0.5 * x[i]! + (kg * st.healthy[i]!) / st.healthy[M]!;
        st.ledger.massOut.liquid += kg;
        st.ledger.massIn.seed += kg;
      }),
      feedMore,
    ],
  },
  foaming: {
    id: 'foaming', itemId: 'primary-digester', items: ['lt-primary', 'pvrv-primary', 'v-gas-primary'], connectionId: 'gas-primary', speed: 3600,
    start: (st) => {
      st.causes.foamyFeed = true;
      // The bad batch is already in the tanks when the first bubbles show
      st.d1.x[F] = Math.max(st.d1.x[F]!, 0.012 * (st.d1.x[M]! / 1000));
    },
    causeGone: (st) => !st.causes.foamyFeed,
    recovered: (st) => st.foam < 0.4 && st.rates.vent < 0.5,
    actions: [
      fix('add-antifoam', (st) => {
        st.causes.foamyFeed = false;
        for (const t of [st.mix, st.d1]) t.x[F]! *= 0.05;
        st.d1.x[M]! += d('antifoamDose');
        st.d1.x[1]! += d('antifoamDose');
        st.ledger.massIn.chemicals += d('antifoamDose');
      }),
      cutFeed,
      helps('slow-mixing', (st) => set(st, 'agitatorSpeed', 50)),
      wrong('stir-faster', (st) => { set(st, 'agitatorSpeed', 120); st.controls.agitatorOn = true; }),
    ],
  },
  'agitator-failure': {
    id: 'agitator-failure', itemId: 'agitator-p1', items: ['agitator-p1', 'agitator-p2', 'agitator-p3', 'electrical-panel'], connectionId: 'power-digester', speed: 43_200,
    start: (st) => { st.causes.primaryAgitatorsFailed = true; },
    causeGone: (st) => !st.causes.primaryAgitatorsFailed,
    recovered: (st) => st.d1.mixing > 0.65 && st.d1.crust < 0.1 && st.foam < 0.5,
    actions: [
      fix('repair-start-slowly', (st) => { st.causes.primaryAgitatorsFailed = false; st.controls.agitatorOn = true; set(st, 'agitatorSpeed', 70); }),
      cutFeed,
      // The motor runs again, but all the held-back gas comes out at once
      fix('repair-full-speed', (st) => { st.causes.primaryAgitatorsFailed = false; st.controls.agitatorOn = true; set(st, 'agitatorSpeed', 120); st.d1.mixing = 1; }),
      feedMore,
    ],
  },
  'saturated-carbon': {
    id: 'saturated-carbon', itemId: 'carbon-filter', items: ['carbon-filter', 'at-h2s', 'gas-analyser'], connectionId: 'cooler-to-carbon', speed: 43_200,
    start: (st) => { st.causes.carbonHealth = Math.min(1, st.carbonLoad / 0.9 / d('carbonCapacity')); },
    causeGone: (st) => st.causes.carbonHealth === 1 || st.carbonChange > 0,
    recovered: (st) => st.h2sCarbon < d('carbonH2SAlarm') && st.carbonChange === 0 && gasFlowing(st),
    actions: [
      fix('change-carbon', (st) => { if (st.carbonChange === 0) st.carbonChange = 3; }),
      helps('more-dosing-air', (st) => set(st, 'airDosing', 170)),
      wrong('bypass-carbon', (st) => { st.causes.carbonBypassed = true; }),
      wrong('run-harder', (st) => set(st, 'compressorLoad', 115)),
    ],
  },
  'blocked-pipe': {
    id: 'blocked-pipe', itemId: 'primary-digester', items: ['v-transfer', 'secondary-digester', 'lt-primary'], connectionId: 'digester-transfer', speed: 21_600,
    start: (st) => { st.causes.transferBlocked = true; },
    causeGone: (st) => !st.causes.transferBlocked,
    recovered: (st) => !st.feedTrip && !st.mixFull && st.rates.transfer > 0 && st.rates.transfer < 20,
    actions: [
      fix('flush-pipe', (st) => { st.causes.transferBlocked = false; }),
      helps('stop-feed', (st) => set(st, 'feedRate', 0)),
      feedMore,
      wrong('raise-gas-load', (st) => set(st, 'compressorLoad', 115)),
    ],
  },
  'stuck-vpsa-valve': {
    id: 'stuck-vpsa-valve', itemId: 'vpsa-valve-skid', items: ['vpsa-valve-skid', 'vpsa-vessel-c', 'gas-analyser'], connectionId: 'vpsa-vacuum', speed: 600,
    start: (st) => { st.causes.stuckVessel = 2; },
    causeGone: (st) => st.causes.stuckVessel < 0,
    recovered: gasFlowing,
    actions: [
      fix('repair-valve', (st) => { st.causes.stuckVessel = -1; st.causes.isolatedVessel = -1; if (st.controls.compressorLoad === 75) set(st, 'compressorLoad', 100); }),
      helps('isolate-vessel', (st) => { st.causes.isolatedVessel = 2; set(st, 'compressorLoad', 75); }, (st) => st.causes.stuckVessel >= 0),
      wrong('raise-gas-load', (st) => set(st, 'compressorLoad', 115)),
      wrong('lower-pressure', (st) => set(st, 'vpsaPressure', 3)),
    ],
  },
  'compressor-trip': {
    id: 'compressor-trip', itemId: 'hp-compressor', items: ['hp-compressor', 'hp-intercoolers'], connectionId: 'compressor-to-cascade', speed: 300,
    start: (st) => { st.causes.coolerFailed = true; },
    causeGone: (st) => !st.causes.coolerFailed && !st.hpTripped,
    recovered: (st) => st.hpTemp < d('hpTempAlarm') && gasFlowing(st),
    actions: [
      fix('fix-cooler-restart', (st) => { st.causes.coolerFailed = false; st.coolerHealth = 1; st.hpTripped = false; st.stageTemp.fill(40); }),
      cutFeed,
      wrong('restart-now', (st) => { st.hpTripped = false; st.stageTemp.fill(60); }),
      feedMore,
    ],
  },
  'gas-leak': {
    id: 'gas-leak', itemId: 'biogas-blower', items: ['gd-cleaning', 'biogas-blower', 'xv-gas-main'], connectionId: 'blower-to-scrubber', speed: 120,
    start: (st) => { st.causes.leaking = true; st.leakSize = 0; },
    causeGone: (st) => !st.causes.leaking && !st.esd,
    recovered: (st) => st.lel['gd-cleaning']! < 5 && gasFlowing(st),
    actions: [
      helps('press-stop', (st) => { st.esd = true; st.esdCause ??= 'operator'; }),
      // Two steps in real life: repair only when gas is cut off and the air is clear, then reset
      fix('repair-then-reset', (st) => { st.causes.leaking = false; st.leakSize = 0; st.esd = false; st.esdCause = null; }, (st) => st.esd && st.lel['gd-cleaning']! < d('gasAlarmLow') / 2),
      wrong('reset-and-go-on', (st) => { if (st.lel['gd-cleaning']! < d('gasAlarmLow')) { st.esd = false; st.esdCause = null; } }),
      wrong('go-and-look', () => undefined),
    ],
  },
};
export const FAULT_IDS = Object.keys(FAULTS) as FaultId[];

export function injectFault(st: SimState, id: FaultId): void {
  const old = st.faults[id];
  if (old && old.stage === 'running') return;
  FAULTS[id].start(st);
  st.faults[id] = { id, startedAt: st.time, stage: 'running', fixedAt: null, actions: [] };
}
/** Take the cause away at once, whatever it is. The plant still has to recover by itself. */
export function clearFault(st: SimState, id: FaultId): void {
  for (const a of FAULTS[id].actions) if (a.result === 'fix') { a.run(st); break; }
}
export function respond(st: SimState, id: FaultId, actionId: string): ResponseResult {
  const action = FAULTS[id].actions.find((a) => a.id === actionId);
  const record = st.faults[id];
  if (!action || !record) return 'refused';
  if (action.allowed && !action.allowed(st)) return 'refused';
  action.run(st);
  if (!record.actions.includes(actionId)) record.actions.push(actionId);
  return action.result;
}
export function followFaults(st: SimState): void {
  for (const key in st.faults) {
    const f = st.faults[key as FaultId]!;
    const spec = FAULTS[f.id];
    if (f.stage === 'running' && spec.causeGone(st)) {
      f.stage = 'recovering';
      f.fixedAt = st.time;
    } else if (f.stage === 'recovering') {
      if (!spec.causeGone(st)) f.stage = 'running';
      else if (st.time - f.fixedAt! > 600 && spec.recovered(st)) f.stage = 'over';
    }
  }
}
