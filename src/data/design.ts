/**
 * Design constants: the one place where plant numbers live.
 * Every entry carries the ID of its row in docs/assumptions.md, where the source and status are given.
 * Results worked out from these numbers (flows, balances) are in balance.ts.
 */
export interface DesignConstant {
  readonly value: number;
  readonly unit: string;
  /** Row ID in docs/assumptions.md */
  readonly id: string;
}

const c = (id: string, value: number, unit: string): DesignConstant => ({ id, value, unit });

export const DESIGN = {
  // Feed
  napierFeed: c('F-01', 95, 't/day'),
  napierTS: c('F-02', 0.17, 'fraction'),
  napierVS: c('F-03', 0.88, 'fraction of TS'),
  napierCH4: c('F-04', 0.28, 'Nm3/kg VS'),
  dungFeed: c('F-05', 35, 't/day'),
  dungTS: c('F-06', 0.19, 'fraction'),
  dungVS: c('F-07', 0.8, 'fraction of TS'),
  dungCH4: c('F-08', 0.2, 'Nm3/kg VS'),
  pressMudFeed: c('F-09', 45, 't/day'),
  pressMudTS: c('F-10', 0.29, 'fraction'),
  pressMudVS: c('F-11', 0.74, 'fraction of TS'),
  pressMudCH4: c('F-12', 0.26, 'Nm3/kg VS'),
  cottonFeed: c('F-13', 0, 't/day'),
  cottonTS: c('F-14', 0.91, 'fraction'),
  cottonVS: c('F-15', 0.97, 'fraction of TS'),
  cottonCH4Raw: c('F-16', 0.054, 'Nm3/kg VS'),
  cottonCH4Treated: c('F-17', 0.19, 'Nm3/kg VS'),
  fullScaleFactor: c('F-18', 0.9, 'fraction'),
  rejects: c('F-19', 0.5, 't/day'),
  freshWater: c('F-20', 30, 't/day'),
  recycleLiquid: c('F-21', 150, 't/day'),
  mixingTankDiameter: c('F-22', 7, 'm'),
  mixingTankLiquidDepth: c('F-23', 4.5, 'm'),
  slurryDensity: c('F-24', 1.02, 't/m3'),
  feedPumpFlow: c('F-25', 30, 'm3/h'),
  trailerLoad: c('F-26', 8, 't'),
  tractorEmpty: c('F-27', 7, 't'),

  // Digestion
  digesterTemp: c('D-01', 37, '°C'),
  primaryDiameter: c('D-02', 32, 'm'),
  secondaryDiameter: c('D-03', 28, 'm'),
  digesterLiquidDepth: c('D-04', 9.5, 'm'),
  digesterWallHeight: c('D-05', 11, 'm'),
  digesterPH: c('D-06', 7.3, 'pH'),
  vfaAlkRatio: c('D-07', 0.27, 'ratio'),
  vfaAlkAlarm: c('D-08', 0.4, 'ratio'),
  olrMax: c('D-09', 4, 'kg VS/m3/day'),
  ambientTemp: c('D-10', 27, '°C'),
  recycleTemp: c('D-11', 33, '°C'),
  tankUValue: c('D-12', 0.5, 'W/m2/K'),
  boilerEfficiency: c('D-13', 0.88, 'fraction'),
  boilerRating: c('D-14', 250, 'kW'),
  hotWaterSupply: c('D-15', 70, '°C'),
  hotWaterReturn: c('D-16', 55, '°C'),
  gasHolderDiameter: c('D-17', 18, 'm'),
  gasHolderPressure: c('D-18', 15, 'mbar(g)'),
  pvrvPressure: c('D-19', 25, 'mbar(g)'),
  pvrvVacuum: c('D-20', -3, 'mbar(g)'),
  agitatorPower: c('D-21', 15, 'kW'),
  primaryGasShare: c('D-22', 0.75, 'fraction'),

  // Gas make-up and cleaning
  rawCH4: c('G-01', 0.55, 'mole fraction'),
  rawCO2: c('G-02', 0.438, 'mole fraction'),
  rawN2: c('G-03', 0.009, 'mole fraction'),
  rawO2: c('G-04', 0.002, 'mole fraction'),
  rawH2S: c('G-05', 0.001, 'mole fraction'),
  airDosing: c('G-06', 140, 'Nm3/day'),
  scrubberOutH2S: c('G-07', 50, 'ppm'),
  carbonOutH2S: c('G-08', 4, 'ppm'),
  chilledGasTemp: c('G-09', 7, '°C'),
  blowerPressure: c('G-10', 200, 'mbar(g)'),
  carbonH2SAlarm: c('G-11', 10, 'ppm'),
  chilledWaterSupply: c('G-12', 5, '°C'),
  chilledWaterReturn: c('G-13', 10, '°C'),

  // Upgrading
  methaneRecovery: c('U-01', 0.97, 'fraction'),
  vpsaPressure: c('U-02', 5, 'bar(g)'),
  vpsaVacuum: c('U-03', 0.2, 'bar(a)'),
  vpsaCycle: c('U-04', 12, 'min'),
  vpsaVessels: c('U-05', 4, 'vessels'),
  vpsaSpecificPower: c('U-06', 0.26, 'kWh/Nm3 raw gas'),
  vpsaVesselDiameter: c('U-07', 1, 'm'),
  vpsaBedDepth: c('U-08', 2, 'm'),
  instrumentAir: c('U-10', 10, 'Nm3/h'),
  adsorbentDensity: c('U-09', 650, 'kg/m3'),
  letDownShare: c('U-11', 0.3, 'fraction'),

  // Product and dispatch
  cbgOutput: c('P-01', 5000, 'kg/day'),
  cbgCH4: c('P-02', 0.95, 'mole fraction'),
  cbgCO2: c('P-03', 0.035, 'mole fraction'),
  cbgN2: c('P-04', 0.013, 'mole fraction'),
  cbgO2: c('P-05', 0.002, 'mole fraction'),
  fillPressure: c('P-06', 250, 'bar(g)'),
  compressorStages: c('P-07', 4, 'stages'),
  compressorSpecificPower: c('P-08', 0.2, 'kWh/Nm3'),
  cascadeWaterVolume: c('P-09', 3000, 'litres'),
  cbgDensityAtFill: c('P-10', 0.195, 'kg/litre'),
  cbgMoisture: c('P-11', 5, 'mg/m3'),
  dryerTurn: c('P-12', 8, 'h'),

  // Digestate
  separatorCapture: c('S-01', 0.55, 'fraction of TS'),
  solidsTS: c('S-02', 0.28, 'fraction'),
  liquidTankDiameter: c('S-03', 16, 'm'),
  liquidTankDepth: c('S-04', 5.5, 'm'),

  // Safety
  gasAlarmLow: c('X-01', 20, '% LEL'),
  gasAlarmHigh: c('X-02', 40, '% LEL'),
  methaneLEL: c('X-03', 4.4, 'vol %'),
  h2sPersonalAlarm: c('X-04', 10, 'ppm'),
  flareCapacity: c('X-05', 650, 'Nm3/h'),
  flareClearance: c('X-06', 20, 'm'),
  flareStartLevel: c('X-07', 0.9, 'fraction of gas holder'),
  fireWaterVolume: c('X-08', 200, 'm3'),

  // Physical constants
  densityCH4: c('E-01', 0.7175, 'kg/Nm3'),
  densityCO2: c('E-02', 1.977, 'kg/Nm3'),
  densityN2: c('E-03', 1.2504, 'kg/Nm3'),
  densityO2: c('E-04', 1.429, 'kg/Nm3'),
  densityH2S: c('E-05', 1.5392, 'kg/Nm3'),
  densityH2O: c('E-06', 0.8038, 'kg/Nm3'),
  heatingValueCH4: c('E-07', 35.8, 'MJ/Nm3'),
  waterHeatCapacity: c('E-08', 4.18, 'kJ/kg/K'),

  // Simulation behaviour (engine in src/sim)
  hydrolysisRate: c('M-01', 0.0945, '1/day'),
  acidStageCO2: c('M-02', 0.2, 'fraction'),
  bacteriaYield: c('M-03', 0.05, 'kg/kg acids'),
  methanogenGrowth: c('M-04', 0.1257, '1/day'),
  acidHalfRate: c('M-05', 3, 'g/L'),
  acidInhibition: c('M-06', 6.5, 'g/L'),
  methanogenDecay: c('M-07', 0.01, '1/day'),
  phHalfRate: c('M-08', 6.6, 'pH'),
  dungAlkalinity: c('M-09', 250, 'mol/t'),
  pressMudAlkalinity: c('M-10', 180, 'mol/t'),
  napierAlkalinity: c('M-11', 80, 'mol/t'),
  cottonAlkalinity: c('M-12', 40, 'mol/t'),
  dungBacteria: c('M-13', 1, 'kg/t'),
  methanogenTempEffect: c('M-14', 0.1, '1/K'),
  hydrolysisTempEffect: c('M-15', 0.05, '1/K'),
  slurryTSmax: c('M-16', 0.14, 'fraction'),
  recycleMaxRatio: c('M-17', 2, 't/t feed'),
  overflowRate: c('M-18', 300, 'm3/h per m'),
  stoppedMixingContact: c('M-19', 0.55, 'fraction'),
  crustGrowthTime: c('M-20', 7, 'days'),
  foamBaseHeight: c('M-21', 0.15, 'm'),
  levelAlarm: c('M-22', 9.9, 'm'),
  levelTrip: c('M-23', 10.3, 'm'),
  compressorStartLevel: c('M-24', 0.25, 'fraction of gas holder'),
  compressorStopLevel: c('M-25', 0.12, 'fraction of gas holder'),
  blowerStopLevel: c('M-26', 0.04, 'fraction of gas holder'),
  upgradingMaxLoad: c('M-27', 1.15, 'fraction of normal'),
  flarePilot: c('M-28', 1.54, 'Nm3/h'),
  trapTemp: c('M-29', 33, '°C'),
  chillerMargin: c('M-30', 1.35, 'times normal duty'),
  carbonCapacity: c('M-31', 160, 'kg H2S'),
  carbonStartLoad: c('M-32', 0.35, 'fraction'),
  vpsaSpareCapacity: c('M-33', 0.8, 'fraction'),
  adsorptionStrength: c('M-34', 0.3, '1/bar'),
  productH2Sshare: c('M-35', 0.3, 'fraction'),
  h2sProductLimit: c('M-36', 20, 'mg/m3'),
  ch4ProductLimit: c('M-37', 0.9, 'mole fraction'),
  co2ProductLimit: c('M-38', 0.04, 'mole fraction'),
  hpTempAlarm: c('M-39', 155, '°C'),
  hpTempTrip: c('M-40', 170, '°C'),
  truckCapacity: c('M-41', 550, 'kg'),
  truckFillRate: c('M-42', 500, 'kg/h'),
  truckSwapTime: c('M-43', 0.5, 'h'),
  manureLoadRate: c('M-44', 30, 't/h'),
  solidsStoreCapacity: c('M-45', 300, 't'),
  solidsLoadRate: c('M-46', 25, 't/h'),
  overfeedError: c('M-47', 1.9, 'times'),
  leakFlow: c('M-48', 25, 'Nm3/h'),
  leakToLEL: c('M-49', 4.4, '% LEL per Nm3/h methane'),
  antifoamDose: c('M-50', 50, 'kg'),
  bufferDose: c('M-51', 12000, 'kg'),

  // Guided tour: stays that nothing else in the data gives
  weighTime: c('T-01', 5, 'min'),
  bunkerStay: c('T-02', 1, 'day'),
} as const satisfies Record<string, DesignConstant>;

export type DesignKey = keyof typeof DESIGN;

/** Shorthand for the plain number. */
export const d = (key: DesignKey): number => DESIGN[key].value;

/** All values without units, for code that runs thousands of times a second. */
export const VALUES = Object.fromEntries(Object.entries(DESIGN).map(([k, c]) => [k, c.value])) as Readonly<Record<DesignKey, number>>;
