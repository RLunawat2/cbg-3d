/**
 * The simulation engine. Pure and deterministic: no page, no 3D, no clock, no random numbers.
 *
 *   const sim = createSim();
 *   sim.step(realSeconds * sim.controls.timeSpeed);   // every frame
 *   sim.readings.primaryPH; sim.flows.slurry.fraction; sim.itemReadings('boiler');
 *
 * The plant always advances to the same one-minute marks of simulated time, however long a frame is, so frame rate does not
 * change the result. A frame of dt simulated seconds costs about dt / 60 small steps.
 */
import { d } from '../data/design';
import { checkAlarms } from './alarms';
import { CONTROL_SPECS, NORMAL_CONTROLS } from './controls';
import { clearFault, followFaults, injectFault, respond } from './faults';
import { clamp, CH4, CO2, gasKg, H2O, H2S, N2, O2, RHO } from './gas';
import type { Gas } from './gas';
import { stepGas } from './gasTrain';
import { itemReadings } from './itemReadings';
import { P } from './params';
import { fillFractions, fillMachines, fillReadings, fillValves, fillVessels, FLOW_KEYS, flowNow, newFlows, newVessels } from './readings';
import type { Readings } from './readings';
import { stepSlurry } from './slurry';
import { emptyState, M, newLedger } from './state';
import type { SimState } from './state';
import type { ControlKey, Controls, FaultId, Flows, ItemReading, MachineReading, NumberControl, ResponseResult, VesselReading } from './types';
import { BALANCE, saturatedMoisture } from '../data/balance';
import { cyclePhase } from './vpsaCycle';

/** Longest single step, simulated seconds */
export const TICK = 60;
/** Displayed flows are averaged over about this many real seconds */
const SMOOTH_REAL_SECONDS = 1.5;

function advance(st: SimState, seconds: number): void {
  const h = seconds / 3600;
  stepSlurry(st, h);
  stepGas(st, h, seconds);
  st.time += seconds;
  checkAlarms(st);
  followFaults(st);
}

/** Find the settled normal day: run the wet side with long steps, fill the gas side to match, then let both run together. */
function settle(): SimState {
  const st = emptyState();
  // Inert solids, digestible solids, acids, bacteria, buffering: rough first guesses
  st.d1.x.set([4e5, 1.2e5, 1.1e4, 9e3, 1000], 1);
  st.d2.x.set([3e5, 3e4, 4e3, 7e3, 770], 1);
  st.mix.x.set([1.2e4, 9e3, 200, 100, 18], 1);
  st.liquid.x.set([2.5e4, 2e3, 500, 500, 95], 1);
  for (let i = 0; i < 24 * 400; i++) stepSlurry(st, 1, true);
  const raw = (g: Gas, nm3: number, wet: number) => {
    g[CH4] = nm3 * d('rawCH4'); g[CO2] = nm3 * d('rawCO2'); g[N2] = nm3 * d('rawN2'); g[O2] = nm3 * d('rawO2'); g[H2S] = nm3 * d('rawH2S');
    g[H2O] = (nm3 * wet) / RHO[H2O]!;
  };
  const wet = saturatedMoisture(d('digesterTemp'), d('gasHolderPressure'));
  const roofNm3 = (roof: number, area: number) => ((roof + 1.5 * area) * 273.15 * 1.017) / 310.15 / (1 + wet / RHO[H2O]!);
  raw(st.d1.head, roofNm3(P.roof1, P.area1), wet);
  raw(st.d2.head, roofNm3(P.roof2, P.area2), wet);
  raw(st.holder, 0.5 * P.holderNm3, wet);
  const fill = (g: Gas, nm3: number) => { g[CH4] = nm3 * d('cbgCH4'); g[CO2] = nm3 * d('cbgCO2'); g[N2] = nm3 * d('cbgN2'); g[O2] = nm3 * d('cbgO2'); };
  fill(st.buffer, (0.8 * d('vpsaPressure') + 1.013) * P.bufferPerBar);
  fill(st.cascade, (0.6 * P.cascadeKg) / BALANCE.productDensity);
  for (let i = 0; i < 60 * 36; i++) advance(st, TICK);
  st.healthy.set(st.d1.x);
  return st;
}

let settled: SimState | null = null;
function startState(): SimState {
  settled ??= settle();
  const st = structuredClone(settled);
  st.time = 0;
  st.trucksSent = 0;
  st.vpsaRunTime = 0;
  st.displayPhase = 0;
  st.carbonLoad = d('carbonStartLoad') * d('carbonCapacity');
  st.ledger = newLedger();
  st.alarmLog = [];
  return st;
}

const GAS_STORES = (st: SimState): Gas[] => [st.d1.trapped, st.d1.head, st.d2.trapped, st.d2.head, st.holder, st.buffer, st.cascade, st.truck];
/** Everything inside the fence, kg */
export const storedMass = (st: SimState): number =>
  st.mix.x[M]! + st.d1.x[M]! + st.d2.x[M]! + st.liquid.x[M]! + st.solids[M]! + st.carbonLoad + GAS_STORES(st).reduce((n, g) => n + gasKg(g), 0);
/** Methane gas inside the fence, Nm3 */
export const storedMethane = (st: SimState): number => GAS_STORES(st).reduce((n, g) => n + g[CH4]!, 0);
const total = (o: object): number => Object.values(o).reduce((a: number, b: number) => a + b, 0);

