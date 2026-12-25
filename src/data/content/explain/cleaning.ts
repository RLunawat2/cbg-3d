/** Learner explanations for the gas cleaning section. Text only; numbers come from design.ts and balance.ts. */
import { BALANCE, DESIGN_FLOWS } from '../../balance';
import { d } from '../../design';
import type { ExplanationSet } from './types';

const H2S = 'hydrogen sulphide (H2S)';
const PPM = 'parts per million (ppm)';
const MBAR = 'mbar (thousandths of a bar; one bar is about normal air pressure)';
const VPSA = 'VPSA (vacuum pressure swing adsorption)';
const CBG = 'CBG (compressed biogas)';

const to10 = (x: number) => Math.round(x / 10) * 10;
const rawPpm = to10(d('rawH2S') * 1e6);
/** H2S caught by the carbon on a normal day, kg, and how long the bed lasts */
const carbonKgPerDay = (BALANCE.rawToUpgrading * (d('scrubberOutH2S') - d('carbonOutH2S')) * d('densityH2S')) / 1e6;
const carbonMonths = Math.round(d('carbonCapacity') / carbonKgPerDay / (365 / 12));
/** How much faster the carbon would fill without the scrubber */
const fasterWithoutScrubber = to10((rawPpm - d('carbonOutH2S')) / (d('scrubberOutH2S') - d('carbonOutH2S')));

