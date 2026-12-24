/**
 * The gas side: digester roofs, gas holder, flare, cleaning, VPSA, compression, storage and filling.
 * Gas moves as packets of six species (gas.ts), so methane and mass are kept by construction.
 */
import { saturatedMoisture } from '../data/balance';
import { VALUES } from '../data/design';
import { AIR_KG, addAir, clamp, CH4, CO2, dryNm3, gasKg, H2O, H2S, moveDry, moveFraction, N2, newGas, O2, RHO, share, wetNm3 } from './gas';
import type { Gas } from './gas';
import { P } from './params';
import { M } from './state';
import type { Digester, SimState } from './state';
import { releaseBubbles } from './slurry';
import { displayAdvance, held } from './vpsaCycle';

const V = VALUES;

const ATM = 1013.25; // mbar
const pHold = V.gasHolderPressure;
const pOpen = V.pvrvPressure;
const pVac = V.pvrvVacuum;
const RELIEF = 150; // Nm3/h per mbar above the opening pressure
const cp = V.waterHeatCapacity;
const LHV = V.heatingValueCH4 / 3.6; // kWh/Nm3
const BUFFER_SHARE = 0.8; // buffer tank runs at this share of the VPSA pressure
const capacitySpan = (pressure: number, co2: number) => held((pressure + 1.013) * co2) - held(V.vpsaVacuum * 0.9);
const spanNormal = capacitySpan(V.vpsaPressure, V.rawCO2);

// Scratch packets, reused every step
const pkt = newGas();
const side = newGas();
const product = newGas();

/** Send a packet out of the plant, book it, and empty it. */
function release(st: SimState, g: Gas, way: 'flare' | 'vent' | 'leak' | 'boiler' | 'offGas' | 'cbg'): void {
  st.ledger.massOut[way] += gasKg(g);
  st.ledger.ch4Out[way] += g[CH4]!;
  g.fill(0);
}
function admitAir(st: SimState, to: Gas, nm3: number): void {
  addAir(to, nm3);
  st.ledger.massIn.air += nm3 * AIR_KG;
}
/** Drop water out of a packet until it is saturated at a temperature; returns kg of water. */
function condense(g: Gas, tempC: number, gauge: number): number {
  const limit = (dryNm3(g) * saturatedMoisture(tempC, gauge)) / RHO[H2O]!;
  const drop = Math.max(0, g[H2O]! - limit);
  g[H2O]! -= drop;
  return drop * RHO[H2O]!;
}
function keepH2S(g: Gas, ppm: number): number {
  const keep = Math.min(g[H2S]!, (dryNm3(g) * ppm) / 1e6);
  const removed = (g[H2S]! - keep) * RHO[H2S]!;
  g[H2S] = keep;
  return removed;
}

/**
 * Gas space under a digester roof. Pressure settles between gas made and what the pipe to the holder can pass.
 * Solved in one go for the end of the step, which stays stable at any step size.
 */
function roof(st: SimState, g: Digester, volume: number, pipe: number, h: number): number {
  releaseBubbles(g, h);
  const perNm3 = (ATM * (273.15 + g.t)) / 273.15 / volume; // mbar per Nm3
  const p0 = perNm3 * wetNm3(g.head) - ATM;
  const k = h * perNm3;
  let p = (p0 + k * pipe * st.holderPressure) / (1 + k * pipe);
  let vent = 0;
  if (p > pOpen) {
    p = Math.max(pOpen, (p0 + k * (pipe * st.holderPressure + RELIEF * pOpen)) / (1 + k * (pipe + RELIEF)));
    vent = RELIEF * (p - pOpen) * h;
  }
  const flow = pipe * (p - st.holderPressure) * h;
  let dry = 0;
  if (vent > 0) {
    moveFraction(g.head, side, vent / wetNm3(g.head));
    st.rates.vent += dryNm3(side) / h;
    release(st, side, 'vent');
  }
  if (flow > 0) {
    dry = -dryNm3(st.holder);
    moveFraction(g.head, st.holder, flow / wetNm3(g.head));
    dry += dryNm3(st.holder);
  } else if (flow < 0 && wetNm3(st.holder) > 0) {
    dry = dryNm3(st.holder);
    moveFraction(st.holder, g.head, -flow / wetNm3(st.holder));
    dry = dryNm3(st.holder) - dry;
  }
  if (p < pVac) {
    admitAir(st, g.head, (pVac - p) / perNm3);
    p = pVac;
  }
  g.pressure = p;
  return dry / h;
}

