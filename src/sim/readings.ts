/** Turns the state into the values other parts of the app look up by key. Nothing here changes the plant. */
import { BALANCE, DESIGN_FLOWS } from '../data/balance';
import { d } from '../data/design';
import { EQUIPMENT } from '../data/equipment';
import type { FlowKey } from '../data/equipment';
import { clamp, CH4, CO2, dryNm3, gasKg, share } from './gas';
import { hotWaterFlow } from './gasTrain';
import { P } from './params';
import { agitatorTarget, ts } from './slurry';
import { M } from './state';
import type { Rates, SimState } from './state';
import type { Flows, MachineReading, VesselReading } from './types';
import { VESSELS, vesselAt } from './vpsaCycle';

/** Every plain reading and its unit. */
export const READING_UNITS = {
  // Feed
  feedTotal: 't/day', slurryTS: '%', mixingLevel: '%', pumpDuty: '%', retentionActual: 'days', loadingRate: 'kg VS/m³/day',
  // Digestion
  primaryTemp: '°C', secondaryTemp: '°C', primaryPH: 'pH', secondaryPH: 'pH', acids: 'g/L', vfaRatio: 'ratio', primaryLevel: 'm', secondaryLevel: 'm',
  foamHeight: 'm', crust: '%', mixing: '%', activity: '%', ch4Made: 'Nm³/day', biogasMade: 'Nm³/h', primaryPressure: 'mbar(g)', boilerHeat: 'kW',
  holderLevel: '%', holderPressure: 'mbar(g)', rawCH4: '%', rawCO2: '%', primaryGasCO2: '%',
  // Cleaning
  h2sRaw: 'ppm', h2sScrubbed: 'ppm', h2sCarbon: 'ppm', carbonUsed: '%', cooledGasTemp: '°C',
  // Upgrading
  upgradingFlow: 'Nm³/h', recovery: '%', vpsaLoad: '%', offGasCH4: '%', bufferPressure: 'bar(g)',
  // Dispatch
  productCH4: '%', productCO2: '%', productH2S: 'mg/m³', cbgRate: 'kg/day', hpTemp: '°C', cascadePressure: 'bar(g)', cascadeLevel: '%', truckFill: '%', trucksSent: 'trucks',
  // Digestate
  digestateTS: '%', liquidTankLevel: '%', solidsStoreLevel: '%',
  // Safety and totals
  flareFlow: 'Nm³/h', ventFlow: 'Nm³/h', leakFlow: 'Nm³/h', highestLEL: '% LEL', power: 'kW',
} as const;
export type ReadingKey = keyof typeof READING_UNITS;
export type Readings = Record<ReadingKey, number>;

/**
 * Flow that counts as "1" for animation. Lines that are idle or nearly idle on a normal day use their full flow instead,
 * and each VPSA vessel uses the whole gas flow, because a vessel gets all of it while it is cleaning.
 */
export const FLOW_SCALE: Readonly<Record<FlowKey, number>> = {
  ...(Object.fromEntries(Object.entries(DESIGN_FLOWS).map(([k, f]) => [k, f.value])) as Record<FlowKey, number>),
  cotton: 10 / 24,
  flareGas: P.rawGas,
  offSpecGas: P.product,
  fireWater: 100,
  vpsaA: P.upgrading, vpsaB: P.upgrading, vpsaC: P.upgrading, vpsaD: P.upgrading,
};
export const FLOW_KEYS = Object.keys(DESIGN_FLOWS) as FlowKey[];
const VPSA_KEYS = ['vpsaA', 'vpsaB', 'vpsaC', 'vpsaD'] as const;

