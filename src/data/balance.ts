/**
 * Design-point mass and methane balance, worked out from design.ts.
 * This is the steady, normal-day answer. The live engine in src/sim must settle to these numbers.
 */
import { d } from './design';
import type { FlowKey } from './equipment';

export interface GasStream {
  /** Dry normal volume, Nm3/day (0 °C, 1.01325 bar) */
  nm3: number;
  /** kg/day of each species */
  CH4: number;
  CO2: number;
  N2: number;
  O2: number;
  H2S: number;
  H2O: number;
}

export const gasMass = (g: GasStream): number => g.CH4 + g.CO2 + g.N2 + g.O2 + g.H2S + g.H2O;

/** Water vapour (kg per dry Nm3) in saturated gas; Magnus formula for vapour pressure. */
export function saturatedMoisture(tempC: number, gaugeMbar: number): number {
  const vapour = 6.112 * Math.exp((17.62 * tempC) / (243.12 + tempC)); // mbar
  const total = 1013.25 + gaugeMbar;
  return (vapour / (total - vapour)) * d('densityH2O');
}

function gas(nm3: number, x: { CH4: number; CO2: number; N2: number; O2: number; H2S: number }, moisture: number): GasStream {
  return {
    nm3,
    CH4: nm3 * x.CH4 * d('densityCH4'),
    CO2: nm3 * x.CO2 * d('densityCO2'),
    N2: nm3 * x.N2 * d('densityN2'),
    O2: nm3 * x.O2 * d('densityO2'),
    H2S: nm3 * x.H2S * d('densityH2S'),
    H2O: nm3 * moisture,
  };
}

