/** Live values for any item, by equipment id. Used whenever a reader clicks something. */
import { d } from '../data/design';
import { connectionsOf, getConnection, getItem } from '../data/equipment';
import type { FlowKey } from '../data/equipment';
import type { SimState } from './state';
import type { ItemReading, MachineReading, Status, Flows, VesselReading } from './types';
import type { Readings } from './readings';
import { ATM } from './vpsaCycle';

export interface View {
  readonly state: SimState;
  readonly readings: Readings;
  readonly flows: Flows;
  readonly vessels: readonly VesselReading[];
  readonly machines: Record<string, MachineReading>;
  readonly valves: Record<string, number>;
}
const v = (label: string, value: number | string, unit = '', status: Status = 'ok'): ItemReading => ({ label, value, unit, status });
/** High limits: warn, alarm */
const hi = (x: number, warn: number, alarm = Infinity): Status => (x >= alarm ? 'alarm' : x >= warn ? 'warn' : 'ok');
const lo = (x: number, warn: number, alarm = -Infinity): Status => (x <= alarm ? 'alarm' : x <= warn ? 'warn' : 'ok');
const STEP_NAMES = { adsorption: 'Cleaning gas', depressurise: 'Letting pressure down', vacuum: 'Vacuum: releasing carbon dioxide', repressurise: 'Building pressure up' } as const;

const FLOW_NAMES: Partial<Record<FlowKey, string>> = { power: 'Power used by gas machines', signal: 'Signal' };
const flow = (w: View, key: FlowKey, label = FLOW_NAMES[key] ?? 'Flow'): ItemReading => {
  const f = w.flows[key];
  return key === 'signal' ? v('Signal', 'Healthy') : v(label, f.value, f.unit.replace('m3', 'm³'));
};
const run = (w: View, id: string, bad: Status = 'ok'): ItemReading => {
  const m = w.machines[id];
  const on = m?.running ?? false;
  return v('State', on ? 'Running' : 'Stopped', '', on ? 'ok' : bad);
};
/** No gas is going through the VPSA unit */
const stopped = (w: View): boolean => w.vessels.some((b) => b.stopped);
/** A measurement of moving gas means nothing while none moves */
const ifGas = (now: number, reading: ItemReading): ItemReading => (now > 0 ? reading : v(reading.label, 'No gas flowing'));
const speed = (w: View, id: string): ItemReading => v('Speed', (w.machines[id]?.speed ?? 0) * 100, '% of normal');
const pos = (w: View, id: string, bad = false): ItemReading => {
  const x = w.valves[id] ?? 1;
  return v('Position', x <= 0 ? 'Closed' : x >= 1 ? 'Open' : `${Math.round(x * 100)}% open`, '', bad ? 'alarm' : 'ok');
};

const agitator = (w: View, id: string): ItemReading[] => [run(w, id, 'alarm'), { ...speed(w, id), status: w.machines[id]?.running ? 'ok' : 'alarm' }, v('Tank mixing', (id.includes('-s') ? w.state.d2 : w.state.d1).mixing * 100, '%', lo((id.includes('-s') ? w.state.d2 : w.state.d1).mixing, 0.6, 0.3))];
const vessel = (i: number) => (w: View): ItemReading[] => {
  const b = w.vessels[i]!;
  const stuck = w.state.causes.stuckVessel === i;
  const noVacuum = stuck && !b.isolated && !b.stopped && b.step === 'vacuum';
  return [
    v('Step', b.isolated ? 'Shut off for repair' : b.stopped ? 'Stopped, all valves shut' : noVacuum ? 'No vacuum: the valve does not open' : STEP_NAMES[b.step], '', stuck ? 'alarm' : b.isolated || b.stopped ? 'warn' : 'ok'),
    v('Pressure', b.pressure - ATM, 'bar(g)', noVacuum ? 'alarm' : 'ok'),
    v('Carbon dioxide held', b.loading * 100, '% of a full bed', stuck ? 'alarm' : 'ok'),
    v('Vacuum valve', stuck ? 'Stuck shut' : b.valves.vacuum ? 'Open' : 'Closed', '', stuck ? 'alarm' : 'ok'),
  ];
};
const digesterTemp = (t: number, set: number): Status => (t < 32 || t > 44 ? 'alarm' : Math.abs(t - set) > 1 || t < 35 || t > 42 ? 'warn' : 'ok');

