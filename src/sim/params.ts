/** Numbers worked out once from design.ts and the equipment sizes. Internal units: kg, Nm3, hours, °C, kW. */
import { BALANCE, DESIGN_FLOWS } from '../data/balance';
import { d } from '../data/design';
import { getItem } from '../data/equipment';
import { RHO } from './gas';

const area = (dia: number) => (Math.PI / 4) * dia * dia;
/** Volume under a digester roof, treated as a slice of a ball */
const roof = (id: string, dia: number) => {
  const h = getItem(id).size[1] - d('digesterWallHeight');
  return (Math.PI * h * (3 * (dia / 2) ** 2 + h * h)) / 6;
};
const surface = (dia: number) => Math.PI * dia * d('digesterWallHeight') + (Math.PI / 2) * dia * dia; // m2
const perHour = (perDay: number) => perDay / 24;

const rhoS = d('slurryDensity') * 1000; // kg/m3
const c = d('acidStageCO2');
const Y = d('bacteriaYield');
/** Share of the acids eaten that becomes CH4, by mass; chosen so the total gas has the design CH4 to CO2 ratio. */
const gasFromSolids = c + (1 - c) * (1 - Y);
const ratio = d('rawCH4') / d('rawCO2');
const ch4PerKg = (gasFromSolids * ratio) / (RHO[1]! / RHO[0]! + ratio);
/** Methane from one kg of digestible solids, Nm3 */
const ch4Nm3PerKg = ch4PerKg / RHO[0]!;

const feedType = (ts: number, vs: number, yieldCH4: number, alkalinity: number, bacteria: number) => {
  const digestible = (ts * vs * yieldCH4) / ch4Nm3PerKg;
  return { ts, vs: ts * vs, digestible, inert: ts - digestible - bacteria, alkalinity: alkalinity / 1000, bacteria };
};

const buffer = getItem('buffer-tank').size;

export const P = {
  rhoS,
  areaMix: area(d('mixingTankDiameter')),
  mixSet: area(d('mixingTankDiameter')) * d('mixingTankLiquidDepth') * rhoS,
  area1: area(d('primaryDiameter')),
  area2: area(d('secondaryDiameter')),
  roof1: roof('primary-digester', d('primaryDiameter')),
  roof2: roof('secondary-digester', d('secondaryDiameter')),
  wall: d('digesterWallHeight'),
  depth: d('digesterLiquidDepth'),
  volume: BALANCE.primaryVolume + BALANCE.secondaryVolume,
  loss1: (surface(d('primaryDiameter')) * d('tankUValue')) / 1000, // kW/K
  loss2: (surface(d('secondaryDiameter')) * d('tankUValue')) / 1000,
  /** Recycled liquid keeps this share of its warmth above the outdoor temperature */
  recycleWarmth: (d('recycleTemp') - d('ambientTemp')) / (d('digesterTemp') - d('ambientTemp')),
  liquidTankKg: area(d('liquidTankDiameter')) * d('liquidTankDepth') * rhoS,

  /** Acids to CH4, kg per kg eaten by methane bacteria after growth */
  acidToCH4: ch4PerKg / ((1 - c) * (1 - Y)),
  feeds: {
    napier: feedType(d('napierTS'), d('napierVS'), d('napierCH4'), d('napierAlkalinity'), 0),
    dung: feedType(d('dungTS'), d('dungVS'), d('dungCH4'), d('dungAlkalinity'), d('dungBacteria') / 1000),
    pressMud: feedType(d('pressMudTS'), d('pressMudVS'), d('pressMudCH4'), d('pressMudAlkalinity'), 0),
    cotton: feedType(d('cottonTS'), d('cottonVS'), d('cottonCH4Treated'), d('cottonAlkalinity'), 0),
    cottonRaw: feedType(d('cottonTS'), d('cottonVS'), d('cottonCH4Raw'), d('cottonAlkalinity'), 0),
  },
  rejectShare: d('rejects') / BALANCE.feedTotal,
  waterShare: d('freshWater') / BALANCE.feedTotal,

  rawGas: perHour(BALANCE.rawTotal),
  dosingAir: perHour(d('airDosing')),
  /** Oxygen used up while bacteria remove H2S on a normal day, Nm3/h */
  oxygenUsed: perHour(0.21 * d('airDosing') - d('rawO2') * BALANCE.rawTotal),
  holderNm3: BALANCE.holderVolume * (273.15 / 308.15) * ((1013.25 + d('gasHolderPressure')) / 1013.25),
  upgrading: perHour(BALANCE.rawToUpgrading),
  product: perHour(BALANCE.productNm3),
  productKg: d('cbgOutput') / 24,
  /** Cooling duty on a normal day, kW */
  cooling: (DESIGN_FLOWS.chilledWater.value * d('waterHeatCapacity') * (d('chilledWaterReturn') - d('chilledWaterSupply'))) / 3.6,

  /** Share of each gas that ends in the product on a normal day */
  toProduct: {
    CO2: BALANCE.productGas.CO2 / BALANCE.cleanGas.CO2,
    N2: BALANCE.productGas.N2 / BALANCE.cleanGas.N2,
    O2: BALANCE.productGas.O2 / BALANCE.cleanGas.O2,
  },
  /** Nm3 held by the buffer tank per bar, at about 30 °C */
  bufferPerBar: area(buffer[0]) * buffer[1] * (273.15 / 303.15) / 1.01325,
  cascadeKg: BALANCE.cascadeKg,
} as const;
