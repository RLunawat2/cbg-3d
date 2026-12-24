/** The guided tour: which stops, in which order, and what is said there. Text only; amounts come from tonne.ts, numbers from design.ts and balance.ts. */
import { BALANCE } from '../balance';
import { d } from '../design';
import { getItem } from '../equipment';
import { accountAt, PER_TONNE } from '../tonne';
import type { PieceId, Stage } from '../tonne';

export interface TourStop {
  readonly title: string;
  /** Equipment id: where the camera goes and what "Explain more" opens */
  readonly item: string;
  /** Connection id: the line that lights up */
  readonly pipe: string;
  /** Open the machine, where the inside teaches something */
  readonly open?: boolean;
  /** Two to four short sentences: what happens to our tonne here */
  readonly text: string;
  /** How long it stays */
  readonly stay: string;
  readonly stage: Stage;
  /** The pieces of our tonne this stop is about. The rest is summed up in one line */
  readonly here: readonly PieceId[];
}

const n = (x: number, digits = 0) => x.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const kg = (stage: Stage, id: PieceId) => n(accountAt(stage).pieces.find((p) => p.id === id)!.kg);
const pct = (share: number) => n(share * 100);
const end = accountAt('pressed');

const [towerWidth, towerHeight] = getItem('h2s-scrubber').size;
/** Real gas volume through the scrubber, m3 a minute */
const scrubberFlow = (((BALANCE.rawToUpgrading + BALANCE.boilerGas) / 1440) * (273.15 + d('digesterTemp')) / 273.15) * (1013.25 / (1013.25 + d('blowerPressure')));
const scrubberMinutes = ((Math.PI / 4) * towerWidth ** 2 * towerHeight) / scrubberFlow;

export const PIECE_NAMES: Readonly<Record<PieceId, string>> = {
  feed: 'Fresh feed', stones: 'Stones and metal', slurry: 'Slurry', digestate: 'Digestate', fibre: 'Damp fibre', returned: 'Liquid sent back to the start', manure: 'Liquid manure',
  gas: 'Biogas', surplus: 'Spare gas, burned in the flare', sulphur: 'Hydrogen sulphide, caught', boilerGas: 'Gas burned in the boiler', water: 'Water taken out of the gas', cbg: 'Compressed biogas (CBG)', offGas: 'Off-gas, mostly carbon dioxide',
};

