/**
 * The wet side: feed recipe, mixing tank, two digesters, separator, stores and recycle.
 *
 * Every flow is worked out from the state at the start of the step and then applied to both ends at once,
 * so nothing is created or lost.
 *
 * Digestion is a two-step model that a beginner can follow:
 *   digestible solids  --(all bacteria)-->  acids + some CO2  --(methane bacteria)-->  CH4 + CO2
 * Methane bacteria grow slowly, are washed out with the slurry, and slow down when it is cold, acidic or poorly mixed.
 * If acids are made faster than they are eaten they use up the buffering, the pH drops, and the bacteria slow down further.
 *
 * Retention time: tank volume is fixed, so slurry stays longer only if less slurry is pumped. The control therefore changes how
 * much liquid is recycled to thin the feed. Limits: thickness the pump can move, and the size of the recycle pump.
 */
import { VALUES } from '../data/design';
import { AIR_KG, clamp, CH4, CO2, H2S, O2, RHO, dryNm3 } from './gas';
import type { Gas } from './gas';
import { P } from './params';
import { A, B, F, I, M, NS, S, Z, newSlurry } from './state';
import type { Digester, SimState, Slurry } from './state';
import { saturatedMoisture } from '../data/balance';

const V = VALUES;

const kH = V.hydrolysisRate / 24;
const growth = V.methanogenGrowth / 24;
const decay = V.methanogenDecay / 24;
const cA = V.acidStageCO2;
const Y = V.bacteriaYield;
const Ks = V.acidHalfRate;
const Ki = V.acidInhibition;
const contact0 = V.stoppedMixingContact;
const tsMax = V.slurryTSmax;
const ambient = V.ambientTemp;
const cp = V.waterHeatCapacity;
const capture = V.separatorCapture;
/** kg CO2 set free from bicarbonate for each kg of acid that has to be neutralised (44 / 60) */
const CO2_PER_ACID = 44 / 60;
const crustTime = V.crustGrowthTime * 24;
const phShape = (ph: number) => 1 / (1 + 10 ** (2.5 * (V.phHalfRate - ph)));
const phNormal = phShape(V.digesterPH);

/** Speed of methane bacteria against temperature, 1 at 37 °C: slower when cold, quickly lost above about 41 °C */
export const methanogenTemp = (t: number): number =>
  Math.exp(V.methanogenTempEffect * Math.min(0, t - 37)) / (1 + Math.exp((t - 43.5) / 0.9)) * (1 + Math.exp((37 - 43.5) / 0.9));
const hydrolysisTemp = (t: number) => Math.exp(V.hydrolysisTempEffect * Math.min(5, t - 37));

export const ts = (x: Slurry): number => (x[I]! + x[S]! + x[A]! + x[B]!) / x[M]!;

// Scratch arrays, reused every step
const inflow = newSlurry();
const feedIn = newSlurry();
const change = [newSlurry(), newSlurry(), newSlurry(), newSlurry(), newSlurry()] as const;
const [cMix, c1, c2, cLiq, cSol] = change;

function addFeed(kg: number, f: (typeof P.feeds)[keyof typeof P.feeds]): void {
  feedIn[M]! += kg;
  feedIn[I]! += kg * f.inert;
  feedIn[S]! += kg * f.digestible;
  feedIn[B]! += kg * f.bacteria;
  feedIn[Z]! += (kg * f.alkalinity) / 1000;
}
/** Take kg of slurry out of `from`, spread over all its contents. */
function carry(from: Slurry, kg: number, out: Slurry | null, cFrom: Slurry): void {
  const f = kg / from[M]!;
  for (let i = 0; i < NS; i++) {
    const n = from[i]! * f;
    cFrom[i]! -= n;
    if (out) out[i]! += n;
  }
}

