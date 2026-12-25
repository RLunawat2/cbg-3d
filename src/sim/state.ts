/** Everything the plant remembers between steps. Plain data, so it can be copied with structuredClone. */
import { d } from '../data/design';
import { NORMAL_CONTROLS } from './controls';
import { newGas } from './gas';
import type { Gas } from './gas';
import { P } from './params';
import type { Alarm, Controls, FaultId, FaultRecord } from './types';

/**
 * Slurry contents, always in this order. All kg, except Z (kilomoles of buffering) and F (foam-forming stuff, relative).
 * M = everything, I = solids that cannot digest, S = digestible solids, A = acids (VFA), B = methane bacteria.
 */
export const M = 0;
export const I = 1;
export const S = 2;
export const A = 3;
export const B = 4;
export const Z = 5;
export const F = 6;
export const NS = 7;
export type Slurry = Float64Array;
export const newSlurry = (): Slurry => new Float64Array(NS);

export interface Tank {
  readonly x: Slurry;
  /** °C */
  t: number;
}
export interface Digester extends Tank {
  /** Mixing quality 0..1.2: follows the agitators with a delay */
  mixing: number;
  /** Floating crust, 0..1 */
  crust: number;
  /** Gas bubbles held in the slurry */
  readonly trapped: Gas;
  /** Gas under the roof */
  readonly head: Gas;
  /** mbar(g) */
  pressure: number;
  ph: number;
  /** Acids g/L, and acids to alkalinity ratio */
  acids: number;
  ratio: number;
  /** 0..1: how well methane bacteria can work compared with a perfect day */
  activity: number;
  /** Heat supplied, kW */
  heat: number;
}

/** Running totals since the start. Mass in kg, methane in Nm3. */
export interface Ledger {
  massIn: { feed: number; water: number; air: number; chemicals: number; seed: number };
  massOut: {
    rejects: number; solids: number; liquid: number; cbg: number; offGas: number; boiler: number; flare: number;
    vent: number; leak: number; sulphur: number; dryer: number; spentCarbon: number;
  };
  ch4In: number;
  ch4Out: { cbg: number; offGas: number; boiler: number; flare: number; vent: number; leak: number };
}

/** Physical causes behind the faults. The engine only reads these; the fault names never appear in the physics. */
export interface Causes {
  hotWaterPumpFailed: boolean;
  /** Real feed divided by the feed the operator asked for */
  weighingError: number;
  foamyFeed: boolean;
  primaryAgitatorsFailed: boolean;
  /** Share of its capacity the carbon still has (wet carbon holds less) */
  carbonHealth: number;
  carbonBypassed: boolean;
  transferBlocked: boolean;
  /** Vessel whose vacuum valve is stuck shut, 0..3, or -1 */
  stuckVessel: number;
  isolatedVessel: number;
  coolerFailed: boolean;
  leaking: boolean;
}

/** Flow rates of the latest step: t/h for slurry, Nm3/h dry for gas, kW, m3/h water. */
export interface Rates {
  feed: number; cotton: number; rejects: number; freshWater: number; slurry: number; transfer: number; digestate: number;
  separatedSolids: number; separatedLiquid: number; recycle: number; surplusLiquid: number;
  gas1: number; gas2: number; rawGas: number; boilerGas: number; flareGas: number; upgradingGas: number;
  productGas: number; offGas: number; letDownGas: number; vacuumGas: number; offSpecGas: number; compressedGas: number; fillGas: number;
  heat1: number; heat2: number; cooling: number; condensate: number; dosingAir: number; instrumentAir: number;
  vent: number; leak: number; ch4Made: number; solidsLoading: number;
}

export interface SimState {
  /** Simulated seconds since the start */
  time: number;
  /** Seconds the VPSA unit has been running; the true cycle position comes only from this */
  vpsaRunTime: number;
  /** Cycles shown on screen: same as the true cycle at low speed, never faster than one per 8 real seconds */
  displayPhase: number;
  controls: Controls;
  mix: Tank;
  d1: Digester;
  d2: Digester;
  liquid: Tank;
  solids: Slurry;
  /** Slurry make-up of a healthy primary digester, used when it is reseeded */
  healthy: Slurry;
  foam: number;
  mixFull: boolean;
  feedTrip: boolean;
  solidsLoading: boolean;
  liquidLoading: boolean;
  /** Buffer chemical still to be added, kg */
  bufferToAdd: number;
  slurryTS: number;

  holder: Gas;
  /** 0..1 of the holder's full volume */
  holderLevel: number;
  holderPressure: number;
  blowerOn: boolean;
  upgradingOn: boolean;
  carbonLoad: number;
  /** Hours left of a carbon change */
  carbonChange: number;
  h2sRaw: number;
  h2sScrubbed: number;
  h2sCarbon: number;
  gasTemp: number;
  /** Leftover carbon dioxide in each VPSA vessel after vacuum, 0 = refreshed, 1 = full */
  bedResidual: Float64Array;
  vpsaLoad: number;
  recovery: number;
  buffer: Gas;
  /** bar(g) */
  bufferPressure: number;
  offSpec: boolean;
  offSpecTimer: number;
  /** Shares in the product now */
  productCH4: number;
  productCO2: number;
  productO2: number;
  /** mg/Nm3 */
  productH2S: number;
  hpOn: boolean;
  hpTripped: boolean;
  hpUnloaded: boolean;
  hpTemp: number;
  /** Pressure after each stage, bar(g) */
  stagePressure: Float64Array;
  /** Gas temperature after each stage, °C */
  stageTemp: Float64Array;
  coolerHealth: number;
  cascade: Gas;
  cascadeLevel: number;
  truck: Gas;
  truckKg: number;
  truckHere: boolean;
  truckTimer: number;
  filling: boolean;
  trucksSent: number;