/** Holder pressure is nearly constant while it can still grow or shrink, then rises or falls quickly. */
const holderPressure = (level: number) => (level > 1 ? pHold + (level - 1) * 500 : level < 0.03 ? pHold - (0.03 - level) * 700 : pHold);

export function stepGas(st: SimState, h: number, simSeconds: number): void {
  const { controls: q, causes, rates: r, ledger: L } = st;
  r.vent = 0;

  // --- Digester roofs. Foam near the gas outlet chokes the pipe
  const freeboard = P.wall - st.d1.x[M]! / P.rhoS / P.area1;
  const open = clamp(1.25 - st.foam / Math.max(0.3, freeboard), 0.04, 1);
  r.gas1 = roof(st, st.d1, P.roof1 + freeboard * P.area1, 200 * open, h);
  r.gas2 = roof(st, st.d2, P.roof2 + (P.wall - st.d2.x[M]! / P.rhoS / P.area2) * P.area2, 100, h);

  // --- Gas holder, flare and relief valve
  const holder = st.holder;
  st.holderLevel = dryNm3(holder) / P.holderNm3;
  const surplus = clamp((st.holderLevel - V.flareStartLevel) / 0.05, 0, 1) * V.flareCapacity;
  // An empty holder must not feed the pilot, or the relief valves would suck in air
  const pilot = st.holderLevel > V.blowerStopLevel ? V.flarePilot : 0;
  const flare = Math.min(V.flareCapacity, pilot + surplus) * h;
  moveDry(holder, side, flare);
  r.flareGas = dryNm3(side) / h;
  release(st, side, 'flare');
  st.holderPressure = holderPressure(st.holderLevel);
  if (st.holderPressure > pOpen) {
    moveDry(holder, side, RELIEF * (st.holderPressure - pOpen) * h);
    r.vent += dryNm3(side) / h;
    release(st, side, 'vent');
  } else if (st.holderPressure < pVac) admitAir(st, holder, 0.01 * P.holderNm3);

  // --- What may run
  if (st.holderLevel < V.blowerStopLevel) st.blowerOn = false;
  else if (st.holderLevel > 0.1) st.blowerOn = true;
  if (st.holderLevel < V.compressorStopLevel) st.upgradingOn = false;
  else if (st.holderLevel > V.compressorStartLevel) st.upgradingOn = true;
  if (st.carbonChange > 0) {
    st.carbonChange -= h;
    if (st.carbonChange <= 0) {
      st.carbonChange = 0;
      L.massOut.spentCarbon += st.carbonLoad;
      st.carbonLoad = 0;
      causes.carbonHealth = 1;
      causes.carbonBypassed = false;
    }
  }
  const blowing = st.blowerOn && !st.esd;
  const upgrading = blowing && st.upgradingOn && q.compressorOn && st.carbonChange === 0;

  // --- How much gas: the boiler takes what it needs; upgrading follows the holder level, unless the buffer tank is full
  const rawCH4 = Math.max(0.05, share(holder, CH4));
  const boilerGas = blowing ? (r.heat1 + r.heat2) / V.boilerEfficiency / LHV / rawCH4 : 0;
  const pBufferMax = q.vpsaPressure * 0.97;
  const room = Math.max(0, pBufferMax - st.bufferPressure) * P.bufferPerBar;
  const productShare = Math.max(0.2, r.upgradingGas > 1 ? r.productGas / r.upgradingGas : 0.56);
  const demand = P.upgrading * (q.compressorLoad / 100) * clamp(1 + (st.holderLevel < 0.5 ? 2 : 1.2) * (st.holderLevel - 0.5), 0.15, V.upgradingMaxLoad);
  const wanted = upgrading ? Math.min(demand, V.upgradingMaxLoad * P.upgrading, (room / h + r.compressedGas + r.offSpecGas) / productShare) : 0;

  moveDry(holder, pkt, (boilerGas + wanted) * h);
  r.rawGas = dryNm3(pkt) / h;

  // --- Leak after the blower, only while the pipe is under pressure
  st.leakSize = causes.leaking ? Math.min(1, st.leakSize + h) : 0;
  const leak = blowing && causes.leaking ? V.leakFlow * (0.1 + 0.9 * st.leakSize) : 0;
  moveDry(pkt, side, leak * h);
  r.leak = dryNm3(side) / h;
  const leakCH4 = side[CH4]! / h;
  release(st, side, 'leak');

  // --- Cleaning
  let water = condense(pkt, V.trapTemp, pHold);
  st.h2sRaw = dryNm3(holder) > 0 ? share(holder, H2S) * 1e6 : 0;
  const strength = 3 * Math.min(1.3, Math.sqrt((P.upgrading * 1.066) / Math.max(1, r.rawGas))) * Math.min(1.1, (1000 / Math.max(1, st.h2sRaw)) ** 0.15);
  const scrubbed = st.h2sRaw * Math.exp(-strength);
  if (r.rawGas > 0) st.h2sScrubbed = scrubbed;
  L.massOut.sulphur += keepH2S(pkt, scrubbed);
  moveDry(pkt, side, boilerGas * h);
  r.boilerGas = dryNm3(side) / h;
  release(st, side, 'boiler');

  const flow = dryNm3(pkt) / h;
  r.upgradingGas = flow;
  if (flow > 0) {
    const drop = condense(pkt, V.chilledGasTemp, V.blowerPressure);
    const duty = ((drop / h) * 2450 + flow * 1.35 * (V.trapTemp - V.chilledGasTemp)) / 3600;
    r.cooling = Math.min(duty, V.chillerMargin * P.cooling);
    st.gasTemp = V.chilledGasTemp + 15 * Math.max(0, duty / (V.chillerMargin * P.cooling) - 1);
    water += drop;
    // Carbon: catches nearly everything until it is full, then lets it through
    const fullness = st.carbonLoad / (V.carbonCapacity * causes.carbonHealth);
    const through = causes.carbonBypassed ? 1 : 0.08 + 0.92 / (1 + Math.exp((1 - fullness) / 0.04));
    st.h2sCarbon = share(pkt, H2S) * 1e6 * through;
    st.carbonLoad += keepH2S(pkt, st.h2sCarbon);
  } else {
    r.cooling = 0;
    // Nothing flows: give the small remainder back so that nothing is lost
    moveFraction(pkt, holder, 1);
  }
  // Drained water joins the liquid tank
  st.liquid.x[M]! += water;
  r.condensate = water / h / 1000;

  // --- VPSA, averaged over the cycle
  const isolated = causes.isolatedVessel;
  const inService = isolated >= 0 ? 3 : 4;
  const co2In = share(pkt, CO2);
  let slip = 0;
  if (flow > 0) {
    st.vpsaRunTime += simSeconds;
    st.displayPhase = (st.displayPhase + displayAdvance(simSeconds, q.timeSpeed)) % 1;
    st.vpsaLoad = V.vpsaSpareCapacity * ((flow * co2In) / (P.upgrading * V.rawCO2)) * (4 / inService) * (spanNormal / Math.max(0.02, capacitySpan(q.vpsaPressure, co2In)));
    const over = Math.max(0, st.vpsaLoad - 0.97);
    const lost = (1 - V.methaneRecovery) * ((q.vpsaPressure + 1.013) / (V.vpsaPressure + 1.013)) * Math.sqrt(P.upgrading / Math.max(50, flow));
    st.recovery = 1 - clamp(lost, 0.005, 0.15);
    // With capacity to spare the unit's controller holds the product at the design carbon dioxide level.
    // Above about 97% load the beads fill up too early and carbon dioxide breaks through
    const rest = pkt[CH4]! * st.recovery + pkt[N2]! * P.toProduct.N2 + pkt[O2]! * P.toProduct.O2;
    const normalSlip = (rest * V.cbgCO2) / (1 - V.cbgCO2) / Math.max(1e-9, pkt[CO2]!) + 8 * over * over;
    for (let i = 0; i < 4; i++) {
      const target = causes.stuckVessel === i ? 1 : 0;
      const b = st.bedResidual;
      b[i] = b[i]! + (target - b[i]!) * (1 - Math.exp(-h / 0.2));
      if (i !== isolated) slip += (b[i]! * 0.9 + (1 - b[i]!) * Math.min(1, normalSlip)) / inService;
    }
    slip = clamp(slip, 0, 0.98);
    product[CH4] = pkt[CH4]! * st.recovery;
    product[CO2] = pkt[CO2]! * slip;
    product[N2] = pkt[N2]! * P.toProduct.N2;
    product[O2] = pkt[O2]! * P.toProduct.O2;
    product[H2S] = pkt[H2S]! * V.productH2Sshare;
    product[H2O] = pkt[H2O]! * 0.02;
    for (let i = 0; i < 6; i++) {
      pkt[i]! -= product[i]!;
      st.buffer[i]! += product[i]!;
    }
    r.productGas = dryNm3(product) / h;
    r.offGas = dryNm3(pkt) / h;
    r.instrumentAir = V.instrumentAir;
    release(st, pkt, 'offGas');
    product.fill(0);
  } else r.productGas = r.offGas = r.instrumentAir = 0;
  // Part of it leaves by its own pressure while a vessel is let down; the vacuum pump pulls out the rest
  r.letDownGas = V.letDownShare * r.offGas;
  r.vacuumGas = r.offGas - r.letDownGas;

  // --- Product quality, checked by the analyser
  const b = st.buffer;
  const n = dryNm3(b);
  if (n > 0) {
    st.productCH4 = b[CH4]! / n;
    st.productCO2 = b[CO2]! / n;
    st.productO2 = b[O2]! / n;
    st.productH2S = (b[H2S]! / n) * RHO[H2S]! * 1e6;
  }
  // Once off-spec, the gas must be clearly good again before it is accepted
  const edge = st.offSpec ? 0.94 : 1;
  const poor = st.productCH4 < V.ch4ProductLimit + (st.offSpec ? 0.01 : 0) || st.productCO2 > V.co2ProductLimit * edge
    || st.productH2S > V.h2sProductLimit * edge || st.productO2 > 0.005 * edge;
  st.offSpecTimer = poor === st.offSpec ? 0 : st.offSpecTimer + h;
  if (st.offSpecTimer > (st.offSpec ? 0.4 : 0.1)) {
    st.offSpec = poor;
    st.offSpecTimer = 0;
  }

  // --- Buffer tank out: to the high-pressure compressor, or back to the holder when off-spec
  st.cascadeLevel = gasKg(st.cascade) / P.cascadeKg;
  if (st.cascadeLevel >= 1) st.hpUnloaded = true;
  else if (st.cascadeLevel < 0.97) st.hpUnloaded = false;
  st.hpOn = q.compressorOn && !st.esd && !st.hpTripped && !st.hpUnloaded && !st.offSpec;
  st.bufferPressure = n / P.bufferPerBar - 1.013;
  const pull = P.product * clamp(1 + 0.8 * (st.bufferPressure - BUFFER_SHARE * q.vpsaPressure), 0, 1.25);
  r.compressedGas = r.offSpecGas = 0;
  if ((st.hpOn || (st.offSpec && !st.esd)) && st.bufferPressure > 0.3 && pull > 0) {
    moveDry(b, side, pull * h);
    if (st.offSpec) {
      r.offSpecGas = dryNm3(side) / h;
      moveFraction(side, holder, 1);
    } else {
      const wet = (dryNm3(side) * V.cbgMoisture) / 1e6 / RHO[H2O]!;
      const dried = Math.max(0, side[H2O]! - wet);
      side[H2O]! -= dried;
      L.massOut.dryer += dried * RHO[H2O]!;
      r.compressedGas = dryNm3(side) / h;
      moveFraction(side, st.cascade, 1);
    }
    side.fill(0);
  }
  stepCompressor(st, h);
  stepFilling(st, h);

  // --- Gas detectors: reading follows the escaping methane within minutes
  const toward = (key: string, target: number) => (st.lel[key] = st.lel[key]! + (target - st.lel[key]!) * (1 - Math.exp(-h / 0.05)));
  toward('gd-cleaning', leakCH4 * V.leakToLEL);
  toward('gd-holder', st.holderPressure > pOpen ? Math.min(18, r.vent * 0.1) : 0);
  if (!st.esd && highestLel(st) >= V.gasAlarmHigh) {
    st.esd = true;
    st.esdCause = 'gas';
  }
}