export const STOPS: readonly TourStop[] = [
  { title: 'A tonne arrives', item: 'weighbridge', pipe: 'haul-feed', stage: 'fresh', here: ['feed'],
    text: `A tractor brings a trailer of feed, and the weighbridge weighs it. We follow one tonne (1,000 kg) of it through the plant. It is a mix of napier grass, cattle dung and press mud, the cake left over when sugar cane juice is cleaned.`,
    stay: `About ${d('weighTime')} minutes` },
  { title: 'Waiting under a roof', item: 'feed-bunker', pipe: 'bunker-to-shredder', stage: 'fresh', here: ['feed'],
    text: 'Each kind of feed has its own bay in the bunker. The bacteria further on need the same meal every day, even when no trailer comes. A loader takes a little from each bay.',
    stay: `About ${d('bunkerStay')} day` },
  { title: 'Cut into short pieces', item: 'shredder', pipe: 'shredder-to-conveyor', open: true, stage: 'fresh', here: ['feed'],
    text: 'Turning blades cut the long grass short. Short pieces do not wrap around pumps and stirrers. They also give the bacteria more surface to eat from.',
    stay: 'It passes straight through' },
  { title: 'Stones and metal come out', item: 'stone-metal-trap', pipe: 'trap-rejects', open: true, stage: 'sorted', here: ['feed', 'stones'],
    text: 'The feed drops through a trap that catches stones and metal. They would wreck the pumps. Our tonne loses only a little weight here.',
    stay: 'It passes straight through' },
  { title: 'Mixed into a soup', item: 'mixing-tank', pipe: 'recycle-line', open: true, stage: 'mixed', here: ['slurry'],
    text: `Our tonne is stirred into liquid until a pump can move it. This thick soup is called slurry. Most of the liquid is borrowed: it comes back from the far end of the plant through the pipe that is lit up.`,
    stay: `About ${n(BALANCE.mixingTankHours)} hours` },
  { title: 'Bacteria make gas', item: 'primary-digester', pipe: 'gas-primary', open: true, stage: 'primary', here: ['slurry', 'gas'],
    text: `This warm, airless tank is the primary digester. At ${d('digesterTemp')} °C, bacteria eat the plant matter and give off biogas. Biogas is a mix of methane, the part that burns, and carbon dioxide. About ${pct(d('primaryGasShare'))}% of our gas is made here.`,
    stay: `About ${n(BALANCE.hrtPrimary)} days` },
  { title: 'A second, quieter tank', item: 'secondary-digester', pipe: 'gas-secondary', open: true, stage: 'secondary', here: ['digestate', 'gas'],
    text: `The slurry overflows into the secondary digester, where bacteria finish the tougher bits. What is left of it is called digestate. We follow the gas first and come back to the digestate later.`,
    stay: `About ${n(BALANCE.hrtTotal - BALANCE.hrtPrimary)} days more` },
  { title: 'Gas waits in a balloon', item: 'gas-holder', pipe: 'gas-main', open: true, stage: 'secondary', here: ['gas'],
    text: 'Gas from both tanks collects under a soft inner sheet that rises and falls. Bacteria work day and night, but machines sometimes stop. The gas holder evens this out.',
    stay: `A few hours. A full holder has room for ${n(BALANCE.holderHours, 1)} hours of gas` },
  { title: 'Side branch: the flare', item: 'flare', pipe: 'flare-line', stage: 'stored', here: ['gas', 'surplus'],
    text: `When the gas holder is nearly full, spare gas is burned here. Methane warms the climate far more than the carbon dioxide that burning makes, so it must not escape. On a normal day almost nothing of our tonne ends up here.`,
    stay: 'Spare gas burns at once' },
  { title: 'Washing out the bad smell', item: 'h2s-scrubber', pipe: 'blower-to-scrubber', open: true, stage: 'washed', here: ['gas', 'sulphur'],
    text: `A blower pushes the gas up through falling liquid in this tower, the scrubber. The liquid takes out hydrogen sulphide (H2S), a poisonous gas that smells of rotten eggs and eats steel. The amount is tiny, but it matters.`,
    stay: `About ${n(scrubberMinutes)} minutes` },
  { title: 'Side branch: the boiler', item: 'boiler', pipe: 'boiler-gas', open: true, stage: 'heated', here: ['gas', 'boilerGas'],
    text: `Some washed gas turns off here and is burned to heat water. The hot water keeps the digesters at ${d('digesterTemp')} °C. The plant warms itself with about ${pct(BALANCE.boilerGas / BALANCE.rawTotal)}% of its own gas.`,
    stay: 'The gas burns at once' },
  { title: 'Cooled, dried and polished', item: 'carbon-filter', pipe: 'cooler-to-carbon', open: true, stage: 'dried', here: ['gas', 'water', 'sulphur'],
    text: `On the way here the gas was cooled to about ${d('chilledGasTemp')} °C, so its water turned into drops and drained away. Now it passes grains of activated carbon, a very porous charcoal. The grains hold on to the last traces of hydrogen sulphide.`,
    stay: 'It passes straight through' },
  { title: 'Methane and carbon dioxide part', item: 'vpsa-vessel-a', pipe: 'compressor-to-vpsa', open: true, stage: 'upgraded', here: ['cbg', 'offGas'],
    text: `A compressor squeezes the gas into four vessels full of beads. The beads grip carbon dioxide and let methane pass. This is called vacuum pressure swing adsorption (VPSA). The gas that passes is ${pct(d('cbgCH4'))}% methane.`,
    stay: `The vessels take turns. One full round lasts ${d('vpsaCycle')} minutes` },
  { title: 'Side branch: the off-gas', item: 'vacuum-pump', pipe: 'offgas-line', open: true, stage: 'upgraded', here: ['offGas'],
    text: `A vacuum pump sucks the carbon dioxide off the beads, and a tall stack lets it out. Our tonne releases about ${n(PER_TONNE.offGasCO2)} kg of carbon dioxide here. The grass took this carbon from the air while it grew. About ${n(PER_TONNE.offGasCH4, 1)} kg of methane slips out too, which is a real loss.`,
    stay: 'It is pumped straight out' },
  { title: 'Squeezed hard', item: 'hp-compressor', pipe: 'compressor-to-cascade', open: true, stage: 'upgraded', here: ['cbg'],
    text: `The gas is dried and checked once more. Then this machine squeezes it in ${d('compressorStages')} steps to about ${d('fillPressure')} bar, some ${d('fillPressure')} times normal air pressure. Now it is compressed biogas (CBG), and it takes up very little room.`,
    stay: 'It passes straight through' },
  { title: 'Into the truck', item: 'filling-point', pipe: 'cascade-to-filling', open: true, stage: 'upgraded', here: ['cbg'],
    text: `The gas waits in storage cylinders until a truck connects its hose here. The truck takes it to a filling station for cars, buses and lorries. From our tonne of feed came ${kg('upgraded', 'cbg')} kg of vehicle fuel.`,
    stay: `Up to ${n(BALANCE.cascadeKg / (d('cbgOutput') / 24))} hours in the cylinders, then about ${n(d('truckCapacity') / d('truckFillRate'))} hour to fill a truck` },
  { title: 'Back to the digestate', item: 'separator', pipe: 'digestate-to-separator', open: true, stage: 'pressed', here: ['fibre', 'manure', 'returned'],
    text: 'Now the part that did not become gas. A slow screw presses the digestate against a sieve. Damp fibre comes out at the end, and thin liquid runs through the holes.',
    stay: 'It passes straight through' },
  { title: 'Returning what we borrowed', item: 'liquid-tank', pipe: 'recycle-suction', open: true, stage: 'pressed', here: ['returned', 'manure'],
    text: `The liquid collects in this tank. A pump sends ${kg('pressed', 'returned')} kg back to the mixing tank, the same amount our tonne borrowed there. It saves fresh water and brings bacteria to the next tonne.`,
    stay: `Up to ${n(BALANCE.liquidTankDays)} days` },
  { title: 'Back to the fields', item: 'digestate-loading', pipe: 'liquid-export', stage: 'pressed', here: ['fibre', 'manure'],
    text: `Tankers fetch the liquid manure here, and lorries take the fibre from its store. Nitrogen, phosphorus and potassium, the food of plants, are still in them. Farmers spread them on fields, where new grass can grow.`,
    stay: `Fibre waits up to ${n(d('solidsStoreCapacity') / BALANCE.solids)} days for a lorry` },
  { title: 'Kept safe all the way', item: 'esd-panel', pipe: 'esd-loop', open: true, stage: 'pressed', here: end.pieces.map((p) => p.id),
    text: `Gas detectors and red stop buttons all over the site report to this panel. If gas leaks or someone presses a button, it shuts the gas valves and stops the machines. That is the end of the tour, and this is where our tonne went.`,
    stay: 'The panel watches day and night' },
];