/** Instant value of a flow, in the unit of DESIGN_FLOWS. */
export function flowNow(st: SimState, key: FlowKey): number {
  const r = st.rates;
  switch (key) {
    case 'rawGasPrimary': return Math.max(0, r.gas1);
    case 'rawGasSecondary': return Math.max(0, r.gas2);
    case 'vpsaA': case 'vpsaB': case 'vpsaC': case 'vpsaD': {
      const i = VPSA_KEYS.indexOf(key);
      const out = st.causes.isolatedVessel;
      return i === out ? 0 : r.upgradingGas / (out >= 0 ? 3 : 4);
    }
    case 'hotWaterPrimary': return hotWaterFlow(r.heat1);
    case 'hotWaterSecondary': return hotWaterFlow(r.heat2);
    case 'chilledWater': return (r.cooling / P.cooling) * DESIGN_FLOWS.chilledWater.value;
    case 'fireWater': return 0;
    case 'power': return gasPower(st);
    case 'signal': return 1;
    default: return r[key as keyof Rates];
  }
}
/** Electricity for upgrading and compression, kW */
function gasPower(st: SimState): number {
  const r = st.rates;
  return d('vpsaSpecificPower') * r.upgradingGas * (0.5 + (0.5 * st.controls.vpsaPressure) / d('vpsaPressure')) + d('compressorSpecificPower') * r.compressedGas;
}

/** Machines that turn or run, by equipment id. Speed 1 = normal. */
export function fillMachines(st: SimState, out: Record<string, MachineReading>): void {
  const r = st.rates;
  const put = (id: string, speed: number) => {
    const m = (out[id] ??= { running: false, speed: 0 });
    m.speed = clamp(speed, 0, 1.5);
    m.running = m.speed > 0.01;
  };
  const feed = r.feed / DESIGN_FLOWS.feed.value;
  const gasOn = r.rawGas / DESIGN_FLOWS.rawGas.value;
  const up = r.upgradingGas / P.upgrading;
  const stir = agitatorTarget(st);
  const primary = st.causes.primaryAgitatorsFailed ? 0 : stir;
  put('shredder', feed);
  put('feed-conveyor', feed);
  put('cotton-pretreatment', r.cotton / FLOW_SCALE.cotton);
  put('stone-metal-trap', feed);
  put('mixing-agitator', st.esd ? 0 : stir > 0 ? 1 : 0);
  put('feed-pump', r.slurry / DESIGN_FLOWS.slurry.value);
  put('agitator-p1', primary); put('agitator-p2', primary); put('agitator-p3', primary);
  put('agitator-s1', stir); put('agitator-s2', stir);
  put('hot-water-pump', st.causes.hotWaterPumpFailed ? 0 : (r.heat1 + r.heat2) / BALANCE.heatDemand);
  put('boiler', (r.heat1 + r.heat2) / BALANCE.heatDemand);
  put('air-dosing-blower', r.dosingAir / P.dosingAir);
  put('biogas-blower', gasOn); put('scrubber-pump', gasOn > 0 ? 1 : 0); put('h2s-scrubber', gasOn);
  put('chiller', r.cooling / P.cooling);
  put('feed-compressor', up); put('vacuum-pump', r.vacuumGas / DESIGN_FLOWS.vacuumGas.value);
  put('instrument-air-compressor', r.instrumentAir / d('instrumentAir'));
  put('gas-dryer', (r.compressedGas + r.offSpecGas) / P.product);
  put('hp-compressor', r.compressedGas / P.product); put('hp-intercoolers', st.causes.coolerFailed ? 0 : r.compressedGas / P.product);
  put('digestate-pump', r.digestate / DESIGN_FLOWS.digestate.value); put('separator', r.digestate / DESIGN_FLOWS.digestate.value);
  put('recycle-pump', r.recycle / DESIGN_FLOWS.recycle.value);
  put('fire-pump', 0);
}