  leakSize: number;
  /** % LEL at each gas detector */
  lel: Record<string, number>;
  esd: boolean;
  esdCause: 'operator' | 'gas' | null;

  causes: Causes;
  faults: Partial<Record<FaultId, FaultRecord>>;
  activeAlarms: Record<string, Alarm>;
  alarmLog: Alarm[];
  rates: Rates;
  ledger: Ledger;
}

const digester = (area: number): Digester => ({
  x: Float64Array.of(area * P.depth * P.rhoS, 0, 0, 0, 0, 0, 0),
  t: d('digesterTemp'), mixing: 1, crust: 0, trapped: newGas(), head: newGas(), pressure: d('gasHolderPressure'),
  ph: d('digesterPH'), acids: 0, ratio: 0, activity: 1, heat: 0,
});

export const noCauses = (): Causes => ({
  hotWaterPumpFailed: false, weighingError: 1, foamyFeed: false, primaryAgitatorsFailed: false, carbonHealth: 1,
  carbonBypassed: false, transferBlocked: false, stuckVessel: -1, isolatedVessel: -1, coolerFailed: false, leaking: false,
});

export const newLedger = (): Ledger => ({
  massIn: { feed: 0, water: 0, air: 0, chemicals: 0, seed: 0 },
  massOut: { rejects: 0, solids: 0, liquid: 0, cbg: 0, offGas: 0, boiler: 0, flare: 0, vent: 0, leak: 0, sulphur: 0, dryer: 0, spentCarbon: 0 },
  ch4In: 0,
  ch4Out: { cbg: 0, offGas: 0, boiler: 0, flare: 0, vent: 0, leak: 0 },
});

const zeroRates = (): Rates => ({
  feed: 0, cotton: 0, rejects: 0, freshWater: 0, slurry: 0, transfer: 0, digestate: 0, separatedSolids: 0, separatedLiquid: 0,
  recycle: 0, surplusLiquid: 0, gas1: 0, gas2: 0, rawGas: 0, boilerGas: 0, flareGas: 0, upgradingGas: 0, productGas: 0, offGas: 0, letDownGas: 0, vacuumGas: 0,
  offSpecGas: 0, compressedGas: 0, fillGas: 0, heat1: 0, heat2: 0, cooling: 0, condensate: 0, dosingAir: 0, instrumentAir: 0,
  vent: 0, leak: 0, ch4Made: 0, solidsLoading: 0,
});

export function emptyState(): SimState {
  return {
    time: 0, vpsaRunTime: 0, displayPhase: 0, controls: { ...NORMAL_CONTROLS },
    mix: { x: Float64Array.of(P.mixSet, 0, 0, 0, 0, 0, 0), t: 29.5 },
    d1: digester(P.area1), d2: digester(P.area2),
    liquid: { x: Float64Array.of(0.65 * P.liquidTankKg, 0, 0, 0, 0, 0, 0), t: d('recycleTemp') },
    solids: Float64Array.of(0.6 * d('solidsStoreCapacity') * 1000, 0, 0, 0, 0, 0, 0),
    healthy: newSlurry(), foam: d('foamBaseHeight'), mixFull: false, feedTrip: false, solidsLoading: false, liquidLoading: false, bufferToAdd: 0, slurryTS: 0,
    holder: newGas(), holderLevel: 0.5, holderPressure: d('gasHolderPressure'), blowerOn: true, upgradingOn: true,
    carbonLoad: d('carbonStartLoad') * d('carbonCapacity'), carbonChange: 0, h2sRaw: 1000, h2sScrubbed: 50, h2sCarbon: 4, gasTemp: d('chilledGasTemp'),
    bedResidual: new Float64Array(4), vpsaLoad: d('vpsaSpareCapacity'), recovery: d('methaneRecovery'),
    buffer: newGas(), bufferPressure: 0.8 * d('vpsaPressure'), offSpec: false, offSpecTimer: 0,
    productCH4: d('cbgCH4'), productCO2: d('cbgCO2'), productO2: d('cbgO2'), productH2S: 0,
    hpOn: true, hpTripped: false, hpUnloaded: false, hpTemp: 130, stagePressure: new Float64Array(4), stageTemp: new Float64Array(4), coolerHealth: 1,
    cascade: newGas(), cascadeLevel: 0.6, truck: newGas(), truckKg: 0, truckHere: true, truckTimer: 0, filling: false, trucksSent: 0,
    leakSize: 0, lel: { 'gd-boiler': 0, 'gd-holder': 0, 'gd-cleaning': 0, 'gd-vpsa': 0, 'gd-dispatch': 0, 'gd-filling': 0 },
    esd: false, esdCause: null, causes: noCauses(), faults: {}, activeAlarms: {}, alarmLog: [], rates: zeroRates(), ledger: newLedger(),
  };
}