export function highestLel(st: SimState): number {
  let most = 0;
  for (const k in st.lel) if (st.lel[k]! > most) most = st.lel[k]!;
  return most;
}

/** Four stages with equal pressure ratio; each cooler brings the gas back to about 40 °C, unless it has failed. */
function stepCompressor(st: SimState, h: number): void {
  st.coolerHealth += ((st.causes.coolerFailed ? 0.1 : 1) - st.coolerHealth) * (1 - Math.exp(-h / 0.15));
  const suction = Math.max(1.1, st.bufferPressure + 1.013);
  const out = Math.max(suction * 2, clamp(st.cascadeLevel, 0.05, 1.02) * V.fillPressure + 1.013);
  const running = st.hpOn && st.rates.compressedGas > 0;
  const ratio = (out / suction) ** 0.25;
  const heating = ratio ** 0.2885; // from a heat capacity ratio of 1.3 and 80% efficiency
  let inlet = 30;
  let hottest = 30;
  for (let i = 0; i < 4; i++) {
    const t = running ? (inlet + 273.15) * heating - 273.15 : 35;
    st.stagePressure[i] = running ? suction * ratio ** (i + 1) - 1.013 : 0;
    st.stageTemp[i] = st.stageTemp[i]! + (t - st.stageTemp[i]!) * (1 - Math.exp(-h / 0.08));
    hottest = Math.max(hottest, st.stageTemp[i]!);
    inlet = 40 + (1 - st.coolerHealth) * Math.max(0, st.stageTemp[i]! - 40);
  }
  st.hpTemp = hottest;
  if (hottest > V.hpTempTrip) st.hpTripped = true;
}