/** One digester's biology. Adds changes to `c`, puts new gas (Nm3) into the bubbles, returns methane made. */
function react(g: Digester, c: Slurry, h: number, h2sShare: number, co2Share: number, oxygen: number): number {
  const x = g.x;
  const m3 = x[M]! / P.rhoS;
  const a = x[A]! / m3; // g/L
  // pH from what is left of the buffering after neutralising the acids, against dissolved carbon dioxide
  const bicarbonate = Math.max(1.5, (x[Z]! * 1000) / m3 - (a / 60) * 1000); // mmol/L
  const ph = 6.3 + Math.log10(bicarbonate / (24.6 * 0.96 * Math.max(0.05, co2Share)));
  const contact = (1 - (1 - contact0) * Math.max(0, 1 - g.mixing) ** 1.5) * (1 - 0.15 * g.crust);
  const fpH = Math.min(1.02, phShape(ph) / phNormal);
  const activity = methanogenTemp(g.t) * fpH * contact / (1 + (a / Ki) ** 2);
  const broken = Math.min(0.5, kH * h * hydrolysisTemp(g.t) * contact * (0.1 + 0.9 * Math.min(1, fpH))) * x[S]!;
  const eaten = Math.min((growth * h * activity * x[B]! * a) / (Ks + a) / Y, 0.9 * x[A]!);
  const died = Math.min(1, decay * h) * x[B]!;
  const ch4 = (1 - Y) * P.acidToCH4 * eaten;
  const co2 = cA * broken + (1 - Y) * eaten - ch4;
  const dry = ch4 / RHO[CH4]! + co2 / RHO[CO2]!;
  const h2s = (dry * h2sShare) / (1 - h2sShare);
  const h2sKg = h2s * RHO[H2S]!;
  c[S]! -= broken;
  c[A]! += (1 - cA) * broken - eaten;
  c[B]! += Y * eaten - died;
  c[I]! += died - h2sKg + oxygen * RHO[O2]!;
  c[M]! -= ch4 + co2 + h2sKg - oxygen * RHO[O2]!;
  g.trapped[CH4]! += ch4 / RHO[CH4]!;
  g.trapped[CO2]! += co2 / RHO[CO2]!;
  g.trapped[H2S]! += h2s;
  g.ph = ph;
  g.acids = a;
  g.ratio = Math.min(5, a / (bicarbonate * 0.05));
  g.activity = activity;
  return ch4 / RHO[CH4]!;
}

/** Rising acids drive carbon dioxide out of the dissolved bicarbonate; falling acids take some back. */
function neutralise(g: Digester, moreAcid: number): void {
  if (g.ph < 5.8 && moreAcid > 0) return; // buffering already used up
  const kg = Math.max(moreAcid * CO2_PER_ACID, -0.3 * g.trapped[CO2]! * RHO[CO2]!);
  g.x[M]! -= kg;
  g.x[I]! -= kg;
  g.trapped[CO2]! += kg / RHO[CO2]!;
}

function heatTank(g: Digester, inKg: number, inT: number, loss: number, kW: number, h: number): void {
  const kg = g.x[M]!;
  g.t += (inKg * (inT - g.t)) / kg + ((kW - loss * (g.t - ambient)) * h * 3600) / (kg * cp);
}

/** Follow the agitators: mixing fades over hours, a crust needs days. */
function stir(g: Digester, target: number, h: number): void {
  g.mixing += (target - g.mixing) * (1 - Math.exp(-h / (target > g.mixing ? 3 : 6)));
  const still = Math.max(0, 1 - g.mixing);
  g.crust = clamp(g.crust + h * ((still * still) / crustTime - (g.crust * Math.min(1, g.mixing)) / 36), 0, 1);
}

export const agitatorTarget = (st: SimState): number => (st.controls.agitatorOn ? st.controls.agitatorSpeed / 100 : 0);

/**
 * Advance the wet side by h hours. `settling` is used only to find the starting state: it uses long steps and
 * ignores loading lorries and gas bubbles.
 */