function computeBalance() {
  // Feed: fresh tonnes, dry solids (TS), volatile solids (VS), methane
  const feedLine = (tpd: number, ts: number, vs: number, y: number) => ({
    tpd,
    ts: tpd * ts,
    vs: tpd * ts * vs,
    ch4: tpd * ts * vs * 1000 * y * d('fullScaleFactor'),
  });
  const feeds = {
    napier: feedLine(d('napierFeed'), d('napierTS'), d('napierVS'), d('napierCH4')),
    dung: feedLine(d('dungFeed'), d('dungTS'), d('dungVS'), d('dungCH4')),
    pressMud: feedLine(d('pressMudFeed'), d('pressMudTS'), d('pressMudVS'), d('pressMudCH4')),
    cotton: feedLine(d('cottonFeed'), d('cottonTS'), d('cottonVS'), d('cottonCH4Treated')),
  };
  const sum = (k: 'tpd' | 'ts' | 'vs' | 'ch4') => Object.values(feeds).reduce((a, f) => a + f[k], 0);
  const feedTotal = sum('tpd');
  const vsIn = sum('vs');
  const ch4Generated = sum('ch4'); // Nm3/day, from the feed side

  const raw = { CH4: d('rawCH4'), CO2: d('rawCO2'), N2: d('rawN2'), O2: d('rawO2'), H2S: d('rawH2S') };
  const product = { CH4: d('cbgCH4'), CO2: d('cbgCO2'), N2: d('cbgN2'), O2: d('cbgO2'), H2S: 0 };

  // Product side, worked backwards: this is the key check in the spec
  const productDensity =
    product.CH4 * d('densityCH4') + product.CO2 * d('densityCO2') + product.N2 * d('densityN2') + product.O2 * d('densityO2');
  const productNm3 = d('cbgOutput') / productDensity;
  const productCH4 = productNm3 * product.CH4;
  const upgradingCH4 = productCH4 / d('methaneRecovery');
  const rawToUpgrading = upgradingCH4 / d('rawCH4');

  // Digester volumes
  const tankVolume = (dia: number, depth: number) => (Math.PI / 4) * dia * dia * depth;
  const primaryVolume = tankVolume(d('primaryDiameter'), d('digesterLiquidDepth'));
  const secondaryVolume = tankVolume(d('secondaryDiameter'), d('digesterLiquidDepth'));

  // Heat demand and boiler gas
  const slurry = feedTotal - d('rejects') + d('freshWater') + d('recycleLiquid'); // t/day
  const heatUp = (tonnes: number, from: number) =>
    (tonnes * 1000 * d('waterHeatCapacity') * (d('digesterTemp') - from)) / 86400; // kW
  const tankSurface = (dia: number) => Math.PI * dia * d('digesterWallHeight') + (Math.PI / 2) * dia * dia;
  const tankLoss = (dia: number) => (tankSurface(dia) * d('tankUValue') * (d('digesterTemp') - d('ambientTemp'))) / 1000; // kW
  // All cold slurry enters the primary, so it takes nearly all the heat; the secondary only makes up its own loss
  const heatDemandPrimary =
    heatUp(slurry - d('recycleLiquid'), d('ambientTemp')) + heatUp(d('recycleLiquid'), d('recycleTemp')) + tankLoss(d('primaryDiameter'));
  const heatDemandSecondary = tankLoss(d('secondaryDiameter'));
  const heatDemand = heatDemandPrimary + heatDemandSecondary;
  const boilerFuel = heatDemand / d('boilerEfficiency'); // kW
  const boilerCH4 = (boilerFuel * 86.4) / d('heatingValueCH4');
  const boilerGas = boilerCH4 / d('rawCH4');

  // Gas streams
  const rawTotal = ch4Generated / d('rawCH4');
  const wetRaw = saturatedMoisture(d('digesterTemp'), d('gasHolderPressure'));
  const wetChilled = saturatedMoisture(d('chilledGasTemp'), d('blowerPressure'));
  const rawGas = gas(rawTotal, raw, wetRaw);
  const boilerStream = gas(boilerGas, { ...raw, H2S: d('scrubberOutH2S') / 1e6 }, wetRaw);
  const cleanGas = gas(rawToUpgrading, { ...raw, H2S: d('carbonOutH2S') / 1e6 }, wetChilled);
  const productGas = gas(productNm3, product, d('cbgMoisture') / 1e6);
  const flareNm3 = rawTotal - rawToUpgrading - boilerGas; // what is left over: should be close to zero
  const minus = (a: GasStream, b: GasStream): GasStream => ({
    nm3: a.nm3 - b.nm3,
    CH4: a.CH4 - b.CH4,
    CO2: a.CO2 - b.CO2,
    N2: a.N2 - b.N2,
    O2: a.O2 - b.O2,
    H2S: a.H2S - b.H2S,
    H2O: a.H2O - b.H2O,
  });
  const offGas = minus(cleanGas, productGas);
  const condensate = rawToUpgrading * (wetRaw - wetChilled); // kg/day
  const h2sRemoved = rawGas.H2S * ((rawToUpgrading + boilerGas) / rawTotal) - cleanGas.H2S - boilerStream.H2S; // kg/day

  // Air added for biological sulphur control
  const airMass = d('airDosing') * (0.79 * d('densityN2') + 0.21 * d('densityO2')); // kg/day

  // Digestate and recycle: the recycled liquid carries fine solids back, so iterate to closure
  const gasLeaving = gasMass(rawGas) / 1000; // t/day
  const dryGasFromSolids = (gasMass(rawGas) - rawGas.H2O - airMass) / 1000;
  const digestate = slurry + airMass / 1000 - gasLeaving;
  let liquidTS = 0.04;
  let solids = 0;
  let tsIn = 0;
  let tsOut = 0;
  for (let i = 0; i < 60; i++) {
    tsIn = sum('ts') - d('rejects') + d('recycleLiquid') * liquidTS;
    tsOut = tsIn - dryGasFromSolids;
    solids = (tsOut * d('separatorCapture')) / d('solidsTS');
    liquidTS = (tsOut * (1 - d('separatorCapture'))) / (digestate - solids);
  }
  const liquid = digestate - solids;
  const surplusLiquid = liquid - d('recycleLiquid');

  // Whole-plant envelope, t/day
  const massIn = feedTotal + d('freshWater') + airMass / 1000;
  const massOut =
    d('rejects') +
    solids +
    surplusLiquid +
    (gasMass(boilerStream) + gasMass(productGas) + gasMass(offGas) + condensate + h2sRemoved) / 1000;
  const ch4Out = productCH4 + (upgradingCH4 - productCH4) + boilerCH4;

  const slurryVolume = slurry / d('slurryDensity');
  const holderRadius = d('gasHolderDiameter') / 2;
  // Three-quarter sphere: height 1.5 R, volume = pi h^2 (3R - h) / 3
  const holderVolume = (Math.PI * (1.5 * holderRadius) ** 2 * (1.5 * holderRadius)) / 3;
  const holderNm3 = holderVolume * (273.15 / (273.15 + 35)) * ((1013.25 + d('gasHolderPressure')) / 1013.25);

  return {
    feeds,
    feedTotal,
    vsIn,
    slurry,
    slurryVolume,
    slurryTS: tsIn / slurry,
    primaryVolume,
    secondaryVolume,
    hrtPrimary: primaryVolume / slurryVolume,
    hrtTotal: (primaryVolume + secondaryVolume) / slurryVolume,
    olrPrimary: (vsIn * 1000) / primaryVolume,
    olrTotal: (vsIn * 1000) / (primaryVolume + secondaryVolume),
    heatDemand,
    heatDemandPrimary,
    heatDemandSecondary,
    boilerFuel,
    boilerCH4,
    boilerGas,
    ch4Generated,
    ch4Out,
    rawTotal,
    rawToUpgrading,
    upgradingCH4,
    productNm3,
    productCH4,
    productDensity,
    flareNm3,
    rawGas,
    boilerStream,
    cleanGas,
    productGas,
    offGas,
    offGasCH4Fraction: (upgradingCH4 - productCH4) / offGas.nm3,
    condensate,
    h2sRemoved,
    airMass,
    digestate,
    digestateTS: tsOut / digestate,
    solids,
    liquid,
    liquidTS,
    surplusLiquid,
    massIn,
    massOut,
    holderVolume,
    holderHours: holderNm3 / (rawTotal / 24),
    cascadeKg: d('cascadeWaterVolume') * d('cbgDensityAtFill'),
    vpsaPowerKW: (d('vpsaSpecificPower') * rawToUpgrading) / 24,
    compressorPowerKW: (d('compressorSpecificPower') * productNm3) / 24,
    liquidTankDays: tankVolume(d('liquidTankDiameter'), d('liquidTankDepth')) / surplusLiquid,
    mixingTankHours: tankVolume(d('mixingTankDiameter'), d('mixingTankLiquidDepth')) / (slurryVolume / 24),
  };
}

