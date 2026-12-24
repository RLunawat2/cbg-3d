/** Plain names and one-line help for every control. Ranges and normal values are in src/sim/controls.ts. */
import type { ControlKey } from '../../sim/types';

export interface ControlText { readonly label: string; readonly help: string }
export const CONTROL_TEXT: Readonly<Record<ControlKey, ControlText>> = {
  feedRate: { label: 'Feed per day', help: 'Fresh grass, dung and press mud. Too much, for days, turns the digester sour.' },
  napierPart: { label: 'Napier grass', help: 'Gives steady gas but little protection against acid.' },
  dungPart: { label: 'Cattle dung', help: 'Gives less gas, but brings bacteria and protection against acid.' },
  pressMudPart: { label: 'Press mud', help: 'Leftover from sugar mills. Rich in gas for its weight.' },
  cottonFeed: { label: 'Extra cotton stalk', help: 'Dry and woody. Added on top of the other feed.' },
  cottonPretreat: { label: 'Treat cotton stalk first', help: 'Without treatment the bacteria can reach very little of it.' },
  digesterTemp: { label: 'Digester temperature', help: 'The bacteria like about 37 °C. A big tank takes days to warm or cool, and the boiler can only hold about 41 °C.' },
  retentionDays: { label: 'Time in the digesters', help: 'The tanks do not change size. Slurry stays longer when less liquid is recycled, so the slurry gets thicker.' },
  agitatorOn: { label: 'Digester stirring', help: 'Keeps food, heat and bacteria mixed and lets gas escape.' },
  agitatorSpeed: { label: 'Stirring speed', help: 'Slower saves power, but part of the tank stops working.' },
  h2sLevel: { label: 'Hydrogen sulphide in raw gas', help: 'More sulphur in the feed fills the carbon filter faster.' },
  airDosing: { label: 'Dosing air', help: 'More air removes more hydrogen sulphide, but leaves nitrogen in the product.' },
  vpsaPressure: { label: 'VPSA pressure', help: 'Lower pressure means the beads hold less carbon dioxide. Higher pressure loses a little more methane.' },
  compressorOn: { label: 'Gas compressors', help: 'Switching off stops upgrading. The gas holder fills and the flare lights.' },
  compressorLoad: { label: 'Gas sent to upgrading', help: 'If this is less than the gas made, the gas holder slowly fills.' },
  truckAvailable: { label: 'Delivery trucks', help: 'With no trucks the storage cylinders fill up and the gas has nowhere to go.' },
  timeSpeed: { label: 'Time speed', help: 'Gas changes in minutes. Digesters change over days.' },
};