export function stepSlurry(st: SimState, h: number, settling = false): void {
  const { controls: q, causes, rates: r, ledger: L, mix, d1, d2, liquid, solids } = st;
  for (const x of change) x.fill(0);
  feedIn.fill(0);
  inflow.fill(0);

  // --- Recipe for this step
  if (mix.x[M]! > 1.09 * P.mixSet) st.mixFull = true;
  else if (mix.x[M]! < 1.03 * P.mixSet) st.mixFull = false;
  const feeding = !st.mixFull && !st.esd;
  const parts = q.napierPart + q.dungPart + q.pressMudPart;
  const fresh = feeding && parts > 0 ? (q.feedRate * causes.weighingError * 1000 * h) / 24 : 0;
  const cotton = feeding ? (q.cottonFeed * 1000 * h) / 24 : 0;
  if (fresh > 0) {
    addFeed((fresh * q.napierPart) / parts, P.feeds.napier);
    addFeed((fresh * q.dungPart) / parts, P.feeds.dung);
    addFeed((fresh * q.pressMudPart) / parts, P.feeds.pressMud);
  }
  if (cotton > 0) addFeed(cotton, q.cottonPretreat ? P.feeds.cotton : P.feeds.cottonRaw);
  const rejects = fresh * P.rejectShare;
  feedIn[M]! -= rejects;
  feedIn[I]! -= rejects;
  if (causes.foamyFeed) feedIn[F]! += fresh / 1000;
  const water = (fresh + cotton) * P.waterShare;
  const solidsIn = feedIn[I]! + feedIn[S]! + feedIn[B]!;
  const liqTS = ts(liquid.x);
  const wanted = (P.volume / q.retentionDays) * P.rhoS * (h / 24);
  const thinnest = (solidsIn / tsMax - feedIn[M]! - water) / (1 - liqTS / tsMax);
  const recycle = clamp(Math.max(wanted - feedIn[M]! - water, thinnest), 0, Math.min(V.recycleMaxRatio * (fresh + cotton), 0.5 * liquid.x[M]!));
  carry(liquid.x, recycle, inflow, cLiq);
  for (let i = 0; i < NS; i++) inflow[i]! += feedIn[i]!;
  inflow[M]! += water;
  const mixIn = inflow[M]!;
  if (mixIn > 0) st.slurryTS = (solidsIn + recycle * liqTS) / mixIn;

  // --- Flows between tanks, kg this step
  const level1 = d1.x[M]! / P.rhoS / P.area1;
  const level2 = d2.x[M]! / P.rhoS / P.area2;
  if (level1 > V.levelTrip) st.feedTrip = true;
  else if (level1 < V.levelAlarm - 0.1) st.feedTrip = false;
  const pumped = st.feedTrip || st.esd ? 0
    : clamp(mixIn + ((mix.x[M]! - P.mixSet) * h) / 2, 0, Math.min(V.feedPumpFlow * P.rhoS * h, 0.5 * mix.x[M]!));
  const over = (level: number) => Math.max(0, level - P.depth) * V.overflowRate * P.rhoS * h;
  const transfer = causes.transferBlocked ? 0 : Math.min(over(level1), 45 * P.rhoS * h);
  const digestate = Math.min(over(level2), 45 * P.rhoS * h);

  for (let i = 0; i < NS; i++) cMix[i]! += inflow[i]!;
  const mixT = mix.t;
  mix.t += mixIn > 0 ? ((recycle * (liquid.t - mix.t) + (mixIn - recycle) * (ambient - mix.t)) / (mix.x[M]! + mixIn)) : 0;
  carry(mix.x, pumped, c1, cMix);
  carry(d1.x, transfer, c2, c1);

  // --- Separator: a fixed share of the dry matter leaves as damp solids, dissolved things split with the water
  if (digestate > 0) {
    const f = digestate / d2.x[M]!;
    const dry = ts(d2.x) * digestate;
    const cake = (dry * capture) / V.solidsTS;
    const wetShare = clamp((cake - dry * capture) / (digestate - dry), 0, 1);
    for (let i = 0; i < NS; i++) {
      const n = d2.x[i]! * f;
      const toCake = i === M ? cake : i === Z || i === F ? n * wetShare : n * capture;
      c2[i]! -= n;
      cSol[i]! += toCake;
      cLiq[i]! += n - toCake;
    }
    r.separatedSolids = cake / h / 1000;
    r.separatedLiquid = (digestate - cake) / h / 1000;
    const warm = ambient + P.recycleWarmth * (d2.t - ambient);
    liquid.t += ((digestate - cake) * (warm - liquid.t)) / liquid.x[M]!;
  } else r.separatedSolids = r.separatedLiquid = 0;

  // --- Loading of manure, so the stores never overflow
  const liquidLevel = liquid.x[M]! / P.liquidTankKg;
  const solidsLevel = solids[M]! / (V.solidsStoreCapacity * 1000);
  if (liquidLevel > 0.7) st.liquidLoading = true;
  else if (liquidLevel < 0.6) st.liquidLoading = false;
  if (solidsLevel > 0.7) st.solidsLoading = true;
  else if (solidsLevel < 0.5) st.solidsLoading = false;
  let liquidOut = st.liquidLoading ? V.manureLoadRate * 1000 * h : 0;
  let solidsOut = st.solidsLoading ? V.solidsLoadRate * 1000 * h : 0;
  if (settling) {
    liquidOut = Math.max(0, liquid.x[M]! + cLiq[M]! - 0.65 * P.liquidTankKg);
    solidsOut = Math.max(0, solids[M]! + cSol[M]! - 0.6 * V.solidsStoreCapacity * 1000);
  }
  carry(liquid.x, liquidOut, null, cLiq);
  carry(solids, solidsOut, null, cSol);

  // --- Buffer chemical (sodium bicarbonate, 84 kg per kmol) goes into the primary digester day by day until the pH is back
  if (d1.ph > 7.15 && d1.ratio < V.vfaAlkAlarm) st.bufferToAdd = 0;
  const dose = Math.min(st.bufferToAdd, (V.bufferDose * h) / 24);
  if (dose > 0) {
    st.bufferToAdd -= dose;
    c1[M]! += dose;
    c1[I]! += dose;
    c1[Z]! += dose / 84;
  }

  // --- Heating. The controller adds what is lost, plus extra when a tank is colder than the set point
  const boiler = causes.hotWaterPumpFailed || !st.blowerOn || st.esd ? 0 : V.boilerRating * V.boilerEfficiency;
  const heatUp = (kg: number, from: number, to: number) => (kg * cp * (to - from)) / (3600 * h);
  const set = q.digesterTemp;
  d1.heat = clamp(heatUp(pumped, mixT, d1.t) + P.loss1 * (d1.t - ambient) + 300 * (set - d1.t), 0, boiler);
  d2.heat = clamp(heatUp(transfer, d1.t, d2.t) + P.loss2 * (d2.t - ambient) + 200 * (set - d2.t), 0, boiler - d1.heat);
  heatTank(d1, pumped, mixT, P.loss1, d1.heat, h);
  heatTank(d2, transfer, d1.t, P.loss2, d2.heat, h);

  // --- Mixing
  const speed = agitatorTarget(st);
  if (!settling) {
    stir(d1, causes.primaryAgitatorsFailed ? 0 : speed, h);
    stir(d2, speed, h);
  }

  // --- Biology. Dosing air lets other bacteria turn part of the H2S into solid sulphur
  // The air blower follows the gas flow, so the share of air stays the same.
  const air = st.esd ? 0 : (q.airDosing / 100) * P.dosingAir * clamp(r.gas1 / (0.752 * P.rawGas), 0, 1.6);
  const removal = st.esd ? 0 : 0.6 * (1 - Math.exp(-q.airDosing / 100));
  const removalNormal = 0.6 * (1 - Math.exp(-1));
  const h2sShare = clamp((q.h2sLevel / 1e6) * ((1 - removal) / (1 - removalNormal)), 0, 0.02);
  const oxygen = Math.min(0.8 * 0.21 * air, P.oxygenUsed * (removal / removalNormal) * (q.h2sLevel / (V.rawH2S * 1e6)) * Math.min(1.5, r.ch4Made / 283 || 1)) * h;
  const co2 = (g: Digester) => { const n = dryNm3(g.head); return n > 0 ? g.head[CO2]! / n : V.rawCO2; };
  const made = react(d1, c1, h, h2sShare, co2(d1), oxygen) + react(d2, c2, h, h2sShare, co2(d2), 0);
  if (settling) { d1.trapped.fill(0); d2.trapped.fill(0); }
  else {
    d1.head[2]! += 0.79 * air * h;
    d1.head[3]! += 0.21 * air * h - oxygen;
    // Water vapour picked up by the dosing air
    const damp = air * h * saturatedMoisture(d1.t, d1.pressure);
    d1.head[5]! += damp / RHO[5]!;
    c1[M]! -= damp;
  }

  // --- Foam: made by gas bubbles and foam-forming stuff, worse with fast stirring or sour slurry
  const acid1 = d1.x[A]!;
  const acid2 = d2.x[A]!;
  for (let i = 0; i < NS; i++) {
    mix.x[i]! += cMix[i]!; d1.x[i]! += c1[i]!; d2.x[i]! += c2[i]!; liquid.x[i]! += cLiq[i]!; solids[i]! += cSol[i]!;
  }
  if (!settling) {
    neutralise(d1, d1.x[A]! - acid1);
    neutralise(d2, d2.x[A]! - acid2);
  }
  for (const t of [mix.x, d1.x, d2.x, liquid.x]) t[F]! *= Math.exp(-h / 96);
  if (!settling) {
    const stuff = (d1.x[F]! / (d1.x[M]! / 1000)) * 100;
    const target = V.foamBaseHeight * clamp(r.gas1 / (0.78 * P.rawGas), 0, 3)
      * (0.5 + 0.5 * Math.max(0.2, d1.mixing) ** 2) * (1 + 6 * stuff + 1.5 * clamp(d1.ratio - 0.5, 0, 2));
    st.foam += (Math.min(1.6, target) - st.foam) * (1 - Math.exp(-h / 2));
  }

  r.feed = fresh / h / 1000;
  r.cotton = cotton / h / 1000;
  r.rejects = rejects / h / 1000;
  r.freshWater = water / h / 1000;
  r.recycle = recycle / h / 1000;
  r.slurry = pumped / h / 1000;
  r.transfer = transfer / h / 1000;
  r.digestate = digestate / h / 1000;
  r.surplusLiquid = liquidOut / h / 1000;
  r.solidsLoading = solidsOut / h / 1000;
  r.heat1 = d1.heat;
  r.heat2 = d2.heat;
  r.dosingAir = air;
  r.ch4Made = made / h;
  L.massIn.feed += fresh + cotton;
  L.massIn.water += water;
  L.massIn.air += air * h * AIR_KG;
  L.massIn.chemicals += dose;
  L.massOut.rejects += rejects;
  L.massOut.liquid += liquidOut;
  L.massOut.solids += solidsOut;
  L.ch4In += made;
}

/** Let bubbles rise into the gas space. Still slurry holds on to its gas; starting the agitators again lets it go. */
export function releaseBubbles(g: Digester, h: number): void {
  const still = Math.max(0, 1 - g.mixing);
  const f = 1 - Math.exp(-h / (0.1 + 4 * still * still));
  const gas: Gas = g.trapped;
  let moved = 0;
  for (let i = 0; i < 5; i++) {
    const n = gas[i]! * f;
    gas[i]! -= n;
    g.head[i]! += n;
    moved += n;
  }
  const vapour = moved * saturatedMoisture(g.t, g.pressure); // kg of water leaving with the gas
  g.x[M]! -= vapour;
  g.head[5]! += vapour / RHO[5]!;
}