type Maker = (w: View, id: string) => ItemReading[];
const ITEMS: Readonly<Record<string, Maker>> = {
  weighbridge: (w) => [flow(w, 'feed', 'Feed arriving'), v('Feed per day', w.readings.feedTotal, 't/day', hi(w.readings.feedTotal, 230, 300))],
  'feed-tractor': (w) => [flow(w, 'feed', 'Feed carried')],
  'feed-bunker': (w) => {
    const q = w.state.controls;
    const all = q.napierPart + q.dungPart + q.pressMudPart || 1;
    return [flow(w, 'feed', 'Feed taken'), v('Napier grass', (100 * q.napierPart) / all, '%'), v('Cattle dung', (100 * q.dungPart) / all, '%'), v('Press mud', (100 * q.pressMudPart) / all, '%')];
  },
  'cotton-pretreatment': (w, id) => [run(w, id), flow(w, 'cotton', 'Cotton stalk'), v('Pretreatment', w.state.controls.cottonPretreat ? 'On' : 'Off')],
  shredder: (w, id) => [run(w, id), flow(w, 'feed')],
  'feed-conveyor': (w, id) => [run(w, id), flow(w, 'feed')],
  'stone-metal-trap': (w) => [flow(w, 'feed', 'Feed cleaned'), flow(w, 'rejects', 'Stones and metal removed')],
  'reject-bin': (w) => [flow(w, 'rejects', 'Stones and metal arriving')],
  'process-water-tank': (w) => [flow(w, 'freshWater', 'Water used')],
  'mixing-tank': (w) => [v('Level', w.readings.mixingLevel, '%', w.state.mixFull ? 'warn' : 'ok'), v('Dry matter in slurry', w.readings.slurryTS, '%', hi(w.readings.slurryTS, 13.8)), v('Temperature', w.state.mix.t, '°C')],
  'mixing-agitator': (w, id) => [run(w, id)],
  'lt-mixing': (w) => [v('Level', w.readings.mixingLevel, '%', w.state.mixFull ? 'warn' : 'ok')],
  'feed-pump': (w, id) => [run(w, id, w.state.feedTrip ? 'alarm' : 'warn'), flow(w, 'slurry', 'Slurry pumped'), v('Share of time running', w.readings.pumpDuty, '%')],
  'primary-digester': (w) => {
    const r = w.readings;
    return [
      v('Temperature', r.primaryTemp, '°C', digesterTemp(r.primaryTemp, w.state.controls.digesterTemp)),
      v('pH', r.primaryPH, '', lo(r.primaryPH, 6.9, 6.6)),
      v('Acids (VFA)', r.acids, 'g/L', hi(r.vfaRatio, d('vfaAlkAlarm'), 0.8)),
      v('Acid to alkalinity ratio', r.vfaRatio, '', hi(r.vfaRatio, d('vfaAlkAlarm'), 0.8)),
      v('Level', r.primaryLevel, 'm', hi(r.primaryLevel, d('levelAlarm'), d('levelTrip'))),
      v('Foam', r.foamHeight, 'm', hi(r.foamHeight, 0.7, 1.2)),
      flow(w, 'rawGasPrimary', 'Biogas made'),
    ];
  },
  'secondary-digester': (w) => [
    v('Temperature', w.readings.secondaryTemp, '°C', digesterTemp(w.readings.secondaryTemp, w.state.controls.digesterTemp)),
    v('pH', w.readings.secondaryPH, '', lo(w.readings.secondaryPH, 6.9, 6.6)),
    v('Level', w.readings.secondaryLevel, 'm'), flow(w, 'rawGasSecondary', 'Biogas made'),
  ],
  'primary-heating-coils': (w) => [v('Heat given', w.state.d1.heat, 'kW'), flow(w, 'hotWaterPrimary', 'Hot water')],
  'secondary-heating-coils': (w) => [v('Heat given', w.state.d2.heat, 'kW'), flow(w, 'hotWaterSecondary', 'Hot water')],
  'pvrv-primary': (w, id) => [pos(w, id, (w.valves[id] ?? 0) > 0), v('Pressure', w.readings.primaryPressure, 'mbar(g)', hi(w.readings.primaryPressure, 22, 25))],
  'pvrv-secondary': (w, id) => [pos(w, id, (w.valves[id] ?? 0) > 0), v('Pressure', w.state.d2.pressure, 'mbar(g)', hi(w.state.d2.pressure, 22, 25))],
  'pvrv-holder': (w, id) => [pos(w, id, (w.valves[id] ?? 0) > 0), v('Pressure', w.readings.holderPressure, 'mbar(g)', hi(w.readings.holderPressure, 22, 25))],
  'tt-primary': (w) => [v('Temperature', w.readings.primaryTemp, '°C', digesterTemp(w.readings.primaryTemp, w.state.controls.digesterTemp)), v('Set point', w.state.controls.digesterTemp, '°C')],
  'tt-secondary': (w) => [v('Temperature', w.readings.secondaryTemp, '°C', digesterTemp(w.readings.secondaryTemp, w.state.controls.digesterTemp)), v('Set point', w.state.controls.digesterTemp, '°C')],
  'ph-primary': (w) => [v('pH', w.readings.primaryPH, '', lo(w.readings.primaryPH, 6.9, 6.6))],
  'lt-primary': (w) => [v('Level', w.readings.primaryLevel, 'm', hi(w.readings.primaryLevel, d('levelAlarm'), d('levelTrip'))), v('Foam', w.readings.foamHeight, 'm', hi(w.readings.foamHeight, 0.7, 1.2))],
  'pt-primary': (w) => [v('Pressure', w.readings.primaryPressure, 'mbar(g)', hi(w.readings.primaryPressure, 22, 25))],
  'lt-secondary': (w) => [v('Level', w.readings.secondaryLevel, 'm')],
  'air-dosing-blower': (w, id) => [run(w, id), flow(w, 'dosingAir', 'Air')],
  boiler: (w, id) => {
    const on = w.machines[id]?.running ?? false;
    return [v('State', on ? 'Burning' : 'No heat', '', on ? 'ok' : 'alarm'), v('Heat to digesters', w.readings.boilerHeat, 'kW'), flow(w, 'boilerGas', 'Biogas burned'), v('Water out', on ? d('hotWaterSupply') : 'Cooling down', on ? '°C' : '')];
  },
  'hot-water-pump': (w, id) => [w.state.causes.hotWaterPumpFailed ? v('State', 'Failed', '', 'alarm') : run(w, id), v('Hot water', w.flows.hotWaterPrimary.value + w.flows.hotWaterSecondary.value, 'm³/h')],
  'gas-holder': (w) => [v('Level', w.readings.holderLevel, '%', w.readings.holderLevel > 91 || w.readings.holderLevel < 15 ? 'warn' : 'ok'), v('Pressure', w.readings.holderPressure, 'mbar(g)', hi(w.readings.holderPressure, 22, 25)), v('Methane', w.readings.rawCH4, '%', lo(w.readings.rawCH4, 48, 40)), v('Carbon dioxide', w.readings.rawCO2, '%')],
  'lt-holder': (w) => [v('Level', w.readings.holderLevel, '%', w.readings.holderLevel > 91 || w.readings.holderLevel < 15 ? 'warn' : 'ok')],
  'pt-holder': (w) => [v('Pressure', w.readings.holderPressure, 'mbar(g)', hi(w.readings.holderPressure, 22, 25))],
  'condensate-trap': (w) => [flow(w, 'rawGas', 'Gas'), flow(w, 'condensate', 'Water from trap and cooler')],
  'condensate-pit': (w) => [flow(w, 'condensate', 'Water collected')],
  'biogas-blower': (w, id) => [run(w, id, 'warn'), flow(w, 'rawGas', 'Gas'), v('Outlet pressure', w.machines[id]?.running ? d('blowerPressure') : 0, 'mbar(g)'), ...(w.state.causes.leaking ? [v('Leak after the blower', w.readings.leakFlow, 'Nm³/h', 'alarm')] : [])],
  'pt-blower': (w) => [v('Pressure', w.machines['biogas-blower']?.running ? d('blowerPressure') : 0, 'mbar(g)')],
  'h2s-scrubber': (w) => [v('H2S in', w.readings.h2sRaw, 'ppm', hi(w.readings.h2sRaw, 2500)), ifGas(w.state.rates.rawGas, v('H2S out', w.readings.h2sScrubbed, 'ppm', hi(w.readings.h2sScrubbed, 200)))],
  'scrubber-pump': (w, id) => [run(w, id)],
  'gas-cooler': (w) => [ifGas(w.state.rates.upgradingGas, v('Gas leaving at', w.readings.cooledGasTemp, '°C', hi(w.readings.cooledGasTemp, 12))), flow(w, 'chilledWater', 'Chilled water')],
  chiller: (w, id) => [run(w, id), v('Cooling', w.state.rates.cooling, 'kW'), w.machines[id]?.running ? v('Water out', d('chilledWaterSupply'), '°C') : v('Water out', 'Not being cooled')],
  'carbon-filter': (w) => {
    const r = w.readings;
    return [
      v('Carbon used up', Math.min(100, r.carbonUsed), '%', hi(r.carbonUsed, 85, 95)),
      ifGas(w.state.rates.upgradingGas, v('H2S in', r.h2sScrubbed, 'ppm')), ifGas(w.state.rates.upgradingGas, v('H2S out', r.h2sCarbon, 'ppm', hi(r.h2sCarbon, 6, d('carbonH2SAlarm')))),
      ...(w.state.carbonChange > 0 ? [v('Carbon change', w.state.carbonChange, 'hours left', 'warn')] : []),
    ];
  },
  'at-h2s': (w) => [ifGas(w.state.rates.upgradingGas, v('H2S after carbon', w.readings.h2sCarbon, 'ppm', hi(w.readings.h2sCarbon, 6, d('carbonH2SAlarm'))))],
  'feed-compressor': (w, id) => [run(w, id, 'warn'), flow(w, 'upgradingGas', 'Gas'), v('Outlet pressure', w.machines[id]?.running ? w.state.controls.vpsaPressure : 0, 'bar(g)')],
  'vpsa-vessel-a': vessel(0), 'vpsa-vessel-b': vessel(1), 'vpsa-vessel-c': vessel(2), 'vpsa-vessel-d': vessel(3),
  'vpsa-valve-skid': (w) => [
    v('Valves', w.state.causes.stuckVessel >= 0 ? 'One valve is stuck' : stopped(w) ? 'All shut, unit stopped' : 'All moving', '', w.state.causes.stuckVessel >= 0 ? 'alarm' : stopped(w) ? 'warn' : 'ok'),
    v('Vessel cleaning gas now', w.vessels.find((b) => b.valves.feed)?.id.slice(-1).toUpperCase() ?? 'None'),
    ifGas(w.state.rates.upgradingGas, v('Capacity in use', w.readings.vpsaLoad, '%', hi(w.readings.vpsaLoad, 95, 105))), ifGas(w.state.rates.upgradingGas, v('Methane kept', w.readings.recovery, '%')),
  ],
  'pt-vpsa': (w) => [v(stopped(w) ? 'Pressure held by the shut valves' : 'Pressure of the vessel cleaning gas', w.state.controls.vpsaPressure, 'bar(g)')],
  'vacuum-pump': (w, id) => [run(w, id), v('Vacuum reached', w.machines[id]?.running ? d('vpsaVacuum') - ATM : 0, 'bar(g)'), flow(w, 'vacuumGas', 'Off-gas pumped')],
  'offgas-stack': (w) => [flow(w, 'offGas', 'Off-gas released'), ifGas(w.state.rates.offGas, v('Methane lost in it', w.readings.offGasCH4, '%', hi(w.readings.offGasCH4, 7)))],
  'at-offgas': (w) => [ifGas(w.state.rates.offGas, v('Methane', w.readings.offGasCH4, '%', hi(w.readings.offGasCH4, 7)))],
  'buffer-tank': (w) => [v('Pressure', w.readings.bufferPressure, 'bar(g)'), v('Methane', w.readings.productCH4, '%', lo(w.readings.productCH4, 92, 90))],
  'instrument-air-compressor': (w, id) => [run(w, id), flow(w, 'instrumentAir', 'Air')],
  'gas-dryer': (w) => [v('Gas', w.flows.compressedGas.value + w.flows.offSpecGas.value, 'Nm³/h'), w.machines['gas-dryer']?.running ? v('Moisture left', d('cbgMoisture'), 'mg/m³') : v('Moisture left', 'No gas flowing')],
  'gas-analyser': (w) => [
    v('Result', w.machines['gas-dryer']?.running ? (w.state.offSpec ? 'Not good enough to sell' : 'Good to sell') : `No gas flowing, the last was ${w.state.offSpec ? 'not good enough' : 'good'}`, '', w.state.offSpec ? 'alarm' : 'ok'),
    v('Methane', w.readings.productCH4, '%', lo(w.readings.productCH4, 92, 90)),
    v('Carbon dioxide', w.readings.productCO2, '%', hi(w.readings.productCO2, 3.9, 4)),
    v('H2S', w.readings.productH2S, 'mg/m³', hi(w.readings.productH2S, 12, d('h2sProductLimit'))),
  ],
  'hp-compressor': (w) => {
    const st = w.state;
    const on = w.machines['hp-compressor']?.running ?? false;
    return [
      v('State', st.hpTripped ? 'Tripped' : st.hpUnloaded ? 'Waiting, storage is full' : on ? 'Running' : 'Stopped', '', st.hpTripped ? 'alarm' : on ? 'ok' : 'warn'),
      flow(w, 'compressedGas', 'Gas'), v('Hottest stage', w.readings.hpTemp, '°C', hi(w.readings.hpTemp, d('hpTempAlarm'), d('hpTempTrip'))),
      ...[0, 1, 2, 3].map((i) => v(`Stage ${i + 1} outlet`, st.stagePressure[i]!, 'bar(g)')),
    ];
  },
  'hp-intercoolers': (w, id) => [w.state.causes.coolerFailed ? v('State', 'Fan failed', '', 'alarm') : run(w, id), ...[0, 1, 2, 3].map((i) => v(`Stage ${i + 1} gas`, w.state.stageTemp[i]!, '°C', hi(w.state.stageTemp[i]!, d('hpTempAlarm'), d('hpTempTrip'))))],
  'cbg-cascade': (w) => [v('Pressure', w.readings.cascadePressure, 'bar(g)'), v('Fill', w.readings.cascadeLevel, '%')],
  'pt-cascade': (w) => [v('Pressure', w.readings.cascadePressure, 'bar(g)')],
  'filling-point': (w) => [v('State', w.state.filling ? 'Filling' : w.state.esd ? 'Stopped by the emergency shutdown' : 'Waiting', '', w.state.esd ? 'warn' : 'ok'), flow(w, 'fillGas', 'Gas')],
  'cascade-truck': (w) => [v('State', !w.state.controls.truckAvailable ? (w.state.truckHere ? 'Parked here, no collection today' : 'Away, no collection today') : !w.state.truckHere ? 'On the road' : w.state.filling ? 'Filling' : 'Waiting for gas'), v('Loaded', w.readings.truckFill, '%'), v('Trucks sent', w.state.trucksSent)],
  'digestate-pump': (w, id) => [run(w, id), flow(w, 'digestate')],
  separator: (w, id) => [run(w, id), flow(w, 'separatedSolids', 'Damp solids'), flow(w, 'separatedLiquid', 'Liquid'), v('Dry matter in', w.readings.digestateTS, '%')],
  'solids-store': (w) => [v('Fill', w.readings.solidsStoreLevel, '%', hi(w.readings.solidsStoreLevel, 85)), v('Loading', w.state.solidsLoading ? 'Lorry loading' : 'None now')],
  'liquid-tank': (w) => [v('Level', w.readings.liquidTankLevel, '%', w.readings.liquidTankLevel > 90 || w.readings.liquidTankLevel < 15 ? 'warn' : 'ok'), v('Temperature', w.state.liquid.t, '°C')],
  'recycle-pump': (w, id) => [run(w, id), flow(w, 'recycle')],
  'digestate-loading': (w) => [v('State', w.state.liquidLoading ? 'Tanker loading' : 'Waiting'), flow(w, 'surplusLiquid', 'Liquid manure')],
  flare: (w) => [v('Flame', w.readings.flareFlow > 5 ? 'Burning surplus gas' : w.readings.flareFlow > 0.1 ? 'Pilot only' : 'Out', '', w.readings.flareFlow > 5 || w.readings.flareFlow <= 0.1 ? 'warn' : 'ok'), flow(w, 'flareGas', 'Gas burned')],
  'control-room': (w) => {
    const n = Object.keys(w.state.activeAlarms).length;
    return [v('Active alarms', n, '', n ? 'warn' : 'ok'), v('CBG output', w.readings.cbgRate, 'kg/day'), v('Electricity', w.readings.power, 'kW')];
  },
  'esd-panel': (w) => [v('State', w.state.esd ? 'Shutdown active' : 'Ready', '', w.state.esd ? 'alarm' : 'ok'), ...(w.state.esd ? [v('Started by', w.state.esdCause === 'gas' ? 'Gas detector' : 'Operator')] : [])],
  'electrical-panel': (w) => [v('Electricity used', w.readings.power, 'kW'), ...(w.state.causes.primaryAgitatorsFailed ? [v('Switched off by its breaker', 'Primary digester agitators', '', 'alarm')] : [])],
  'fire-water-tank': () => [v('Water in reserve', d('fireWaterVolume'), 'm³')],
  'fire-pump': () => [v('State', 'Ready, not running')],
  'ft-raw-gas': (w) => [flow(w, 'rawGas', 'Raw biogas')],
  'breakaway-coupling': (w) => [v('State', 'Connected and sealed'), flow(w, 'fillGas', 'Gas')],
  'v-transfer': (w) => [v('Pipe', w.state.causes.transferBlocked ? 'Blocked' : 'Clear', '', w.state.causes.transferBlocked ? 'alarm' : 'ok'), { ...flow(w, 'transfer'), status: w.state.causes.transferBlocked ? 'alarm' : 'ok' }],
  'xv-gas-main': (w, id) => [pos(w, id, w.state.esd), flow(w, 'rawGas')],
  'v-offspec': (w, id) => [v('Position', (w.valves[id] ?? 0) > 0 ? 'Open: sending gas back' : 'Closed', '', (w.valves[id] ?? 0) > 0 ? 'warn' : 'ok'), flow(w, 'offSpecGas')],
  'xv-product': (w, id) => [pos(w, id, w.state.offSpec), flow(w, 'compressedGas')],
};

