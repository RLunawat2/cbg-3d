/** Registry: which builder makes which item. An id wins over a type. */
import { CONNECTIONS, EQUIPMENT, getConnection, pointAlong } from '../../data/equipment';
import type { EquipmentItem, EquipmentType, Vec3 } from '../../data/equipment';
import { withDetail } from '../parts/geo';
import type { Detail } from '../parts/geo';
import * as cleaning from './cleaning';
import * as digestate from './digestate';
import * as tanks from './digester';
import * as digestion from './digestion';
import * as dispatch from './dispatch';
import * as feed from './feed';
import { feedPump } from './feedPump';
import * as fitted from './fitted';
import * as fittings from './fittings';
import * as hp from './hpCompressor';
import * as inline from './inline';
import * as lineValves from './lineValves';
import * as safety from './safety';
import type { BuildContext, Machine, MachineBuilder } from './types';
import * as upgrading from './upgrading';
import * as vpsa from './vpsa';
import * as yard from './yard';

/** To replace a simple machine with a detailed one, change its line here. */
export const BUILDERS_BY_ID: Readonly<Record<string, MachineBuilder>> = {
  'stone-metal-trap': feed.stoneMetalTrap, 'condensate-trap': cleaning.condensateTrap,
  'process-water-tank': feed.processWaterTank, 'mixing-tank': feed.mixingTank, 'buffer-tank': upgrading.bufferTank, 'liquid-tank': digestate.liquidTank,
  'fire-water-tank': safety.fireWaterTank, 'condensate-pit': cleaning.condensatePit, 'mixing-agitator': feed.mixingAgitator,
  'feed-pump': feedPump, 'digestate-pump': digestate.digestatePump, 'recycle-pump': digestate.recyclePump, 'fire-pump': safety.firePump,
  'air-dosing-blower': digestion.airDosingBlower, 'biogas-blower': cleaning.biogasBlower,
  'feed-compressor': upgrading.feedCompressor, 'hp-compressor': hp.hpCompressor, 'instrument-air-compressor': upgrading.instrumentAirCompressor,
  'ft-feed': lineValves.magneticMeter, 'ft-recycle': lineValves.magneticMeter,
  'feed-tractor': yard.feedTractor, 'cascade-truck': dispatch.cascadeTruck, 'electrical-panel': safety.electricalPanel, 'esd-panel': safety.esdPanel,
  'pt-vpsa': vpsa.vpsaPressureMeter, 'ft-upgrading': fittings.swirlMeter, 'ft-fill': fittings.massMeter, 'at-offgas': fittings.offgasAnalyser,
};
export const BUILDERS_BY_TYPE: Partial<Record<EquipmentType, MachineBuilder>> = {
  weighbridge: yard.weighbridge, bunker: yard.feedBunker, pretreatment: feed.cottonPretreatment, shredder: feed.shredder, conveyor: feed.feedConveyor, bin: feed.rejectBin,
  digester: tanks.digester, agitator: tanks.agitator, 'heating-coil': tanks.heatingCoil, boiler: digestion.boiler, pump: digestion.smallPump, 'gas-holder': digestion.gasHolder,
  scrubber: cleaning.scrubber, 'heat-exchanger': cleaning.gasCooler, chiller: cleaning.chiller, filter: cleaning.carbonFilter,
  'vpsa-vessel': vpsa.vpsaVessel, 'valve-skid': vpsa.vpsaValveSkid, 'vacuum-pump': upgrading.vacuumPump, stack: upgrading.offgasStack,
  dryer: dispatch.gasDryer, analyser: dispatch.gasAnalyser, intercooler: hp.hpIntercoolers, cascade: dispatch.cascade, 'filling-point': dispatch.fillingPoint,
  separator: digestate.separator, store: digestate.solidsStore, 'loading-point': digestate.digestateLoading,
  flare: safety.flare, building: safety.controlRoom, hydrant: safety.hydrant, 'gas-detector': safety.gasDetector, estop: safety.stopButton,
  'valve-isolation': lineValves.isolationValve, 'valve-control': inline.valve, 'valve-check': lineValves.nonReturnValve, 'valve-shutdown': inline.valve, 'valve-relief': fittings.safetyValve,
  pvrv: fitted.breather, 'valve-breakaway': fittings.breakawayCoupling, 'flame-arrestor': inline.arrestor, instrument: inline.instrument,
};
export const builderFor = (item: EquipmentItem): MachineBuilder | undefined => BUILDERS_BY_ID[item.id] ?? BUILDERS_BY_TYPE[item.type];

export function buildContext(item: EquipmentItem, detail: Detail): BuildContext {
  const lines: Record<string, BuildContext['lines'][string]> = {};
  for (const c of CONNECTIONS) {
    if (c.from.item === item.id) lines[c.from.port] = { dn: c.dn, connection: c, incoming: false };
    if (c.to.item === item.id) lines[c.to.port] = { dn: c.dn, connection: c, incoming: true };
  }
  let on: BuildContext['on'];
  if (item.inline) {
    const c = getConnection(item.inline.connectionId);
    const d = pointAlong(c.route, item.inline.at).dir;
    const a = (item.rotation * Math.PI) / 180;
    const dir: Vec3 = [d[0] * Math.cos(a) - d[2] * Math.sin(a), d[1], d[0] * Math.sin(a) + d[2] * Math.cos(a)];
    on = { connection: c, dn: c.dn, dir };
  }
  return { item, detail, lines, children: EQUIPMENT.filter((i) => i.parentId === item.id), ...(on ? { on } : {}) };
}
export function buildMachine(item: EquipmentItem, detail: Detail): Machine {
  const make = builderFor(item);
  if (!make) throw new Error(`No 3D builder for ${item.id} (${item.type})`);
  return withDetail(detail, () => make(buildContext(item, detail)));
}
