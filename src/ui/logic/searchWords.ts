/** Everyday words that should find a piece of equipment, by type and by item. Only used by the search box. */
import type { EquipmentType } from '../../data/equipment';

export const TYPE_WORDS: Readonly<Partial<Record<EquipmentType, string>>> = {
  weighbridge: 'scale weigh weight lorry', vehicle: 'truck lorry tractor transport delivery', bunker: 'store storage heap feedstock grass dung',
  pretreatment: 'cotton soak grind', shredder: 'cutter chopper cut knife blades', conveyor: 'belt transport move', trap: 'separator catch', bin: 'waste rubbish skip',
  tank: 'vessel container store', digester: 'fermenter reactor stomach bacteria biogas methane tank', 'gas-holder': 'balloon gas storage bag membrane store',
  pump: 'pump move push liquid', agitator: 'stirrer mixer paddle stir', 'heating-coil': 'heater heating warm radiator hot pipes', boiler: 'heater burner hot water heat fire',
  blower: 'fan air pusher', scrubber: 'washer cleaner rotten egg smell sulphur hydrogen sulphide', 'heat-exchanger': 'cooler cooling cold radiator', chiller: 'fridge refrigerator cold cooling',
  filter: 'cleaner charcoal carbon rotten egg smell sulphur hydrogen sulphide', compressor: 'squeeze pressure machine motor', intercooler: 'cooler fan radiator cooling',
  'vpsa-vessel': 'pressure swing adsorption column beads carbon dioxide remover upgrading', 'valve-skid': 'switching valves pressure swing upgrading', 'vacuum-pump': 'suction suck',
  stack: 'chimney vent exhaust', dryer: 'drier water moisture dry', analyser: 'quality check test meter', cascade: 'cylinders bottles storage high pressure',
  'filling-point': 'dispenser nozzle fuel station fill', separator: 'screw press squeeze solids liquid', store: 'heap fertiliser compost manure', 'loading-point': 'fertiliser manure tanker loading',
  flare: 'flame burn torch fire', 'flame-arrestor': 'fire flame stop safety', 'gas-detector': 'sniffer leak gas sensor alarm safety', estop: 'emergency red button stop shutdown safety',
  hydrant: 'fire hose water safety', building: 'office operators computer', panel: 'cabinet switch',
  'valve-isolation': 'tap shut close valve', 'valve-control': 'tap regulator control valve', 'valve-check': 'one-way non-return valve', 'valve-shutdown': 'safety shut close valve',
  'valve-relief': 'safety valve overpressure', pvrv: 'safety valve overpressure vacuum', 'valve-breakaway': 'hose safety pull', instrument: 'meter gauge sensor measure reading',
};
/** By item id, where the type alone is not enough */
export const ITEM_WORDS: Readonly<Record<string, string>> = {
  'tt-primary': 'thermometer temperature', 'tt-secondary': 'thermometer temperature', 'ph-primary': 'acid sour acidity', 'lt-primary': 'foam height full', 'lt-holder': 'full gas storage',
  'pt-primary': 'pressure', 'at-h2s': 'rotten egg smell hydrogen sulphide', 'gas-analyser': 'methane purity', 'cbg-cascade': 'product gas cylinders', 'electrical-panel': 'electricity power supply switchboard',
  'esd-panel': 'emergency stop', 'control-room': 'operators screens office', 'liquid-tank': 'fertiliser manure slurry', 'process-water-tank': 'water', 'fire-water-tank': 'fire water',
  'condensate-trap': 'water drops drain', 'condensate-pit': 'water drain', 'recycle-pump': 'reuse return liquid', 'instrument-air-compressor': 'compressed air', 'cascade-truck': 'customer delivery',
  'digestate-pump': 'spent slurry', 'reject-bin': 'stones metal', 'stone-metal-trap': 'magnet stones metal',
};