export interface BalanceCheck {
  /** kg since the start */ massIn: number; massOut: number; massStored: number;
  /** Nm3 since the start */ ch4In: number; ch4Out: number; ch4Stored: number;
  /** (in - out - change in store) as a share of what came in or left; zero = perfect */
  massResidual: number; ch4Residual: number;
}

export interface SimOptions { controls?: Partial<Controls> }
export interface Sim {
  /** Full internal state. Read it if you must, never write to it */
  readonly state: SimState;
  /** Current settings. Change them with setControl */
  readonly controls: Readonly<Controls>;
  /** Plain values by name; units in READING_UNITS */
  readonly readings: Readings;
  readonly flows: Flows;
  /** Four VPSA vessels at the displayed cycle position */
  readonly vessels: readonly VesselReading[];
  readonly machines: Readonly<Record<string, MachineReading>>;
  /** How far each valve is open, 0..1, by equipment id */
  readonly valves: Readonly<Record<string, number>>;
  step(dtSimSeconds: number): void;
  setControl<K extends ControlKey>(key: K, value: Controls[K]): void;
  /** Controls back to normal. The plant recovers at its own pace */
  resetControls(): void;
  injectFault(id: FaultId): void;
  clearFault(id: FaultId): void;
  respond(id: FaultId, actionId: string): ResponseResult;
  pressEsd(): void;
  /** Refused (false) while a detector still reads gas */
  resetEsd(): boolean;
  /** Everything back to a normal day, at once */
  reset(): void;
  itemReadings(id: string): ItemReading[];
  /** True VPSA cycle position, 0..1; see vpsaCycle.ts for the displayed one */
  cyclePhase(): number;
  balanceCheck(): BalanceCheck;
  snapshot(): SimState;
}

export function createSim(options: SimOptions = {}): Sim {
  let st = startState();
  Object.assign(st.controls, options.controls);
  let mass0 = storedMass(st);
  let ch40 = storedMethane(st);
  const flows = newFlows();
  const sums = new Float64Array(FLOW_KEYS.length);
  const vessels = newVessels();
  const machines: Record<string, MachineReading> = {};
  const valves: Record<string, number> = {};
  const readings = {} as Readings;
  const refresh = () => {
    fillVessels(st, vessels);
    fillFractions(st, flows, vessels);
    fillMachines(st, machines);
    fillValves(st, valves);
    fillReadings(st, flows, readings);
  };
  const showNow = () => {
    for (const k of FLOW_KEYS) flows[k].value = flowNow(st, k);
    refresh();
  };
  showNow();

  const sim: Sim = {
    get state() { return st; },
    get controls() { return st.controls; },
    readings, flows, vessels, machines, valves,
    step(dt) {
      if (!(dt > 0)) return;
      let left = dt;
      sums.fill(0);
      while (left > 1e-6) {
        const toMark = TICK - (st.time % TICK);
        const s = Math.min(left, toMark < 1e-6 ? TICK : toMark);
        advance(st, s);
        left -= s;
        for (let i = 0; i < FLOW_KEYS.length; i++) sums[i]! += flowNow(st, FLOW_KEYS[i]!) * s;
      }
      const blend = 1 - Math.exp(-dt / (SMOOTH_REAL_SECONDS * st.controls.timeSpeed));
      FLOW_KEYS.forEach((k, i) => (flows[k].value += (sums[i]! / dt - flows[k].value) * blend));
      refresh();
    },
    setControl(key, value) {
      if (typeof value === 'number') {
        if (!Number.isFinite(value)) return;
        const spec = CONTROL_SPECS[key as NumberControl];
        (st.controls[key] as number) = clamp(value, spec.min, spec.max);
      } else st.controls[key] = value;
    },
    resetControls() {
      const { timeSpeed } = st.controls;
      Object.assign(st.controls, NORMAL_CONTROLS, { timeSpeed });
    },
    injectFault: (id) => injectFault(st, id),
    clearFault: (id) => clearFault(st, id),
    respond: (id, action) => respond(st, id, action),
    pressEsd() {
      st.esd = true;
      st.esdCause ??= 'operator';
    },
    resetEsd() {
      if (Object.values(st.lel).some((v) => v >= d('gasAlarmLow'))) return false;
      st.esd = false;
      st.esdCause = null;
      return true;
    },
    reset() {
      const { timeSpeed } = st.controls;
      st = startState();
      st.controls.timeSpeed = timeSpeed;
      mass0 = storedMass(st);
      ch40 = storedMethane(st);
      showNow();
    },
    itemReadings: (id) => itemReadings({ state: st, readings, flows, vessels, machines, valves }, id),
    cyclePhase: () => cyclePhase(st.vpsaRunTime),
    balanceCheck() {
      const L = st.ledger;
      const massIn = total(L.massIn);
      const massOut = total(L.massOut);
      const massStored = storedMass(st) - mass0;
      const ch4Out = total(L.ch4Out);
      const ch4Stored = storedMethane(st) - ch40;
      return {
        massIn, massOut, massStored, ch4In: L.ch4In, ch4Out, ch4Stored,
        massResidual: (massIn - massOut - massStored) / Math.max(1, massIn, massOut),
        ch4Residual: (L.ch4In - ch4Out - ch4Stored) / Math.max(1, L.ch4In, ch4Out),
      };
    },
    snapshot: () => structuredClone(st),
  };
  return sim;
}

export { CONTROL_SPECS, NORMAL_CONTROLS, TIME_SPEEDS } from './controls';
export { FAULTS, FAULT_IDS } from './faults';
export { FLOW_SCALE, READING_UNITS } from './readings';
export type { ReadingKey, Readings } from './readings';
export type * from './types';
