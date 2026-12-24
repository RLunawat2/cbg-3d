/**
 * What the reader sees about each fault: cause, what happens next, which alarm to expect and what to do.
 * The physical causes are in src/sim/faults.ts under the same ids. A test checks that every fault and action has text here.
 */
import type { FaultId } from '../../sim/types';

export interface ActionText {
  /** Button text */
  readonly label: string;
  /** Shown after pressing: why it helps, or why it does not */
  readonly why: string;
}
export interface FaultText {
  readonly name: string;
  readonly cause: string;
  /** Knock-on effects, in the order they appear */
  readonly effects: readonly string[];
  /** The alarm that points to the problem */
  readonly alarm: string;
  readonly response: string;
  readonly actions: Readonly<Record<string, ActionText>>;
}

const cutFeed = (why: string): ActionText => ({ label: 'Cut the feed to 40%', why });
const feedMore = (why: string): ActionText => ({ label: 'Feed more to get more gas', why });
const buffer: ActionText = {
  label: 'Add sodium bicarbonate',
  why: 'Helps. It neutralises acid and lifts the pH, which buys time. It does not remove the reason the acids built up.',
};

export const FAULT_TEXT: Readonly<Record<FaultId, FaultText>> = {
  'digester-cooling': {
    name: 'Digester cooling down',
    cause: 'The pump that sends hot water to the digesters has failed. The boiler has nowhere to send its heat.',
    effects: [
      'The primary digester loses about 0.4 °C a day.',
      'Methane-making bacteria slow down first, so gas output falls.',
      'Other bacteria keep making acids, so acids pile up.',
      'After a few weeks the slurry turns acidic and gas nearly stops.',
    ],
    alarm: 'No hot water flow, at once. Primary digester too cold, about 6 days later.',
    response: 'Start the standby hot water pump. Feed less until the tank is warm again.',
    actions: {
      'start-standby-pump': { label: 'Start the standby pump', why: 'Correct. Hot water flows again. The tank is huge, so it takes days to warm up.' },
      'cut-feed': cutFeed('Helps. Cold bacteria cannot eat a full meal. Less feed means fewer acids while the tank warms.'),
      'add-buffer': buffer,
      'raise-setpoint': { label: 'Raise the temperature setting', why: 'Does not help. The setting only opens a valve. With no pump, no hot water moves.' },
      'feed-more': feedMore('Makes it worse. Slow bacteria leave the extra food half eaten, and it turns to acid.'),
    },
  },
  acidification: {
    name: 'Digester turning acidic',
    cause: 'The scale on the feed loader reads too low. Nearly twice as much feed goes in as the operator thinks.',
    effects: [
      'At first gas output rises, so all looks well.',
      'Acids (volatile fatty acids, VFA) form faster than the methane bacteria can eat them.',
      'The acids use up the natural buffering, so the acid to alkalinity ratio climbs.',
      'When the buffering is nearly gone, the pH drops quickly.',
      'Acid slows the methane bacteria, and the gas has more carbon dioxide and less methane.',
    ],
    alarm: 'Acids building up, after about 4 days. The pH alarm comes about 10 days later, which is why the ratio is watched.',
    response: 'Correct the scale and cut the feed. Add buffering if the pH is falling. Then raise the feed slowly.',
    actions: {
      'correct-the-scale': { label: 'Correct the feed scale', why: 'Correct. The real feed is back to what the slider shows. If the tank is already very sour, cut the feed too, because the acids still have to be eaten.' },
      'cut-feed': cutFeed('Helps. The bacteria get time to eat the acids. Bring the feed back up slowly afterwards.'),
      'add-buffer': buffer,
      reseed: { label: 'Swap half the slurry for healthy slurry', why: 'Helps, even when the tank is very sour. It removes acid and brings in living bacteria. In real life it takes many tankers and several days. After about six sour weeks even this is not enough.' },
      'feed-more': feedMore('Makes it worse. Too much food is the problem, so more food makes more acid.'),
    },
  },
  foaming: {
    name: 'Foam in the digester',
    cause: 'A bad batch of feed contains stuff that acts like soap. Gas bubbles make foam instead of bursting.',
    effects: [
      'Foam rises in the space under the primary digester roof.',
      'It reaches the gas outlet and chokes the pipe.',
      'Gas cannot leave, so pressure under the roof rises.',
      'The relief valve opens and biogas escapes, which is wasteful and dangerous.',
    ],
    alarm: 'Foam rising, within a few hours. Then high gas pressure and an open relief valve.',
    response: 'Add antifoam and stop using the bad batch. Feed less and stir more slowly until the foam is gone.',
    actions: {
      'add-antifoam': { label: 'Add antifoam and drop the bad batch', why: 'Correct. Antifoam bursts the bubbles, and without the bad batch no new foam forms.' },
      'cut-feed': cutFeed('Helps. Less bad feed goes in, and less gas means fewer bubbles.'),
      'slow-mixing': { label: 'Stir at half speed', why: 'Helps. Gentle stirring beats less gas into the foam.' },
      'stir-faster': { label: 'Stir faster to break the foam', why: 'Makes it worse. It works like a whisk and makes more foam.' },
    },
  },
  'agitator-failure': {
    name: 'Agitators stopped',
    cause: 'The electrical supply to the three primary digester agitators has failed.',
    effects: [
      'Bacteria and food no longer meet, so gas output falls by about a third.',
      'Gas bubbles stay trapped in the still slurry.',
      'Floating fibre dries into a crust within days.',
      'Acids slowly build up.',
    ],
    alarm: 'Primary digester agitators have stopped, at once.',
    response: 'Repair the supply and restart slowly, so that the trapped gas comes out gently.',
    actions: {
      'repair-start-slowly': { label: 'Repair, then start slowly', why: 'Correct. Gentle stirring lets the trapped gas out bit by bit and softens the crust. Raise the speed later.' },
      'cut-feed': cutFeed('Helps. Less food goes to a tank that can use only part of it.'),
      'repair-full-speed': { label: 'Repair, then start at full speed', why: 'The agitators run again, but all the trapped gas comes out at once. The pressure jumps and the relief valve blows biogas into the air.' },
      'feed-more': feedMore('Makes it worse. The food just sits there and turns to acid.'),
    },
  },
  'saturated-carbon': {
    name: 'Carbon filter full',
    cause: 'The activated carbon has become wet, so it holds much less hydrogen sulphide (H2S). It is nearly full.',
    effects: [
      'Hydrogen sulphide starts to slip through the filter.',
      'More reaches the product each day.',
      'The analyser finds too much and sends the gas back to the holder.',
      'The gas holder fills, and gas that could be sold is burned in the flare.',
    ],
    alarm: 'Hydrogen sulphide getting through the carbon filter, after about 2 days.',
    response: 'Stop upgrading for a few hours and put in fresh carbon.',
    actions: {
      'change-carbon': { label: 'Change the carbon', why: 'Correct. Upgrading stops for about 3 hours, then clean carbon catches the hydrogen sulphide again.' },
      'more-dosing-air': { label: 'Add more dosing air', why: 'Helps a little. Less hydrogen sulphide reaches the filter, but the extra nitrogen makes the product less pure.' },
      'bypass-carbon': { label: 'Send the gas around the filter', why: 'Makes it worse. Now nothing removes the last hydrogen sulphide. It is poisonous and eats steel.' },
      'run-harder': { label: 'Send more gas to upgrading', why: 'Makes it worse. More gas brings more hydrogen sulphide to a full filter.' },
    },
  },
  'blocked-pipe': {
    name: 'Blocked pipe between digesters',
    cause: 'Long fibre has plugged the overflow pipe from the primary to the secondary digester.',
    effects: [
      'Slurry keeps coming in but cannot leave, so the primary level rises.',
      'At a very high level the feed pump is stopped automatically.',
      'The mixing tank fills and feeding stops.',
      'With no new food, both digesters slowly make less gas.',
    ],
    alarm: 'Primary digester level high, after about a day. Then the feed pump trips.',
    response: 'Stop feeding and flush the pipe. The level then drains by itself.',
    actions: {
      'flush-pipe': { label: 'Flush the pipe clear', why: 'Correct. The extra slurry drains to the secondary digester within hours, and feeding can start again.' },
      'stop-feed': { label: 'Stop the feed', why: 'Helps. The level stops rising while you work. It does not clear the pipe.' },
      'feed-more': feedMore('Makes it worse. The tank only fills up faster.'),
      'raise-gas-load': { label: 'Send more gas to upgrading', why: 'Does not help. The slurry pipe is blocked, not the gas pipe.' },
    },
  },
  'stuck-vpsa-valve': {
    name: 'VPSA valve stuck',
    cause: 'The vacuum valve of vessel C does not open. Its beads can no longer let go of carbon dioxide.',
    effects: [
      'Vessel C stays full, so gas passes through it without being cleaned.',
      'Carbon dioxide in the product jumps.',
      'The analyser rejects the gas and sends it back to the gas holder.',
      'The holder fills and the flare lights. No gas is sold.',
    ],
    alarm: 'A VPSA valve is not where it should be. Then the product fails its quality check.',
    response: 'Shut off vessel C and run on three vessels with less gas. Then repair the valve.',
    actions: {
      'repair-valve': { label: 'Repair the valve', why: 'Correct. Vessel C can be refreshed again, and the product is clean within the hour.' },
      'isolate-vessel': { label: 'Shut off vessel C and cut the gas to 75%', why: 'Helps. Three healthy vessels can clean three-quarters of the gas. The rest goes to the flare until the repair.' },
      'raise-gas-load': { label: 'Send more gas through', why: 'Makes it worse. The other vessels are already doing extra work.' },
      'lower-pressure': { label: 'Lower the pressure', why: 'Makes it worse. At lower pressure the beads grip less carbon dioxide.' },
    },
  },
  'compressor-trip': {
    name: 'High-pressure compressor trip',
    cause: 'The cooling fan of the compressor has failed. The gas is no longer cooled between stages.',
    effects: [
      'Each stage starts with hotter gas, so temperatures climb within minutes.',
      'The compressor stops itself before it is damaged.',
      'The product buffer tank fills, so upgrading has to stop.',
      'The gas holder fills in a few hours, then the flare burns the gas.',
    ],
    alarm: 'Compressor gas too hot, then compressor tripped.',
    response: 'Repair the cooling fan first, then restart.',
    actions: {
      'fix-cooler-restart': { label: 'Repair the fan, then restart', why: 'Correct. The gas is cooled between stages again, so the compressor can run safely.' },
      'cut-feed': cutFeed('Helps only slowly. The digesters keep making gas from what they have already been fed.'),
      'restart-now': { label: 'Restart straight away', why: 'Does not help. The fan is still broken, so it overheats and trips again.' },
      'feed-more': feedMore('Makes it worse. More gas would only be burned in the flare.'),
    },
  },
  'gas-leak': {
    name: 'Gas leak',
    cause: 'A pipe joint after the biogas blower has started to leak.',
    effects: [
      'Biogas collects in the air near the blower.',
      'The gas detector gives a warning at 20% of the level that could explode (LEL).',
      'At 40% the plant shuts itself down. Gas valves close and machines stop.',
      'With the pipe closed off the leak stops. The gas holder fills and the flare burns the gas.',
    ],
    alarm: 'Gas detected in the air (20% LEL), then emergency shutdown (40% LEL).',
    response: 'Press emergency stop and keep everyone away. Repair the joint only when the air is clear, then reset.',
    actions: {
      'press-stop': { label: 'Press emergency stop', why: 'Helps. It cuts off the gas at once, so the leak fades. The joint still has to be repaired.' },
      'repair-then-reset': { label: 'Repair the joint, then reset', why: 'Correct, once the gas is cut off and the detector is clear. Before that nobody may go near.' },
      'reset-and-go-on': { label: 'Reset and carry on', why: 'Wrong. The joint still leaks, so gas builds up again.' },
      'go-and-look': { label: 'Walk over and look for the leak', why: 'Dangerous. Biogas can explode, and hydrogen sulphide is poisonous. Cut off the gas first and wait for clear air.' },
    },
  },
};
/** Shown when an action was not possible at that moment */
export const REFUSED_TEXT = 'Not possible yet. For a leak, first cut off the gas and wait until the detector is clear.';