/** Live values for any equipment id. Items without their own entry are described by their type and the line they sit on. */
export function itemReadings(w: View, id: string): ItemReading[] {
  const own = ITEMS[id];
  if (own) return own(w, id);
  const it = getItem(id);
  if (it.type === 'agitator') return agitator(w, id);
  if (it.type === 'gas-detector') {
    const x = w.state.lel[id] ?? 0;
    return [v('Gas in air', x, '% LEL', hi(x, d('gasAlarmLow'), d('gasAlarmHigh')))];
  }
  if (it.type === 'estop') return [v('State', w.state.esd ? 'Shutdown active' : 'Ready to press', '', w.state.esd ? 'alarm' : 'ok')];
  if (it.type === 'hydrant') return [v('State', 'Ready')];
  if (it.type === 'valve-relief') {
    const p = id === 'psv-feed-compressor' ? (w.machines['feed-compressor']?.running ? w.state.controls.vpsaPressure : 0) : id === 'psv-buffer' ? w.readings.bufferPressure : w.readings.cascadePressure;
    return [v('Position', 'Closed'), v('Pressure', p, 'bar(g)')];
  }
  const line = it.inline ? getConnection(it.inline.connectionId) : connectionsOf(id)[0];
  const out: ItemReading[] = [];
  if (it.type === 'flame-arrestor') out.push(v('State', 'Clear, no flame'));
  else if (it.type.startsWith('valve-')) out.push(pos(w, id));
  if (line) out.push(flow(w, line.flowKey));
  return out;
}