/** How far each valve is open, 0 to 1, by equipment id. */
export function fillValves(st: SimState, out: Record<string, number>): void {
  const r = st.rates;
  const c = st.causes;
  const flow = (v: number) => (v > 0 ? 1 : 0);
  out['v-feed-suction'] = 1;
  out['nrv-feed'] = flow(r.slurry);
  out['v-feed-digester'] = 1;
  out['v-transfer'] = c.transferBlocked ? 0 : 1;
  out['v-gas-primary'] = 1;
  out['v-gas-secondary'] = 1;
  out['tcv-primary'] = clamp(r.heat1 / 220, 0, 1);
  out['tcv-secondary'] = clamp(r.heat2 / 60, 0, 1);
  out['v-boiler-gas'] = flow(r.boilerGas);
  out['xv-gas-main'] = st.esd ? 0 : 1;
  out['nrv-blower'] = flow(r.rawGas);
  out['v-upgrading-inlet'] = st.esd ? 0 : 1;
  out['pcv-product'] = clamp((0.6 * r.productGas) / P.product, 0, 1);
  out['xv-product'] = st.offSpec || st.esd ? 0 : 1;
  out['v-offspec'] = flow(r.offSpecGas);
  out['nrv-cascade'] = flow(r.compressedGas);
  out['pcv-fill'] = flow(r.fillGas);
  out['breakaway-coupling'] = 1;
  out['xv-flare'] = clamp(r.flareGas / d('flareCapacity'), 0.02, 1);
  out['v-digestate'] = 1;
  out['v-recycle'] = clamp((0.5 * r.recycle) / DESIGN_FLOWS.recycle.value, 0, 1);
  out['vpsa-valve-skid'] = r.upgradingGas > 0 ? 1 : 0; // some valve on the skid is always open while it runs
  out['pvrv-primary'] = st.d1.pressure > d('pvrvPressure') ? 1 : 0;
  out['pvrv-secondary'] = st.d2.pressure > d('pvrvPressure') ? 1 : 0;
  out['pvrv-holder'] = st.holderPressure > d('pvrvPressure') ? 1 : 0;
  for (const id of ['psv-feed-compressor', 'psv-buffer', 'psv-hp', 'psv-cascade']) out[id] = 0;
}
export const VALVE_IDS = EQUIPMENT.filter((i) => i.type.startsWith('valve-') || i.type === 'pvrv').map((i) => i.id);

export function newVessels(): VesselReading[] {
  return VESSELS.map((v) => ({
    id: `vpsa-vessel-${v}`, step: 'adsorption', stepProgress: 0, pressure: 1, loading: 0, isolated: false, stopped: false,
    valves: { feed: false, product: false, blowdown: false, vacuum: false, repressurise: false },
  }));
}
/** Vessel states at the displayed cycle position. */
export function fillVessels(st: SimState, out: VesselReading[]): void {
  out.forEach((v, i) => vesselAt(st.displayPhase, i, {
    pressure: st.controls.vpsaPressure,
    load: st.vpsaLoad,
    residual: st.bedResidual[i]!,
    stuck: st.causes.stuckVessel === i,
    out: st.causes.isolatedVessel,
    running: st.rates.upgradingGas > 0,
  }, v));
}

export function newFlows(): Flows {
  return Object.fromEntries(FLOW_KEYS.map((k) => [k, { value: 0, unit: DESIGN_FLOWS[k].unit, fraction: 0 }])) as Flows;
}
/** Animation speed of each line. The pipes of the VPSA vessels and the let-down and vacuum lines follow the displayed cycle, so valves, vessels and flows always agree. */
export function fillFractions(st: SimState, flows: Flows, vessels: readonly VesselReading[]): void {
  for (const k of FLOW_KEYS) flows[k].fraction = clamp(flows[k].value / FLOW_SCALE[k], 0, 1.5);
  VPSA_KEYS.forEach((k, i) => {
    const v = vessels[i]!;
    flows[k].fraction = v.valves.feed ? clamp(st.rates.upgradingGas / P.upgrading, 0, 1.5) : 0;
  });
  if (!vessels.some((v) => v.valves.blowdown)) flows.letDownGas.fraction = 0;
  if (!vessels.some((v) => v.valves.vacuum)) flows.vacuumGas.fraction = 0;
}