export const cleaning: ExplanationSet = {
  'xv-gas-main': {
    purpose: 'Cuts the gas holder off from the rest of the plant in an emergency. It is the first valve in the gas main after the holder.',
    likeThis: 'Like a door with a strong spring: someone has to hold it open, and it shuts when they let go.',
    steps: [
      'On a normal day the actuator on top holds the valve open against a strong spring.',
      'An emergency stop, or a very high gas detector reading, takes the holding force away.',
      'The spring turns the ball shut. The blower, the boiler and the upgrading unit get no more gas.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The steel housing bolted into the gas main.' },
      { key: 'ball', name: 'Ball with a hole', does: 'Lets gas through when the hole lines up with the pipe. A quarter turn blocks it.' },
      { key: 'actuator', name: 'Spring actuator', does: 'Holds the valve open and lets the spring close it when the signal stops.' },
      { key: 'position-indicator', name: 'Position indicator', does: 'Shows from outside whether the valve is open or shut.' },
    ],
    failures: [
      { name: 'Does not close fully', sign: 'The flow meter after it still shows gas during a shutdown.', cause: 'Dirt or sulphur is caught between the ball and its seat.', action: 'Treat the pipe as still full of flowing gas and keep people away. Trained staff repair and test the valve before restart.' },
      { name: 'Closes with no emergency', sign: 'Gas flow drops to zero, but no detector shows gas.', cause: 'The signal or the power to the valve was lost. It is built to close when in doubt.', action: 'Find out why the signal was lost before opening it again.' },
    ],
    ifRemoved: `A broken pipe in the cleaning area would be fed by the whole gas holder, about ${(Math.round(BALANCE.holderVolume / 100) * 100).toLocaleString('en-GB')} m³ of biogas. Nobody could stop it from a safe distance.`,
    learnMore: [
      { title: 'Why the flare is not cut off as well', text: 'The pipe to the flare leaves the gas holder at another point, so this valve does not close it. That is on purpose. Bacteria keep making gas during a shutdown, and the holder must still be able to send it to the flare.' },
    ],
  },

  'ft-raw-gas': {
    purpose: 'Measures how much raw biogas leaves the gas holder. This gas feeds both the boiler and the upgrading unit.',
    steps: [
      'Two sound sensors sit on the pipe wall and send clicks to each other at a slant, too high for people to hear.',
      'Sound travels a little faster with the flow than against it.',
      'The meter works out the gas flow from that tiny difference in time and sends it to the control room.',
    ],
    parts: [
      { key: 'meter-body', name: 'Meter body', does: 'A smooth piece of pipe with nothing in the way of the wet gas.' },
      { key: 'sound-sensors', name: 'Sound sensors', does: 'Send and receive the sound pulses across the pipe.' },
      { key: 'display', name: 'Display', does: 'Shows the flow on the spot and passes it on by cable.' },
    ],
    failures: [
      { name: 'Reads wrong', sign: 'The number no longer matches the gas used by the boiler and upgrading together.', cause: 'Water drops or sulphur dust cover the sensors.', action: 'Have the sensors cleaned and compare the meter with the one before the VPSA (vacuum pressure swing adsorption) unit.' },
    ],
    ifRemoved: 'Operators would not see how much gas the plant draws from the holder. A slow blockage or a leak would stay hidden for longer.',
    learnMore: [
      { title: 'What is normal', text: `Gas flows here are counted in Nm³ (normal cubic metres: the space the gas would fill at 0 °C and normal air pressure). This makes flows at different pressures easy to compare. On a normal day about ${to10(DESIGN_FLOWS.rawGas.value)} Nm³ pass every hour. About ${to10(DESIGN_FLOWS.upgradingGas.value)} go to upgrading and about ${to10(DESIGN_FLOWS.boilerGas.value)} to the boiler.` },
    ],
  },

  'condensate-trap': {
    purpose: 'Catches the water that drops out of the raw gas on its way from the gas holder. This keeps water drops out of the blower, which comes next.',
    likeThis: 'Like a cold bathroom mirror: warm, damp air meets something cooler, and drops appear.',
    steps: [
      'Biogas leaves the digesters warm and full of water vapour, which is water in the form of an invisible gas.',
      `On its way here the gas cools to about ${d('trapTemp')} °C. Cooler gas can hold less vapour, so some of it turns into drops.`,
      'The gas enters low in this wide vessel and slows down. The drops are heavy and fall to the bottom.',
      'The gas turns upwards through a pad of fine wire. Droplets too small to fall hit the wires, join up and drip down.',
      'The gas leaves near the top and goes to the blower. The water drains to the condensate pit.',
    ],
    parts: [
      { key: 'shell', name: 'Vessel', does: 'Much wider than the pipe, so the gas slows down and lets go of its drops.' },
      { key: 'inlet-nozzle', name: 'Gas inlet', does: 'Brings in gas and water together from the gas main.' },
      { key: 'lid', name: 'Lid', does: 'Lifts off with the gas outlet, so that the mesh pad can be cleaned.' },
      { key: 'demister', name: 'Wire mesh pad', does: 'Catches the fine mist that would otherwise ride along with the gas.' },
      { key: 'water-pool', name: 'Water pool', does: 'Collects the drops at the bottom until they drain away.' },
      { key: 'sight-glass', name: 'Sight glass', does: 'A small window that shows how high the water stands.' },
      { key: 'drain-seal', name: 'Water seal', does: 'A U-shaped pipe that stays full of water. Water can leave, but gas cannot push through.' },
      { key: 'outlet-nozzle', name: 'Gas outlet', does: 'Takes the gas from above the mesh pad to the blower.' },
    ],
    flowNote: 'Gas and water come in together and leave by separate ways.',
    failures: [
      { name: 'Drain blocked', sign: 'Water climbs in the sight glass, and the blower starts to sound rough.', cause: 'Dirt or sulphur sludge has plugged the drain.', action: 'Trained staff shut off the gas, test the air and clear the drain.' },
      { name: 'Water seal dried out', sign: 'A smell of rotten eggs near the trap or the pit.', cause: 'The U-shaped pipe has lost its water, so gas escapes through the drain.', action: 'Keep people away and stop the gas. The seal must be full again before a restart.' },
    ],
    ifRemoved: 'Water drops would hit the fast-turning lobes of the blower and wear them out. Water would also collect in low parts of the pipes until it blocked the gas.',
    learnMore: [
      { title: 'Why raw biogas is so wet', text: `The slurry in the digesters is mostly water at about ${d('digesterTemp')} °C. Gas that bubbles up through it takes along as much vapour as it can hold. The trap and the gas cooler together remove roughly ${to10(BALANCE.condensate)} kg of water every day.` },
      { title: 'How a little water holds back gas', text: `The gas here pushes only about ${d('gasHolderPressure')} ${MBAR} harder than the air outside. A column of water about ${d('gasHolderPressure')} cm high balances that push. A U-shaped pipe a little deeper than this keeps the gas in.` },
    ],
  },

  'biogas-blower': {
    purpose: 'Pushes the gas through the scrubber, the gas cooler and the carbon filter. The gas holder has almost no pressure of its own, so the gas needs this push.',
    likeThis: 'Like a revolving door: it carries people through in pockets and lets hardly any draught back.',
    steps: [
      'An electric motor on top turns the upper shaft through a belt. Gears at the far end make the lower shaft turn the other way. Each shaft carries a lobe shaped like a figure eight.',
      'As the lobes turn, a pocket opens at the inlet and gas from the condensate trap flows in.',
      'The pocket carries the gas around the inside of the casing. The lobes almost touch, so very little gas slips back.',
      `At the outlet the gas is pushed into the pipe. Its pressure, counted from that of the outside air, rises from about ${d('gasHolderPressure')} to about ${d('blowerPressure')} ${MBAR}.`,
      'The gas passes a non-return valve and a pressure meter, then enters the scrubber.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Gives the turning force. Its housing is built so that a spark inside cannot light gas outside.' },
      { key: 'coupling', name: 'Belt drive', does: 'A belt behind a yellow guard carries the turning force of the motor down to the upper shaft.' },
      { key: 'lobes', name: 'Two lobes', does: 'Turn in opposite directions and carry pockets of gas from inlet to outlet.' },
      { key: 'timing-gears', name: 'Timing gears', does: 'Keep the two lobes in step, so that they never touch.' },
      { key: 'casing', name: 'Casing', does: 'Fits closely around the lobes and forms the outer wall of each pocket.' },
      { key: 'shaft-seals', name: 'Shaft seals', does: 'Stop gas from creeping out where the shafts leave the casing.' },
      { key: 'inlet-nozzle', name: 'Inlet', does: 'Brings gas from the condensate trap.' },
      { key: 'outlet-nozzle', name: 'Outlet', does: 'Sends gas at higher pressure towards the scrubber.' },
    ],
    failures: [
      { name: 'Leak at a joint after the blower', sign: 'The gas detector in the cleaning area gives an alarm.', cause: 'From here on the gas is under pressure, so a loose joint or a worn seal lets it out.', action: 'Press emergency stop and keep everyone away. Trained people repair the joint only when the air is clear.' },
      { name: 'Blower stops', sign: 'The raw gas meter shows no flow, and the gas holder slowly fills.', cause: 'The motor has failed, or the control system stopped the blower because the holder was almost empty.', action: 'Check the holder level and the motor before restarting. If the holder fills up, the flare burns the surplus.' },
      { name: 'Worn lobes', sign: 'The outlet pressure falls and the casing runs hotter than usual.', cause: 'Water drops or dirt have widened the gap between the lobes, so gas slips back.', action: 'Check that the condensate trap drains well, then have the blower overhauled.' },
    ],
    ifRemoved: `Gas would stay in the gas holder. With no gas for upgrading, no ${CBG} would be made. The boiler would also go out, and the digesters would slowly cool.`,
    learnMore: [
      { title: 'Why it stops when the holder is nearly empty', text: `A blower keeps pulling even when little gas is left. It could suck the holder flat and draw in air, and air mixed with biogas can explode. In this model the blower stops when the holder is less than ${Math.round(d('blowerStopLevel') * 100)}% full.` },
      { title: 'Blower or compressor?', text: 'Both raise the pressure of a gas. A blower moves a lot of gas with a small rise in pressure. A compressor gives a large rise and needs much more electricity. The cleaning steps only need enough push to overcome friction, so a blower is the right choice here.' },
    ],
  },

  'nrv-blower': {
    purpose: 'Lets gas flow only one way, from the blower to the scrubber.',
    likeThis: 'Like a cat flap that opens in one direction only.',
    steps: [
      'While the blower runs, the moving gas pushes a hinged flap open.',
      'When the blower stops, the gas in the scrubber is at a higher pressure than the gas before the blower. It tries to flow back.',
      'That backward push swings the flap onto its seat and shuts the way.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing, with an arrow that shows the allowed direction.' },
      { key: 'flap', name: 'Flap', does: 'Swings open with the flow and shuts against it.' },
      { key: 'hinge', name: 'Hinge', does: 'Lets the flap swing freely.' },
      { key: 'seat', name: 'Seat', does: 'The ring the flap closes against.' },
    ],
    failures: [
      { name: 'Flap stuck open', sign: 'The blower turns backwards for a while after it stops.', cause: 'Sulphur dust or sludge has jammed the hinge.', action: 'Trained staff shut off the gas, then clean or replace the valve.' },
    ],
    ifRemoved: 'Every time the blower stopped, gas under pressure would rush back and spin it the wrong way. That can ruin its lobes and gears.',
    learnMore: [],
  },

  'pt-blower': {
    purpose: 'Shows the gas pressure just after the blower, the highest pressure in the cleaning section.',
    steps: [
      'A thin side pipe leads gas from the main pipe to the meter.',
      'The gas presses on a thin metal disc, which bends very slightly. A sensor turns the bending into an electrical signal.',
      `The control room sees about ${d('blowerPressure')} ${MBAR} while the blower runs, and zero when it stands still.`,
    ],
    parts: [
      { key: 'pressure-tap', name: 'Side pipe', does: 'Connects the meter to the gas pipe.' },
      { key: 'small-valve', name: 'Small shut-off valve', does: 'Lets staff take the meter off without stopping the plant.' },
      { key: 'sensor-head', name: 'Sensor head', does: 'Holds the metal disc and sends the signal.' },
    ],
    failures: [
      { name: 'Frozen reading', sign: 'The number does not change, even when the blower stops.', cause: 'Water or sulphur has plugged the thin side pipe.', action: 'Have the side pipe cleaned and the meter tested.' },
    ],
    ifRemoved: 'Nobody would notice the scrubber slowly clogging up. The pressure would climb unseen until the blower overheated or a joint gave way.',
    learnMore: [
      { title: 'What a change can mean', text: 'If the pressure rises while the flow falls, something after the blower is blocking the gas, such as sulphur in the scrubber. If the pressure falls, the blower may be worn or gas may be escaping. One number rarely tells the whole story, so operators compare it with the flow.' },
    ],
  },

  'h2s-scrubber': {
    purpose: `Washes most of the ${H2S} out of the gas. H2S is poisonous, smells of rotten eggs and eats into damp steel.`,
    likeThis: 'Like a shower for gas: the water falls while the gas rises through it.',
    steps: [
      'Gas from the blower enters near the bottom. It rises through a deep layer of plastic rings called packing.',
      'A pump sprays washing liquid over the top. It runs down the rings as a thin film, so gas and liquid touch over a huge surface.',
      'H2S dissolves in the liquid far more easily than methane does. The methane stays in the gas. In the open tower, red specks stand for the H2S: the more there are, the more slip through.',
      'Bacteria live on the wet rings. They turn the dissolved H2S into sulphur, using the little oxygen that is in the gas.',
      'A mesh pad near the top holds back spray, so the gas leaves without drops.',
      `The gas leaves with about ${d('scrubberOutH2S')} ${PPM} of H2S instead of about ${rawPpm.toLocaleString('en-GB')}. A small part goes to the boiler and the rest to the gas cooler.`,
    ],
    parts: [
      { key: 'shell', name: 'Tower', does: 'A tall plastic or coated vessel that H2S cannot corrode.' },
      { key: 'gas-inlet', name: 'Gas inlet', does: 'Brings in gas below the packing, so that it has to rise through all of it.' },
      { key: 'packing', name: 'Packing', does: 'Thousands of open plastic rings that give liquid and bacteria a large surface.' },
      { key: 'packing-support', name: 'Support grid', does: 'Carries the packing and lets gas up and liquid down.' },
      { key: 'spray-nozzle', name: 'Spray nozzle', does: 'Spreads the washing liquid evenly over the packing.' },
      { key: 'demister', name: 'Mesh pad', does: 'Catches drops that the gas would carry away.' },
      { key: 'sump', name: 'Liquid pool', does: 'Collects the liquid at the bottom, ready to be pumped up again.' },
      { key: 'circulation-pipe', name: 'Riser pipe', does: 'Takes liquid from the circulation pump up to the spray.' },
      { key: 'boiler-branch', name: 'Branch to the boiler', does: 'Takes scrubbed gas to the boiler as fuel.' },
    ],
    flowNote: 'A real scrubber also needs fresh water and a drain for used liquid. This model leaves those small pipes out.',
    failures: [
      { name: 'Packing clogged', sign: 'The pressure after the blower rises, and less gas gets through.', cause: 'Yellow sulphur and slime have built up on the rings.', action: 'Plan a stop so that trained staff can flush or replace the packing.' },
      { name: 'More H2S than it can wash out', sign: 'H2S after the scrubber climbs, and the carbon filter fills faster.', cause: 'The feed contains more sulphur, or too much gas is pushed through the tower.', action: 'Check the feed and the dosing air. Send less gas through if needed.' },
      { name: 'Washing liquid stops', sign: 'The packing dries out and H2S after the tower jumps.', cause: 'The circulation pump has failed, or the spray nozzle is blocked.', action: 'Restore the liquid flow. Nobody opens the tower to look, because the gas inside can kill.' },
    ],
    ifRemoved: `All the H2S would go straight to the carbon filter, which would fill up roughly ${fasterWithoutScrubber} times faster. The boiler would burn gas full of H2S and rust from the inside.`,
    learnMore: [
      { title: 'Why H2S is so dangerous', text: `In tiny amounts it smells of rotten eggs. At higher levels it numbs the sense of smell, so people think it has gone. At very high levels it can knock a person out after a few breaths and stop their breathing. People who work near biogas wear a small detector that warns at about ${d('h2sPersonalAlarm')} ppm.` },
      { title: 'Help from a little air', text: 'A small blower adds air to the primary digester. The oxygen lets bacteria there remove part of the H2S before the gas even leaves the tank. The amount is kept small, because the nitrogen in the air stays in the product and too much air in biogas could make it explosive.' },
      { title: 'Why two cleaning steps', text: 'Washing is a cheap way to remove a lot of H2S, but it cannot catch the last traces. Carbon catches traces very well, but it fills up and has to be replaced. So the scrubber does the heavy work and the carbon filter finishes the job.' },
    ],
  },

  'scrubber-pump': {
    purpose: 'Lifts the washing liquid from the bottom of the scrubber back up to its spray nozzle, over and over again.',
    steps: [
      'Liquid that has run down through the packing collects at the bottom of the tower.',
      'Inside the pump a spinning wheel with curved blades throws the liquid outwards, which gives it pressure.',
      'The pressure lifts the liquid up the riser pipe to the spray, and it starts its way down again.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Turns the wheel inside the pump.' },
      { key: 'impeller', name: 'Impeller', does: 'The spinning wheel that throws the liquid outwards.' },
      { key: 'casing', name: 'Pump casing', does: 'Collects the fast liquid and guides it into the riser pipe.' },
      { key: 'shaft-seal', name: 'Shaft seal', does: 'Keeps liquid from leaking out along the shaft.' },
    ],
    failures: [
      { name: 'Pump stops or runs dry', sign: `More ${H2S} is measured after the scrubber, and the packing dries out.`, cause: 'The motor has failed, or sulphur sludge blocks the way to the pump.', action: 'Trained staff clear the blockage or start a spare pump. Until then the carbon filter has to catch far more.' },
    ],
    ifRemoved: 'The packing would dry out and its bacteria would die. Gas would still flow through the tower, but almost unwashed.',
    learnMore: [],
  },

  'gas-cooler': {
    purpose: `Cools the gas to about ${d('chilledGasTemp')} °C so that most of its water turns into drops and drains away. The carbon filter and the ${VPSA} beads further on work badly when they get wet.`,
    likeThis: 'Like a cold drink can on a humid day: water from the air settles on its surface.',
    steps: [
      'Damp gas from the scrubber flows into a shell that is full of thin tubes.',
      `Cold water at about ${d('chilledWaterSupply')} °C runs inside the tubes. Gas and water never touch. Heat passes through the metal between them.`,
      'Plates called baffles make the gas zigzag, so that it meets the cold tubes again and again.',
      'As the gas cools it can hold less vapour. Water forms on the tubes, runs to the bottom and drains to the condensate pit.',
      `The gas leaves cold and much drier. The water has warmed to about ${d('chilledWaterReturn')} °C and goes back to the chiller.`,
    ],
    parts: [
      { key: 'shell', name: 'Shell', does: 'The outer drum that the gas flows through.' },
      { key: 'tube-bundle', name: 'Tube bundle', does: 'Many thin tubes that carry the cold water and give a large cold surface.' },
      { key: 'baffles', name: 'Baffles', does: 'Plates that send the gas back and forth across the tubes.' },
      { key: 'water-box', name: 'Water boxes', does: 'End chambers that spread the chilled water over all the tubes and collect it again.' },
      { key: 'water-nozzles', name: 'Chilled water connections', does: 'Join the cooler to the chiller.' },
      { key: 'drain', name: 'Drain', does: 'Lets the collected water out at the lowest point without letting gas out.' },
      { key: 'thermometer', name: 'Gas thermometer', does: 'Shows how cold the gas is when it leaves.' },
    ],
    failures: [
      { name: 'Gas leaves too warm', sign: 'The gas temperature climbs well above normal and an alarm comes on.', cause: 'The chiller cannot keep up, often because too much gas is sent through.', action: 'Send less gas to upgrading and check the chiller.' },
      { name: 'Leaking tube', sign: 'The chilled water circuit keeps losing water, while more water than usual runs from the drain.', cause: `Damp ${H2S} is acidic and has eaten through a tube.`, action: 'Stop the cooler and have trained staff close off or replace the tube.' },
    ],
    ifRemoved: 'Water would travel on with the gas. It would fill the pores of the carbon and cover the VPSA beads, so both would catch much less of what they are there for.',
    learnMore: [
      { title: 'Why cooling comes before the carbon', text: 'Activated carbon catches H2S inside tiny pores. If water fills the pores, H2S cannot get in. The cooler takes the water out first. The pipe to the filter then warms the gas a little, so no more drops form inside the carbon.' },
      { title: 'Why cooling comes before the VPSA', text: 'Many kinds of VPSA beads hold water even more tightly than carbon dioxide, and the usual vacuum does not remove it. The beads also hold more carbon dioxide when they are cool. So cold, dry gas keeps them working for years.' },
      { title: 'Colder than the water that leaves', text: `The gas leaves at about ${d('chilledGasTemp')} °C, yet the water goes back at about ${d('chilledWaterReturn')} °C. This works only because the water is led against the gas. The warmest gas meets the warmed-up water, and the coldest water meets the gas last.` },
    ],
  },

  chiller: {
    purpose: `Makes the cold water for the gas cooler. Outside air averages about ${d('ambientTemp')} °C at this site, which is far too warm to dry the gas.`,
    likeThis: 'Like a kitchen refrigerator that cools water instead of food.',
    steps: [
      `Water comes back from the gas cooler at about ${d('chilledWaterReturn')} °C and flows past the evaporator. Inside it, a special fluid called refrigerant boils at a low temperature and soaks up the heat.`,
      'A small compressor squeezes the refrigerant vapour. Squeezing makes it hotter than the outside air.',
      'Fans blow outside air over the condenser coil. The hot refrigerant gives its heat to the air and turns back into liquid.',
      'The liquid passes a very narrow valve. Its pressure drops suddenly, which makes it cold again.',
      `The water leaves at about ${d('chilledWaterSupply')} °C, and a pump sends it to the gas cooler.`,
    ],
    parts: [
      { key: 'evaporator', name: 'Evaporator', does: 'Where the boiling refrigerant takes heat out of the water.' },
      { key: 'refrigerant-compressor', name: 'Refrigerant compressor', does: 'Squeezes the refrigerant vapour and keeps it moving round.' },
      { key: 'condenser-coil', name: 'Condenser coil', does: 'Finned tubes where the refrigerant gives its heat to the air.' },
      { key: 'fans', name: 'Fans', does: 'Pull outside air through the condenser coil.' },
      { key: 'expansion-valve', name: 'Expansion valve', does: 'The narrow opening where the refrigerant turns cold.' },
      { key: 'water-pump', name: 'Water pump', does: 'Keeps the chilled water moving between chiller and gas cooler.' },
      { key: 'cabinet', name: 'Cabinet', does: 'Protects the machinery and guides the air.' },
    ],
    failures: [
      { name: 'Dirty condenser coil', sign: 'The chiller runs without a break, but the water gets warmer.', cause: 'Dust and grass fibre block the fins, so the heat cannot get out.', action: 'Have the fins cleaned, and keep feed dust away from the fans.' },
      { name: 'More heat than it can remove', sign: 'The gas leaves the gas cooler too warm.', cause: 'More gas than planned is being cooled.', action: 'Reduce the gas flow until the temperature is back to normal.' },
      { name: 'Refrigerant lost', sign: 'The machine runs but hardly cools.', cause: 'The closed refrigerant circuit has a small leak.', action: 'A refrigeration specialist finds the leak, repairs it and refills the circuit.' },
    ],
    ifRemoved: `The gas cooler would have no cold water. Gas would stay at about ${d('trapTemp')} °C and carry its water on into the carbon filter.`,
    learnMore: [
      { title: 'It moves heat, it does not make cold', text: 'A chiller takes heat out of the water and throws it into the outside air. Heat does not flow from cold to warm by itself, so electricity has to drive it. The air that leaves the fans carries both the heat from the water and the heat from the electricity used.' },
      { title: 'Where most of the cooling goes', text: 'More than half of the cooling is not used to make the gas colder. It is used to turn water vapour into liquid water, which gives off a lot of heat. That is why very wet gas is harder to cool than dry gas.' },
    ],
  },

  'condensate-pit': {
    purpose: 'Collects the water that drains from the condensate trap and the gas cooler, and passes it on to the digestate liquid tank.',
    steps: [
      'One drain pipe arrives from the trap and another from the gas cooler.',
      'Water collects under the cover until a float switches on a small pump.',
      'The pump sends it to the digestate liquid tank at the back of the site. There it helps to thin new feed or leaves as liquid manure.',
    ],
    parts: [
      { key: 'cover', name: 'Cover', does: 'Keeps people, rain and leaves out.' },
      { key: 'inlet-pipes', name: 'Two drain pipes', does: 'Bring water from the trap and from the gas cooler.' },
      { key: 'float-switch', name: 'Float switch', does: 'Rises with the water and starts the pump.' },
      { key: 'sump-pump', name: 'Small pump', does: 'Empties the pit into the long pipe to the liquid tank.' },
    ],
    failures: [
      { name: 'Pump does not start', sign: 'The pit is full, and water stands in the trap and the cooler.', cause: 'The float is stuck or dirt blocks the pump.', action: 'Trained staff test the air first, because poisonous gas can collect here. Then they repair the pump.' },
    ],
    ifRemoved: 'The drains would have nowhere to go. Water would back up into the trap and the cooler, and the gas would pick it up again.',
    learnMore: [
      { title: 'Why a pit can be deadly', text: `Carbon dioxide and ${H2S} are heavier than air, so they settle in low places. A person who leans or climbs in can pass out within moments, and so can the person who tries to help. In real plants only trained teams with gas detectors and rescue equipment enter a pit.` },
    ],
  },

  'carbon-filter': {
    purpose: `Catches the last traces of ${H2S} that the scrubber leaves behind. It brings them down from about ${d('scrubberOutH2S')} to about ${d('carbonOutH2S')} ${PPM}.`,
    likeThis: 'Like a sponge with millions of tiny holes that soaks up one thing and lets the rest pass.',
    steps: [
      'Cool, dry gas from the gas cooler enters at the top.',
      'It flows down through a deep bed of black carbon grains. Each grain is full of pores too small to see.',
      'H2S is caught in the pores and turns into solid sulphur there. Methane and carbon dioxide pass by.',
      'The grains near the inlet fill up first. The used-up zone, drawn pale here, slowly moves down. When the first vessel is used up, the second one still catches the H2S.',
      'Clean gas leaves at the bottom of the second vessel. An H2S analyser checks it before it reaches the feed compressor.',
    ],
    parts: [
      { key: 'shell', name: 'Vessel', does: 'There are two, one after the other. They hold the carbon and keep air out.' },
      { key: 'inlet-nozzle', name: 'Gas inlet', does: 'Brings the gas in above the bed.' },
      { key: 'gas-distributor', name: 'Spreader plate', does: 'Spreads the gas so that it uses the whole bed, not just the middle.' },
      { key: 'bed', name: 'Carbon bed', does: 'Grains of specially treated carbon that catch the H2S.' },
      { key: 'support-grid', name: 'Support grid', does: 'Carries the bed and lets gas out below.' },
      { key: 'fill-hatch', name: 'Filling hatch', does: 'Fresh carbon goes in here.' },
      { key: 'emptying-hatch', name: 'Emptying hatch', does: 'Used carbon comes out here.' },
      { key: 'outlet-nozzle', name: 'Gas outlet', does: 'Leads clean gas to the feed compressor.' },
    ],
    failures: [
      { name: 'Carbon full', sign: `The analyser after the filter climbs, and at ${d('carbonH2SAlarm')} ppm an alarm sounds.`, cause: 'The pores are used up. Every bed reaches this point sooner or later.', action: 'Stop upgrading for a few hours while a trained crew puts in fresh carbon.' },
      { name: 'Wet carbon', sign: 'H2S gets through months earlier than planned.', cause: 'The gas cooler did not work well, and water has filled the pores.', action: 'Repair the cooling first. Fresh carbon would otherwise get wet as well.' },
      { name: 'Bed heats up', sign: 'The vessel feels warm, or its thermometer climbs.', cause: 'Air has got in. Its oxygen reacts with the carbon and the sulphur, which gives off heat.', action: 'Shut off the gas and call specialists. The vessel stays closed, because more air would feed the heat.' },
    ],
    ifRemoved: `About ${d('scrubberOutH2S')} ppm of H2S would reach the compressor and the beads that separate the gas. Some would end up in the product, and the gas analyser would reject it.`,
    learnMore: [
      { title: 'How long the carbon lasts', text: `In this model the bed can hold about ${d('carbonCapacity')} kg of H2S. On a normal day it catches about ${carbonKgPerDay.toFixed(1)} kg, so it lasts roughly ${carbonMonths} months. More sulphur in the feed or a weak scrubber shortens that time.` },
      { title: 'Why it cannot be refreshed on site', text: 'The beads in the VPSA (vacuum pressure swing adsorption) vessels hold carbon dioxide loosely, so a drop in pressure sets it free. Here the H2S has become solid sulphur inside the pores. Vacuum cannot pull that out, so the carbon has to be replaced.' },
      { title: 'A hidden danger of used carbon', text: 'Damp activated carbon takes oxygen out of the air around it. The air in an opened vessel can look normal and still be impossible to breathe. This is one reason why only trained crews change the carbon.' },
    ],
  },

  'at-h2s': {
    purpose: `Checks the gas for ${H2S} after the carbon filter. It gives the first warning that the carbon is nearly full.`,
    steps: [
      'A thin tube takes a small, steady sample of gas from the pipe.',
      'In the sensor, H2S takes part in a chemical reaction that gives a tiny electric current. More H2S means more current.',
      `On a normal day it shows about ${d('carbonOutH2S')} ${PPM}. At ${d('carbonH2SAlarm')} ppm it raises an alarm.`,
    ],
    parts: [
      { key: 'sample-tube', name: 'Sample tube', does: 'Leads a little gas from the pipe to the sensor.' },
      { key: 'sensor-cell', name: 'Sensor cell', does: 'Turns the amount of H2S into an electrical signal.' },
      { key: 'display', name: 'Display', does: 'Shows the reading and sends it to the control room.' },
    ],
    failures: [
      { name: 'Tired sensor', sign: 'The reading never moves, although the carbon is getting old.', cause: 'Chemical sensor cells lose their strength with age.', action: 'Test it with gas of a known content, and replace the cell if it reads low.' },
    ],
    ifRemoved: 'The carbon could fill up without anyone knowing. The first sign would be rejected product gas, or rust in the machines that follow.',
    learnMore: [
      { title: 'A warning with time to act', text: 'The alarm is set below the point where the product would fail its quality check. That leaves time to order fresh carbon and plan the stop, instead of being surprised by it.' },
    ],
  },
};