export const BALANCE = computeBalance();

export interface DesignFlow {
  readonly value: number;
  readonly unit: 't/h' | 'm3/h' | 'Nm3/h' | 'kW' | 'on';
}

/**
 * Normal-day flow for every flow key used by the connections. Pipe speeds in later stages start from these.
 * Zero means the line is there but idle on a normal day.
 */
export const DESIGN_FLOWS: Readonly<Record<FlowKey, DesignFlow>> = (() => {
  const b = BALANCE;
  const f = (value: number, unit: DesignFlow['unit']): DesignFlow => ({ value, unit });
  const perHour = (perDay: number) => perDay / 24;
  const heatToFlow = (kW: number) => (kW * 3.6) / (d('waterHeatCapacity') * (d('hotWaterSupply') - d('hotWaterReturn')));
  const gasLost = (gasMass(b.rawGas) - b.airMass) / 1000;
  const primaryShare = d('primaryGasShare');
  // Cooling duty: water vapour condensed (2,450 kJ/kg) plus cooling the dry gas (about 1.35 kJ/Nm3/K).
  // The gas has already cooled a little, and dropped some water, by the time it leaves the condensate trap
  const wetAtCooler = saturatedMoisture(d('trapTemp'), d('gasHolderPressure')) - saturatedMoisture(d('chilledGasTemp'), d('blowerPressure'));
  const cooling = (b.rawToUpgrading * (wetAtCooler * 2450 + 1.35 * (d('trapTemp') - d('chilledGasTemp')))) / 86400;
  const bed = f(perHour(b.rawToUpgrading) / d('vpsaVessels'), 'Nm3/h');
  return {
    feed: f(perHour(b.feedTotal), 't/h'),
    cotton: f(perHour(d('cottonFeed')), 't/h'),
    rejects: f(perHour(d('rejects')), 't/h'),
    freshWater: f(perHour(d('freshWater')), 't/h'),
    slurry: f(perHour(b.slurry), 't/h'),
    transfer: f(perHour(b.slurry - gasLost * primaryShare), 't/h'),
    digestate: f(perHour(b.digestate), 't/h'),
    separatedSolids: f(perHour(b.solids), 't/h'),
    separatedLiquid: f(perHour(b.liquid), 't/h'),
    recycle: f(perHour(d('recycleLiquid')), 't/h'),
    surplusLiquid: f(perHour(b.surplusLiquid), 't/h'),
    rawGasPrimary: f(perHour(b.rawTotal * primaryShare), 'Nm3/h'),
    rawGasSecondary: f(perHour(b.rawTotal * (1 - primaryShare)), 'Nm3/h'),
    rawGas: f(perHour(b.rawToUpgrading + b.boilerGas), 'Nm3/h'),
    boilerGas: f(perHour(b.boilerGas), 'Nm3/h'),
    flareGas: f(perHour(b.flareNm3), 'Nm3/h'),
    upgradingGas: f(perHour(b.rawToUpgrading), 'Nm3/h'),
    vpsaA: bed,
    vpsaB: bed,
    vpsaC: bed,
    vpsaD: bed,
    productGas: f(perHour(b.productNm3), 'Nm3/h'),
    offGas: f(perHour(b.offGas.nm3), 'Nm3/h'),
    letDownGas: f(perHour(b.offGas.nm3) * d('letDownShare'), 'Nm3/h'),
    vacuumGas: f(perHour(b.offGas.nm3) * (1 - d('letDownShare')), 'Nm3/h'),
    offSpecGas: f(0, 'Nm3/h'),
    compressedGas: f(perHour(b.productNm3), 'Nm3/h'),
    fillGas: f(perHour(b.productNm3), 'Nm3/h'),
    hotWaterPrimary: f(heatToFlow(b.heatDemandPrimary), 'm3/h'),
    hotWaterSecondary: f(heatToFlow(b.heatDemandSecondary), 'm3/h'),
    chilledWater: f((cooling * 3.6) / (d('waterHeatCapacity') * (d('chilledWaterReturn') - d('chilledWaterSupply'))), 'm3/h'),
    condensate: f(perHour(b.condensate) / 1000, 't/h'),
    dosingAir: f(perHour(d('airDosing')), 'Nm3/h'),
    instrumentAir: f(d('instrumentAir'), 'Nm3/h'),
    fireWater: f(0, 'm3/h'),
    power: f(b.vpsaPowerKW + b.compressorPowerKW, 'kW'),
    signal: f(1, 'on'),
  };
})();