export function fillReadings(st: SimState, flows: Flows, out: Readings): void {
  const r = st.rates;
  const { d1, d2 } = st;
  const slurryFlow = flows.slurry.value;
  const q = st.controls;
  out.feedTotal = (flows.feed.value + flows.cotton.value) * 24;
  out.slurryTS = st.slurryTS * 100;
  out.mixingLevel = (st.mix.x[M]! / P.mixSet) * d('mixingTankLiquidDepth') * 20; // tank is 5 m deep
  out.pumpDuty = (slurryFlow / d('slurryDensity') / d('feedPumpFlow')) * 100;
  out.retentionActual = slurryFlow > 0.5 ? Math.min(999, ((d1.x[M]! + d2.x[M]!) / 1000) / (slurryFlow * 24)) : 999;
  const parts = Math.max(1e-9, q.napierPart + q.dungPart + q.pressMudPart);
  const vs = (P.feeds.napier.vs * q.napierPart + P.feeds.dung.vs * q.dungPart + P.feeds.pressMud.vs * q.pressMudPart) / parts;
  out.loadingRate = ((flows.feed.value * vs + flows.cotton.value * P.feeds.cotton.vs) * 24_000) / (d1.x[M]! / P.rhoS);
  out.primaryTemp = d1.t;
  out.secondaryTemp = d2.t;
  out.primaryPH = d1.ph;
  out.secondaryPH = d2.ph;
  out.acids = d1.acids;
  out.vfaRatio = d1.ratio;
  out.primaryLevel = d1.x[M]! / P.rhoS / P.area1;
  out.secondaryLevel = d2.x[M]! / P.rhoS / P.area2;
  out.foamHeight = st.foam;
  out.crust = d1.crust * 100;
  out.mixing = d1.mixing * 100;
  out.activity = d1.activity * 100;
  out.ch4Made = r.ch4Made * 24;
  out.biogasMade = flows.rawGasPrimary.value + flows.rawGasSecondary.value;
  out.primaryPressure = d1.pressure;
  out.boilerHeat = r.heat1 + r.heat2;
  out.holderLevel = st.holderLevel * 100;
  out.holderPressure = st.holderPressure;
  out.rawCH4 = share(st.holder, CH4) * 100;
  out.rawCO2 = share(st.holder, CO2) * 100;
  out.primaryGasCO2 = share(d1.head, CO2) * 100;
  out.h2sRaw = st.h2sRaw;
  out.h2sScrubbed = st.h2sScrubbed;
  out.h2sCarbon = st.h2sCarbon;
  out.carbonUsed = (st.carbonLoad / (d('carbonCapacity') * st.causes.carbonHealth)) * 100;
  out.cooledGasTemp = st.gasTemp;
  out.upgradingFlow = flows.upgradingGas.value;
  out.recovery = st.recovery * 100;
  out.vpsaLoad = st.vpsaLoad * 100;
  const off = flows.offGas.value;
  out.offGasCH4 = off > 1 ? ((flows.upgradingGas.value * share(st.holder, CH4) * (1 - st.recovery)) / off) * 100 : 0;
  out.bufferPressure = Math.max(0, st.bufferPressure);
  out.productCH4 = st.productCH4 * 100;
  out.productCO2 = st.productCO2 * 100;
  out.productH2S = st.productH2S;
  const kgPerNm3 = dryNm3(st.cascade) > 0 ? gasKg(st.cascade) / dryNm3(st.cascade) : BALANCE.productDensity;
  out.cbgRate = flows.compressedGas.value * 24 * kgPerNm3;
  out.hpTemp = st.hpTemp;
  // The compressor stops within a minute of full, so the store can be a hair above it
  const cascade = Math.min(1, st.cascadeLevel);
  out.cascadePressure = cascade * d('fillPressure');
  out.cascadeLevel = cascade * 100;
  out.truckFill = (st.truckKg / d('truckCapacity')) * 100;
  out.trucksSent = st.trucksSent;
  out.digestateTS = ts(d2.x) * 100;
  out.liquidTankLevel = (st.liquid.x[M]! / P.liquidTankKg) * 100;
  out.solidsStoreLevel = (st.solids[M]! / (d('solidsStoreCapacity') * 1000)) * 100;
  out.flareFlow = flows.flareGas.value;
  out.ventFlow = r.vent;
  out.leakFlow = r.leak;
  out.highestLEL = Math.max(...Object.values(st.lel));
  // Agitators draw power with the cube of speed; other motors are estimated from their share of a normal day
  const stir = agitatorTarget(st) ** 3 * d('agitatorPower');
  out.power = gasPower(st) + stir * (st.causes.primaryAgitatorsFailed ? 2 : 5) + 30 * (r.feed / DESIGN_FLOWS.feed.value) + 25 * (r.rawGas / DESIGN_FLOWS.rawGas.value) + 15;
}