/** Trucks fill from the cascade. A truck leaves when it is full; the next one connects half an hour later. */
function stepFilling(st: SimState, h: number): void {
  const q = st.controls;
  st.rates.fillGas = 0;
  if (!st.truckHere) {
    if (q.truckAvailable) st.truckTimer -= h;
    if (st.truckTimer <= 0 && q.truckAvailable) st.truckHere = true;
  }
  if (!q.truckAvailable || st.esd) st.filling = false;
  else if (st.truckHere && st.cascadeLevel > 0.85) st.filling = true;
  if (st.cascadeLevel < 0.2) st.filling = false;
  if (!st.filling || !st.truckHere) return;
  const kg = gasKg(st.cascade);
  const f = Math.min(1, (V.truckFillRate * h) / kg);
  const before = dryNm3(st.cascade);
  moveFraction(st.cascade, st.truck, f);
  st.rates.fillGas = (before - dryNm3(st.cascade)) / h;
  st.truckKg = gasKg(st.truck);
  if (st.truckKg >= V.truckCapacity) {
    release(st, st.truck, 'cbg');
    st.truckKg = 0;
    st.trucksSent += 1;
    st.truckHere = false;
    st.filling = false;
    st.truckTimer = V.truckSwapTime;
  }
}

/** Heat to hot water flow, m3/h */
export const hotWaterFlow = (kW: number): number => (kW * 3.6) / (cp * (V.hotWaterSupply - V.hotWaterReturn));
