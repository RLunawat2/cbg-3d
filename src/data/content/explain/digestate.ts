/**
 * Explanations for the digestate section: what happens to the slurry after digestion, and how liquid gets back to the start.
 * Text only. Every number is read from design.ts or balance.ts.
 */
import { BALANCE } from '../../balance';
import { d } from '../../design';
import type { ExplanationSet } from './types';

const n = (x: number, digits = 0): string => x.toLocaleString('en-GB', { maximumFractionDigits: digits });
const pct = (x: number, digits = 0): string => n(x * 100, digits);

export const digestate: ExplanationSet = {
  'v-digestate': {
    purpose: 'Closes the outlet of the secondary digester. The outlet is near the floor, so this valve holds back the whole tank whenever the digestate pump or its pipe is opened.',
    steps: [
      'It sits right beside the tank wall, so as little pipe as possible is left unprotected.',
      'On a normal day it is fully open, and digestate (slurry that has been digested) flows to the pump.',
      'For repairs, or if the pipe further along breaks, staff slide the gate across and the tank stays full.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'Bolted to the outlet of the digester.' },
      { key: 'gate', name: 'Gate', does: 'The steel plate that closes the opening.' },
      { key: 'handwheel', name: 'Handwheel', does: 'Moves the gate by hand.' },
    ],
    failures: [
      { name: 'Stiff after months without use', sign: 'The handwheel will not turn when it is needed.', cause: 'Dried slurry and scale have built up around the gate.', action: 'Do not force it with a long bar. Free it with help, and from then on move it a little on a regular schedule.' },
      { name: 'Sand under the gate', sign: 'The valve is closed, but digestate still trickles through.', cause: 'Sand collects near the floor, where this outlet is.', action: 'Open and close it once more to wash the sand away. If it still leaks, do not open the pipe behind it.' },
    ],
    ifRemoved: `A broken pipe or an opened pump would let most of the ${n(BALANCE.secondaryVolume)} cubic metres of digestate in the tank run out across the site. To repair the pump, the whole digester would have to be emptied first.`,
    learnMore: [],
  },

  'digestate-pump': {
    purpose: 'Moves digestate, the slurry that is left after digestion, from the secondary digester to the separator. That is a press on a high frame, which squeezes fibre and liquid apart.',
    steps: [
      'Digestate flows from the foot of the digester into the pump under its own weight.',
      'Two rubber-coated rotors turn against each other. They carry the liquid around the outside of the housing and press it into the pipe.',
      'The pump follows the level sensor in the secondary digester, so as much goes out as comes in.',
    ],
    parts: [
      { key: 'motor', name: 'Motor', does: 'Drives the pump.' },
      { key: 'gearbox', name: 'Gearbox', does: 'Slows the turn and keeps the two rotors in step.' },
      { key: 'rotors', name: 'Rotors', does: 'The rubber-coated pair that moves the digestate.' },
      { key: 'pump-housing', name: 'Pump housing', does: 'The oval casing around the rotors.' },
    ],
    failures: [
      { name: 'Pump stops', sign: 'The separator gets nothing, and the level in the secondary digester climbs.', cause: 'The motor has switched itself off, or something hard is caught between the rotors.', action: 'Repair it soon. If it takes long, stop feeding the plant, because both digesters will fill.' },
      { name: 'Worn rotors', sign: 'The pump turns faster than usual to hold the level.', cause: 'Sand has worn the rubber, so liquid slips back past the rotors.', action: 'Plan a stop and change the rotors.' },
    ],
    ifRemoved: 'Digestate would stay in the secondary digester. That tank would fill, then the primary one. In the end the feed pump would be stopped to prevent an overflow.',
    learnMore: [
      { title: 'It handles almost everything that went in', text: `About ${n(BALANCE.slurry)} tonnes of slurry enter the digesters each day, and about ${n(BALANCE.digestate)} tonnes come out. Only the difference, mostly the weight of the gas, has left through the roof. Digestion makes gas, but it does not make the slurry go away.` },
    ],
  },

  separator: {
    purpose: 'Squeezes digestate (slurry that has been digested) into two useful parts. One is damp fibre that can be stacked like soil. The other is thin liquid that can be pumped back to the start.',
    likeThis: 'Squeezing the water out of soaked tea leaves in a sieve.',
    steps: [
      'Digestate is pumped in at the top.',
      'A slow screw pushes it along inside a round metal sieve.',
      'Thin liquid runs out through the narrow slots of the sieve.',
      'Fibres are too large for the slots, so they stay inside and move towards the end.',
      'A plate pressed against the outlet holds the fibre back. A firm plug forms, and that squeezes out more liquid.',
      'Damp fibre pushes past the plate and falls onto the conveyor to the store. The liquid goes to the liquid tank.',
    ],
    parts: [
      { key: 'inlet-box', name: 'Inlet box', does: 'Receives digestate from the pump and calms the flow.' },
      { key: 'screw', name: 'Screw', does: 'Moves the fibre forward and presses it together.' },
      { key: 'sieve', name: 'Sieve', does: 'Lets liquid out and keeps fibre in.' },
      { key: 'outlet-plate', name: 'Outlet plate', does: 'Presses against the fibre plug. More pressure gives drier fibre.' },
      { key: 'housing', name: 'Housing', does: 'Collects the liquid that runs off the sieve.' },
      { key: 'gearbox', name: 'Gearbox', does: 'Gives the screw its slow, strong turn.' },
      { key: 'motor', name: 'Motor', does: 'Drives the screw.' },
      { key: 'liquid-outlet', name: 'Liquid outlet', does: 'Leads the liquid to its pipe.' },
      { key: 'frame', name: 'High frame', does: 'Lifts the press above the store and the liquid tank. Fibre can drop and liquid can run down by itself, so neither needs a pump.' },
    ],
    flowNote: `Each day about ${n(BALANCE.digestate)} tonnes of digestate become about ${n(BALANCE.solids)} tonnes of damp fibre and ${n(BALANCE.liquid)} tonnes of liquid.`,
    failures: [
      { name: 'Plug is lost', sign: 'Liquid splashes out where fibre should come out.', cause: 'The digestate is too thin, or the outlet plate presses too lightly.', action: 'Stop the pump to the press, build up a new plug, and correct the plate pressure.' },
      { name: 'Sieve is clogged', sign: 'The fibre comes out wet and little liquid leaves.', cause: 'Fine fibre and scale have closed the slots.', action: 'Stop and lock off the machine, then have the sieve washed.' },
      { name: 'Worn screw or sieve', sign: 'More and more fibre shows up in the liquid tank.', cause: 'Sand wears the edges, so the gap between screw and sieve grows.', action: 'Measure the gap at the next planned stop and change the worn part.' },
    ],
    ifRemoved: 'All the digestate would go to the liquid tank as one thick mix. Fibre would float there as a crust and plug the recycle pump. The mixing tank would get old fibre back instead of thin liquid. There would be no solid manure to sell.',
    learnMore: [
      { title: 'It does not catch everything', text: `The press catches about ${pct(d('separatorCapture'))}% of the dry matter. The fibre is still only about ${pct(d('solidsTS'))}% dry. The liquid still holds about ${pct(BALANCE.liquidTS)}% dry matter, because very fine pieces slip through the slots along with the water.` },
      { title: 'Where the plant food goes', text: 'Plant food such as ammonia and potassium is dissolved in the water, so most of it ends up in the liquid. The fibre carries slower-acting plant food, and it helps soil to hold water. Farmers use the two in different ways.' },
    ],
  },

  'solids-store': {
    purpose: `Keeps rain off the damp fibre that the separator (a press) squeezed out of the digested slurry. It stays here until lorries take it away. It has room for about ${n(d('solidsStoreCapacity') / BALANCE.solids)} days of fibre.`,
    steps: [
      'Fibre arrives on the conveyor from the separator and falls onto the heap.',
      'A loader spreads the heap, so it stays loose and does not get too hot inside.',
      'When the store is getting full, lorries are loaded and take the fibre to farms as organic manure.',
    ],
    parts: [
      { key: 'roof', name: 'Roof', does: 'Keeps rain off. Wet fibre is heavy, and its plant food washes out.' },
      { key: 'push-walls', name: 'Side walls', does: 'Strong walls that a loader can push against.' },
      { key: 'fibre-heap', name: 'Fibre heap', does: 'The stored solids, which look like damp, dark soil.' },
      { key: 'floor-drain', name: 'Floor drain', does: 'Catches liquid that seeps out of the heap.' },
    ],
    failures: [
      { name: 'Heap heats up', sign: 'Steam and a sharp smell come from the heap.', cause: 'Other bacteria go on working in deep, tightly packed fibre and make heat.', action: 'Spread the heap out and load the oldest part first. Very hot heaps can catch fire.' },
      { name: 'Store is full', sign: 'Fibre reaches the end of the conveyor.', cause: 'Lorries did not come, or farmers do not need manure in this season.', action: 'Arrange transport or a second place to store. If the separator has to stop, the digesters are next.' },
    ],
    ifRemoved: `About ${n(BALANCE.solids)} tonnes of damp fibre a day would pile up in the open. Monsoon rain would wash plant food into drains and streams, and there would be no clean product for farmers.`,
    learnMore: [
      { title: 'A product, not waste', text: 'Digestion takes carbon out of the feed and leaves nearly all the plant food behind. Spread on fields, the fibre returns it to the soil that grew the grass. In a real plant, selling manure can be an important part of the income.' },
    ],
  },

  'liquid-tank': {
    purpose: 'Stores the thin liquid from the separator, the press that squeezes it out of digested slurry. Part of it goes back to the mixing tank, and the rest waits here until tankers take it to the fields.',
    likeThis: 'The bucket under a drip. It lets a steady trickle in and big loads out.',
    steps: [
      `Liquid arrives from the separator all day, about ${n(BALANCE.liquid)} tonnes.`,
      'Water that drops out of the biogas during cleaning also comes here. It is dirty and smells of sulphur.',
      `The recycle pump takes about ${n(d('recycleLiquid'))} tonnes a day back to the mixing tank.`,
      `The other ${n(BALANCE.surplusLiquid)} tonnes or so stay until the tank is well filled. Then tankers are loaded.`,
      'The tank is never emptied completely, so the recycle pump always has liquid to draw from.',
    ],
    parts: [
      { key: 'wall', name: 'Tank wall', does: 'Holds the liquid.' },
      { key: 'floor', name: 'Floor', does: 'Sealed, so nothing seeps into the ground water.' },
      { key: 'cover', name: 'Cover', does: 'Keeps monsoon rain out and smell in.' },
      { key: 'vent', name: 'Vent', does: 'Lets the tank breathe as the level goes up and down.' },
      { key: 'liquid', name: 'Liquid', does: `Brown and thin, with only about ${pct(BALANCE.liquidTS)}% dry matter.` },
      { key: 'inlet-pipe', name: 'Inlet pipe', does: 'Brings liquid from the separator.' },
      { key: 'recycle-outlet', name: 'Recycle outlet', does: 'Feeds the recycle pump. It is the same brown liquid that came in. The colour of a pipe shows what the liquid is used for: brown is digestate (slurry that has been digested), green is liquid that goes back to thin new feed.' },
      { key: 'export-outlet', name: 'Export outlet', does: 'Leads to the tanker loading point on the other side.' },
      { key: 'ladder', name: 'Ladder and railing', does: 'Lets trained staff reach the top safely.' },
    ],
    failures: [
      { name: 'Too full', sign: 'The level reading climbs towards the top.', cause: 'Tankers cannot come, often because fields are too wet or crops are standing.', action: 'Find another place to take the liquid. If there is none, the plant has to feed less.' },
      { name: 'Too empty', sign: 'The recycle flow becomes unsteady and the pump is noisy.', cause: 'Too much was taken away by tankers.', action: 'Stop loading until the level is back. Fresh water can help the mixing tank for a while.' },
      { name: 'Gas under the cover', sign: 'A personal gas alarm near the vent or hatch.', cause: 'The liquid still gives off a little methane and hydrogen sulphide (H2S), which is poisonous.', action: 'Move away from the tank across the wind, then stay on the side the wind comes from. Nobody opens or enters the tank without a trained crew and gas meters.' },
    ],
    ifRemoved: 'Tankers would have to stand under the separator day and night. If one came late, the separator would stop. The mixing tank would lose its recycled liquid and need far more fresh water.',
    learnMore: [
      { title: 'Only a short store', text: `This tank holds about ${n(BALANCE.liquidTankDays)} days of surplus liquid. That works only if farmers take manure all year round. Fields need it in some seasons and not in others, so many real plants build stores that last for months.` },
      { title: 'Where the last methane goes', text: 'Digestion never stops completely. The longer the slurry stays in the two digesters, the less gas is left to escape from this tank. This is one good reason not to shorten the retention time (the days slurry spends in the digesters).' },
    ],
  },

  'recycle-pump': {
    purpose: `Sends about ${n(d('recycleLiquid'))} tonnes of liquid a day from the liquid tank back to the mixing tank. Without it, the feed would be too thick to pump.`,
    steps: [
      'Liquid flows from the foot of the liquid tank into the pump.',
      'A spinning wheel throws it outwards and gives it the push it needs.',
      'It travels round the back of the site to the mixing tank, through the longest liquid pipe in the process.',
    ],
    parts: [
      { key: 'motor', name: 'Motor', does: 'Spins the pump wheel.' },
      { key: 'pump-housing', name: 'Pump housing', does: 'A snail-shaped casing that turns speed into pressure.' },
      { key: 'impeller', name: 'Pump wheel', does: 'Has wide open blades, so small fibres can pass.' },
      { key: 'shaft-seal', name: 'Shaft seal', does: 'Stops leaks around the shaft.' },
    ],
    failures: [
      { name: 'Clogged with fibre', sign: 'The recycle flow falls, and the slurry (feed mixed with liquid) in the mixing tank gets thicker.', cause: 'The separator, a press with a sieve, is worn and lets fibre through.', action: 'Clean the pump, then repair the separator. Otherwise it will clog again.' },
      { name: 'Scale in the long pipe', sign: 'Over some months, the pump has to work harder for the same flow.', cause: 'Minerals in the liquid form a hard layer inside the pipe.', action: 'Have the pipe cleaned at the next planned stop.' },
    ],
    ifRemoved: `The mixing tank would need about ${n((d('recycleLiquid') + d('freshWater')) / d('freshWater'))} times as much fresh water. Many bacteria would no longer be carried back to the start, and far more liquid manure would have to be driven away.`,
    learnMore: [
      { title: 'Why this pump is a different type', text: 'The feed pump handles thick slurry, so it uses a slow screw in a rubber sleeve. The liquid here has already been through a sieve. It is thin enough for a simple spinning wheel, which is cheaper and easier to look after.' },
    ],
  },

  'v-recycle': {
    purpose: 'Sets how much liquid goes back to the mixing tank. That also decides how thick the slurry (feed mixed with liquid) is, and how long it stays in the digesters.',
    steps: [
      'The control system works out how much liquid the feed needs.',
      'A motor drive opens or closes the valve until the recycle flow meter, just after it, shows that amount.',
      'If you ask for a longer stay in the digesters, the valve closes a little. Less liquid goes round, so everything moves through the tanks more slowly.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the recycle pipe.' },
      { key: 'plug', name: 'Turning plug', does: 'Widens or narrows the opening. Its smooth shape does not catch fibre.' },
      { key: 'actuator', name: 'Motor drive', does: 'Turns the plug to the position the control system asks for.' },
    ],
    failures: [
      { name: 'Stuck nearly closed', sign: 'The recycle flow stays low while the mixing tank slurry gets thicker.', cause: 'Fibre is caught in the valve, or the motor drive has failed.', action: 'Set it by hand. Feed less until the mix is thin enough to pump.' },
      { name: 'Stuck wide open', sign: 'The slurry gets thin and the feed pump runs for longer.', cause: 'The motor drive has failed.', action: 'Set it by hand. Too much liquid pushes food out of the digesters before it is eaten.' },
    ],
    ifRemoved: 'The pump would send back whatever it could. The slurry would be too thin on some days and too thick on others, and nobody could choose how long it stays in the digesters.',
    learnMore: [
      { title: 'Two limits', text: `The digesters cannot change size, so the only way to keep slurry longer is to send in less. But less liquid means thicker slurry. Above about ${pct(d('slurryTSmax'))}% dry matter the feed pump cannot move it. So the control system adds liquid again, even if you asked for a longer stay.` },
    ],
  },

  'ft-recycle': {
    purpose: 'Measures how much liquid goes back to the mixing tank. The recycle control valve needs this reading to hold the right flow.',
    steps: [
      'The liquid passes through a magnetic field inside the meter and creates a tiny voltage.',
      'More flow gives more voltage, and the meter turns it into a flow reading.',
      'The control system compares the reading with the amount it wants and adjusts the valve just before the meter.',
    ],
    parts: [
      { key: 'meter-tube', name: 'Meter tube', does: 'An open, lined piece of pipe that the liquid flows through.' },
      { key: 'coil-housing', name: 'Coil housing', does: 'Makes the magnetic field.' },
      { key: 'display', name: 'Display', does: 'Shows the flow on the spot and sends it to the control room.' },
    ],
    failures: [
      { name: 'Scale inside the tube', sign: 'The meter shows normal flow, but the slurry (feed mixed with liquid) in the mixing tank turns out too thick or too thin.', cause: 'Minerals from the liquid have coated the tube and changed the reading.', action: 'Check it against a sample from the mixing tank, then have the tube cleaned.' },
    ],
    ifRemoved: 'The recycle valve would have nothing to aim for. A clogged recycle pump would show itself only when the slurry had become too thick for the feed pump.',
    learnMore: [
      { title: 'One of three ingredients', text: `Slurry is made from feed, recycled liquid and fresh water. This is the larger of the two liquids, about ${n(d('recycleLiquid') / d('freshWater'))} times as much as the fresh water. An error here changes the mix more than almost any other.` },
    ],
  },

  'digestate-loading': {
    purpose: `The place where tankers collect surplus liquid manure, about ${n(BALANCE.surplusLiquid)} tonnes a day on average. It stands near the road at the back of the site, so tankers do not have to drive between the machines.`,
    steps: [
      'When the liquid tank is well filled, a tanker parks here and the driver connects a hose.',
      'The valve is opened and liquid moves into the tanker. Many manure tankers have their own pump and suck the liquid in.',
      'The driver closes the valve and drains the hose before leaving, so nothing spills on the road.',
    ],
    parts: [
      { key: 'standpipe', name: 'Standpipe', does: 'The upright pipe that brings the liquid to a handy height.' },
      { key: 'loading-valve', name: 'Loading valve', does: 'Opened only while a tanker is connected.' },
      { key: 'hose-coupling', name: 'Hose coupling', does: 'A quick, tight joint for the hose of the tanker.' },
      { key: 'drip-tray', name: 'Drip tray', does: 'Catches the last liquid from the hose.' },
    ],
    failures: [
      { name: 'Spill during loading', sign: 'Brown liquid runs over the paving.', cause: 'The coupling was not locked, or the tanker was overfilled.', action: 'Close the valve, keep the spill out of the rain drains and wash it into a collecting pit.' },
      { name: 'Driver feels unwell', sign: 'Headache or dizziness near the open lid of the tanker.', cause: 'Moving the liquid sets free hydrogen sulphide (H2S), a poisonous gas.', action: 'Raise the alarm, get everyone away from the lid and out of the wind that blows from it, and call for medical help. Nobody leans over the lid to help, because rescuers are often the next to collapse.' },
    ],
    ifRemoved: `The liquid tank would be full after about ${n(BALANCE.liquidTankDays)} days, even if it started empty. The plant can reuse only part of its liquid. With no way out for the rest, it would have to stop feeding.`,
    learnMore: [
      { title: 'Why not recycle all of it?', text: 'Feed is mostly water, and only a little of that water leaves with the gas and the fibre. The rest has to go somewhere. Going round and round would also raise the level of salts and ammonia until the bacteria suffered.' },
    ],
  },
};
