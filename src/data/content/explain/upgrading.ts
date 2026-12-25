/** Learner explanations for the upgrading section. Text only; numbers come from design.ts and balance.ts. */
import { BALANCE, DESIGN_FLOWS } from '../../balance';
import { d } from '../../design';
import { getConnection } from '../../equipment';
import type { ExplanationSet } from './types';

const VPSA = 'VPSA (vacuum pressure swing adsorption)';
const BAR = 'bar (one bar is about normal air pressure)';
const NM3 = 'Nm³ (normal cubic metres: the space gas fills at 0 °C and normal air pressure)';
const H2S = 'hydrogen sulphide (H2S)';

const to10 = (x: number) => Math.round(x / 10) * 10;
const pct = (share: number) => Math.round(share * 100);
/** Length of one of the four equal steps, minutes */
const stepMinutes = d('vpsaCycle') / d('vpsaVessels');
const roundsPerDay = Math.round((24 * 60) / d('vpsaCycle'));
const beadTonnes = ((Math.PI / 4) * d('vpsaVesselDiameter') ** 2 * d('vpsaBedDepth') * d('adsorbentDensity')) / 1000;
const offGasCH4 = pct(BALANCE.offGasCH4Fraction);
const offGasCO2 = pct(BALANCE.offGas.CO2 / d('densityCO2') / BALANCE.offGas.nm3);
const vacuumSwell = Math.round(1 / d('vpsaVacuum'));
/** The vacuum as a gauge shows it, bar(g), and the same without its sign */
const below = Math.round((1.013 - d('vpsaVacuum')) * 10) / 10;
const VACUUM = `about −${below} ${BAR}, as a gauge shows it. Zero is the outside air, and −1 would be completely empty`;

/** The visible pieces are the same in all four vessels, so the 3D model can share them. */
const vesselParts = (bed: string, bottom: string, top: string, gauge: string) => [
  { key: 'shell', name: 'Steel vessel', does: 'A round, strong wall that withstands both high pressure and vacuum, many times a day. The coloured strip on it is only there in this model: purple shows how high the beads are full.' },
  { key: 'bed', name: 'Bed of beads', does: bed },
  { key: 'support-grid', name: 'Support grid', does: 'Carries the beads and spreads the gas that comes in from below.' },
  { key: 'top-screen', name: 'Top screen', does: 'Presses on the bed so that the beads cannot jump and rub against each other.' },
  { key: 'bottom-nozzle', name: 'Bottom connection', does: bottom },
  { key: 'top-nozzle', name: 'Top connection', does: top },
  { key: 'pressure-gauge', name: 'Pressure gauge', does: gauge },
];

export const upgrading: ExplanationSet = {
  'feed-compressor': {
    purpose: `Squeezes the clean gas to about ${d('vpsaPressure')} ${BAR} for the ${VPSA} vessels. The beads in those vessels grip carbon dioxide well only when the gas is under pressure.`,
    likeThis: 'Like a bicycle pump that never has to pause between strokes.',
    steps: [
      'Clean, cool gas arrives from the carbon filter and passes a fine filter that stops carbon dust.',
      'An electric motor turns two long screws that fit into each other.',
      'Gas is trapped in the grooves between the screws. As they turn, these pockets move along and shrink, which squeezes the gas.',
      'Oil is sprayed in between the screws. It seals the gaps and carries away heat, because squeezed gas gets hot.',
      'A separator takes the oil out again, and a cooler brings the gas temperature down.',
      'The gas passes a flow meter and an inlet valve on its way to the VPSA valve skid.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Turns the screws. It is one of the larger motors on the site.' },
      { key: 'coupling', name: 'Coupling', does: 'Joins the motor to the driven screw.' },
      { key: 'suction-filter', name: 'Inlet filter', does: 'Stops dust before it can scratch the screws.' },
      { key: 'screws', name: 'Two screws', does: 'Trap pockets of gas and squeeze them smaller and smaller.' },
      { key: 'casing', name: 'Casing', does: 'Fits tightly around the screws and holds the pressure.' },
      { key: 'oil-separator', name: 'Oil separator', does: 'Takes the oil out of the gas and returns it to the screws.' },
      { key: 'aftercooler', name: 'Gas and oil cooler', does: 'Gives the heat to the outside air.' },
      { key: 'base-frame', name: 'Base frame', does: 'Holds everything in line and softens vibration.' },
    ],
    failures: [
      { name: 'Stops because gas is short', sign: `Upgrading stops when the gas holder is less than ${pct(d('compressorStopLevel'))}% full.`, cause: 'More gas was sent to upgrading than the digesters make.', action: `Let the holder refill. Upgrading starts again by itself at ${pct(d('compressorStartLevel'))}%. Lower the gas flow a little so that it does not happen again.` },
      { name: 'Oil gets into the gas', sign: 'The oil level keeps dropping, and oil shows up in the pipe to the vessels.', cause: 'The filter inside the oil separator is worn out.', action: 'Stop and have it replaced soon. Oil that coats the beads stays there for good.' },
      { name: 'Runs too hot', sign: 'The gas temperature after the compressor climbs, and the machine stops itself.', cause: 'The cooler is dirty or there is too little oil.', action: 'Find and remove the cause before restarting.' },
    ],
    ifRemoved: 'Gas would reach the beads with only the gentle push of the biogas blower. At such a low pressure they grip far less carbon dioxide, and the product would be too poor to sell.',
    learnMore: [
      { title: 'Why not squeeze harder?', text: `More pressure lets the beads hold more carbon dioxide. But each time a vessel is emptied, the gas between its beads is lost, and there is more of it at higher pressure. More pressure also takes more electricity. About ${d('vpsaPressure')} bar is the middle way chosen for this model.` },
      { title: 'Why it comes after the carbon filter', text: `The gas is cleaned before it is squeezed, not after. Damp ${H2S} would corrode the screws and spoil the oil, and squeezing makes this worse.` },
      { title: 'Electricity for upgrading', text: `Upgrading needs about ${d('vpsaSpecificPower')} kilowatt-hours (the unit on an electricity bill) for every ${NM3} of raw gas. On a normal day that is about ${Math.round(BALANCE.vpsaPowerKW)} kilowatts, all day long. Most of it drives this compressor and the vacuum pump.` },
    ],
  },

  'psv-feed-compressor': {
    purpose: 'Protects the feed compressor and the pipe after it from too much pressure. It needs no electricity, no signal and no person.',
    steps: [
      'A strong spring presses a metal disc onto an opening on top of the compressor.',
      'The screws keep pushing gas forward even if a valve further on is shut, so the pressure can climb within seconds.',
      'When the gas pushes harder than the spring, the disc lifts and gas escapes upwards. The spring shuts it again when the pressure has dropped.',
    ],
    parts: [
      { key: 'spring', name: 'Spring', does: 'Sets the pressure at which the valve opens.' },
      { key: 'disc', name: 'Disc', does: 'Closes the opening and lifts when the pressure is too high.' },
      { key: 'seat', name: 'Seat', does: 'The smooth ring under the disc that makes it gas-tight.' },
      { key: 'vent-outlet', name: 'Outlet', does: 'Points the escaping gas up and away from people.' },
    ],
    failures: [
      { name: 'Leaks a little all the time', sign: 'A steady hiss, or a gas detector that no longer reads zero.', cause: 'Dirt under the disc keeps it from closing fully.', action: 'Treat it as a gas leak. Stop the compressor and have the valve cleaned and tested.' },
    ],
    ifRemoved: 'If the inlet valve after the compressor were closed by mistake, the screws would keep pushing gas into a closed pipe until something burst.',
    learnMore: [
      { title: 'Why a spring and not a computer', text: 'The control system also watches the pressure and stops the compressor. But a computer can lose power, and a sensor can fail. A spring works without either, so it is kept as the last line of defence.' },
    ],
  },

  'ft-upgrading': {
    purpose: `Measures the compressed gas on its way to the ${VPSA} vessels, so that they never get more than their beads can handle.`,
    steps: [
      'A small bar stands across the pipe. Gas that flows past it swirls away to the left and right in turn, like wind behind a flagpole.',
      'A sensor counts the swirls. Faster gas makes more of them.',
      'The control system uses the number to send more gas when the gas holder is full and less when it runs low.',
    ],
    parts: [
      { key: 'meter-body', name: 'Meter body', does: 'A short piece of pipe that holds the bar and the sensor.' },
      { key: 'bluff-bar', name: 'Bar', does: 'Makes the gas swirl.' },
      { key: 'swirl-sensor', name: 'Swirl sensor', does: 'Feels each swirl as a tiny push.' },
      { key: 'display', name: 'Display', does: 'Shows the flow and sends it to the control room.' },
    ],
    failures: [
      { name: 'Reads too low', sign: 'It shows clearly less gas than the raw gas meter does, even after allowing for the boiler.', cause: 'Oil or dust sticks to the bar.', action: 'Have the bar cleaned and the meter checked. Until then the vessels may be getting too much gas.' },
    ],
    ifRemoved: 'The control system could not match the gas flow to the vessels. Too much gas would push carbon dioxide into the product with no hint of the reason.',
    learnMore: [
      { title: 'Where the gas goes from here', text: `About ${to10(DESIGN_FLOWS.upgradingGas.value)} ${NM3} pass every hour on a normal day. About ${to10(DESIGN_FLOWS.productGas.value)} leave the vessels as product and about ${to10(DESIGN_FLOWS.offGas.value)} as off-gas, which is mostly carbon dioxide.` },
    ],
  },

  'v-upgrading-inlet': {
    purpose: 'Closes the pipe between the feed compressor and the vessels, for repairs and in an emergency.',
    steps: [
      'On a normal day the valve is fully open. The hole in its ball lines up with the pipe.',
      'A quarter turn puts the solid side of the ball across the pipe, and the gas stops.',
      'An emergency shutdown closes it as well, so that no compressed gas can feed a leak in the upgrading area.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The strong housing in the compressed gas pipe.' },
      { key: 'ball', name: 'Ball with a hole', does: 'Opens or blocks the way with a quarter turn.' },
      { key: 'seat-rings', name: 'Seat rings', does: 'Press against the ball and make it gas-tight.' },
      { key: 'actuator', name: 'Actuator', does: 'Turns the ball when the control room or a shutdown asks for it.' },
    ],
    failures: [
      { name: 'Closed while the compressor runs', sign: 'The flow drops to zero and the pressure before the valve jumps.', cause: 'The valve was closed before the compressor was stopped.', action: 'Stop the compressor. Its safety valve gives protection in the meantime.' },
    ],
    ifRemoved: 'A leaking valve on the skid could not be repaired without first emptying the whole line back to the gas holder. In an emergency, compressed gas would keep flowing towards the leak.',
    learnMore: [],
  },

  'vpsa-valve-skid': {
    purpose: `Holds the fast valves that tell each ${VPSA} vessel what to do: clean gas, let its pressure down, be emptied by vacuum, or build its pressure up again.`,
    likeThis: 'Like railway points that send each train onto the right track at the right moment.',
    steps: [
      'Compressed gas enters the feed pipe at one end of the skid. A valve opens the way to the bottom of one vessel only.',
      'Clean gas comes back from the top of that vessel. A second valve lets it into the product pipe.',
      'At the same time, other valves let the pressure down in one vessel, join another to the vacuum pump, and build up the pressure in the last. The let-down gas and the vacuum have a pipe each.',
      `Every ${stepMinutes} minutes the controller sends short puffs of compressed air to the valves, and every vessel moves on to its next step.`,
      'A small switch on each valve reports where it really stands. If one is not where it should be, an alarm comes on.',
    ],
    parts: [
      { key: 'feed-header', name: 'Feed pipe', does: 'Shared pipe that brings compressed gas to all the feed valves.' },
      { key: 'product-header', name: 'Product pipe', does: 'Shared pipe that collects the cleaned gas near the top.' },
      { key: 'vacuum-header', name: 'Vacuum pipe', does: 'The wide shared pipe that leads to the vacuum pump.' },
      { key: 'let-down-header', name: 'Let-down pipe', does: 'Takes the gas of the vessel that lets its pressure down past the vacuum pump. If it shared the vacuum pipe, it would blow into the vessel that is under vacuum.' },
      { key: 'feed-valves', name: 'Feed valves', does: 'One per vessel. They let gas in at the bottom while the vessel is cleaning.' },
      { key: 'product-valves', name: 'Product valves', does: 'One per vessel. They let cleaned gas out at the top.' },
      { key: 'let-down-valves', name: 'Let-down valves', does: 'One per vessel. They release the pressure of a full vessel.' },
      { key: 'vacuum-valves', name: 'Vacuum valves', does: 'One per vessel. They connect it to the vacuum pump.' },
      { key: 'build-up-valves', name: 'Build-up valves', does: 'One per vessel. Small valves that let gas back in slowly.' },
      { key: 'actuators', name: 'Air cylinders', does: 'Turn compressed air into the push that moves each valve.' },
      { key: 'position-switches', name: 'Position switches', does: 'Tell the controller whether a valve is open or shut.' },
    ],
    failures: [
      { name: 'A vacuum valve sticks shut', sign: 'A VPSA valve alarm sounds. Soon after, the product fails its quality check.', cause: 'Bead dust has jammed the valve, or its air cylinder is worn.', action: 'Shut off that vessel, run on the other three with less gas, and have the valve repaired.' },
      { name: 'A closed valve lets gas through', sign: 'The methane in the off-gas slowly rises, or the product slowly gets poorer.', cause: 'Dust has scratched the seat of the valve.', action: 'Watch which vessel is in use when the reading jumps. Then replace the seat of that valve.' },
      { name: 'No compressed air', sign: 'All the valves stop moving at the same moment.', cause: 'The instrument air compressor has stopped, or its thin air pipe leaks.', action: 'Upgrading has to stop. Restore the air first, then restart the cycle.' },
    ],
    ifRemoved: 'Nothing would guide the gas from vessel to vessel. The first vessel would be full within minutes, and biogas would then pass straight through it unchanged.',
    learnMore: [
      { title: 'Who does what at the same time', text: 'While A cleans gas, B builds up pressure, C is emptied by vacuum and D lets its pressure down. Then everyone moves on. B cleans, C builds up, D is emptied and A lets down. After four such steps the round starts again. If one vessel is shut off, the other three share the round, and each cleans for a third of the time.' },
      { title: 'Why air moves the valves', text: 'Compressed air is quick and strong, and it cannot make a spark. The air stays in its own small cylinders and never mixes with the gas.' },
      { title: 'A hard life for a valve', text: `One round takes ${d('vpsaCycle')} minutes, so each valve opens and closes about ${roundsPerDay} times a day. Most shut-off valves in the plant do not move for weeks. That is why these are often the first to wear out.` },
    ],
  },

  'pt-vpsa': {
    purpose: 'Shows the pressure in whichever vessel is cleaning gas at the moment. How much carbon dioxide the beads can hold depends on this number.',
    steps: [
      'The meter sits on top of the valve skid, where the gas from all four vessels comes together.',
      'The gas bends a thin metal disc very slightly, and a sensor turns the bending into a signal.',
      `The controller compares the reading with the wanted ${d('vpsaPressure')} ${BAR}. If it differs, the control valve in the product pipe opens or closes a little.`,
    ],
    parts: [
      { key: 'pressure-tap', name: 'Pressure connection', does: 'Leads gas from the skid pipe to the meter.' },
      { key: 'sensor-head', name: 'Sensor head', does: 'Holds the thin disc and the electronics.' },
      { key: 'display', name: 'Display', does: 'Shows the pressure on the spot.' },
    ],
    failures: [
      { name: 'Shows more than the true pressure', sign: 'The number looks normal, but the product contains more carbon dioxide.', cause: 'The meter has drifted with age, so the real pressure is lower than shown.', action: 'Compare it with the gauges on the vessels and have it adjusted.' },
    ],
    ifRemoved: 'The controller would be blind. The pressure could sag without anyone knowing, and the first sign would be product that fails its quality check.',
    learnMore: [
      { title: 'What zero means on a pressure gauge', text: `All gauges here start counting at the pressure of the outside air. This is written bar(g), for gauge. Zero is the outside air, ${d('vpsaPressure')} is the pressure while cleaning, and a number below zero is vacuum. Engineers also count from completely empty space, which gives numbers about 1 higher. This model does not use that second way.` },
    ],
  },

  'vpsa-vessel-a': {
    purpose: `The first of four ${VPSA} vessels, and the one closest to the feed compressor. Its beads hold back carbon dioxide and let methane pass, which turns biogas into almost pure methane.`,
    likeThis: 'Like a bottle of fizzy drink: carbon dioxide stays put under pressure and escapes when you open the cap.',
    steps: [
      `Clean biogas at about ${d('vpsaPressure')} ${BAR} enters at the bottom and rises between the beads.`,
      'Under pressure, carbon dioxide sticks to the beads. Methane hardly sticks, so it leaves at the top as product.',
      `After ${stepMinutes} minutes the beads are nearly full. The valves pass the gas on to vessel B before carbon dioxide can slip through.`,
      'Vessel A lets its pressure down. Some of the carbon dioxide comes loose and leaves at the bottom.',
      `The vacuum pump then pulls the pressure down to ${VACUUM}. The beads let go of most of the rest.`,
      'Gas is let back in to raise the pressure. Vessel A is ready again when vessel D has finished its turn.',
    ],
    parts: vesselParts(
      `About ${beadTonnes.toFixed(0)} tonne of small, hard beads full of tiny pores. This is where the gases are separated.`,
      'Lets biogas in while cleaning, and carbon dioxide out while emptying.',
      'Lets methane out to the product pipe.',
      'Shows on the spot which step the vessel is in: high, falling, below zero or rising.',
    ),
    flowNote: 'Biogas comes in and carbon dioxide goes out through the same bottom pipe, but at different times.',
    failures: [
      { name: 'Wet beads', sign: 'Carbon dioxide slips through this vessel sooner than through the others.', cause: 'The gas cooler failed, and water now fills the pores.', action: 'Repair the cooling first. Then specialists dry or replace the beads.' },
      { name: 'Oil on the beads', sign: 'The vessel holds a little less carbon dioxide every week.', cause: 'The oil separator of the feed compressor is worn, so oil mist reaches the beads.', action: 'Replace the separator filter. Beads that are coated with oil have to be replaced as well.' },
    ],
    ifRemoved: 'The other three would have to share the round. Each would have less time to refresh its beads, so the unit could clean only about three-quarters of the gas.',
    learnMore: [
      { title: 'Why carbon dioxide sticks and methane does not', text: 'Molecules can cling to a surface. This is called adsorption. Carbon dioxide molecules are a little slimmer than methane molecules, and their electric charge is spread unevenly, so the pore walls pull on them much more. Under pressure more molecules crowd against the walls, and more of them stick.' },
      { title: 'What the beads are', text: `They are not a chemical that gets used up. Common choices are zeolite (a mineral full of tiny cages), silica gel and special carbon. The bed here is about ${d('vpsaBedDepth')} m deep in a vessel about ${d('vpsaVesselDiameter')} m wide.` },
      { title: 'What the name means', text: 'Adsorption is the sticking. Pressure swing means that the pressure goes up to catch the gas and down to release it. Vacuum means that the low end of the swing lies below the pressure of the outside air.' },
    ],
  },

  'vpsa-vessel-b': {
    purpose: `The second ${VPSA} vessel. It takes over the moment vessel A is full, so the flow of cleaned gas never stops.`,
    likeThis: 'Like the second runner in a relay race, who is already moving when the baton arrives.',
    steps: [
      `While vessel A cleans gas, B is slowly filled until it is at the same pressure, about ${d('vpsaPressure')} ${BAR}.`,
      'The valves switch the biogas from A to B. The pressures match, so the flow hardly notices the change.',
      'Carbon dioxide sticks to the lowest beads first. The band of full beads slowly climbs up the vessel, and only methane gets past it.',
      'Before the full band reaches the top, vessel C takes over.',
      'B then lets its pressure down, and after that the vacuum pump empties its beads. Now they are fresh for the next round.',
    ],
    parts: vesselParts(
      'Beads that fill with carbon dioxide from the bottom up, layer by layer.',
      'Lets in the biogas that vessel A can no longer take.',
      'Lets methane out during the cleaning turn.',
      'Shows the slow climb in pressure before B takes over from A.',
    ),
    failures: [
      { name: 'Not at full pressure in time', sign: 'The pressure on the valve skid dips each time B takes over.', cause: 'The small build-up valve opens too little, or another valve on B leaks.', action: 'Have the valves of B checked. A sudden jump in pressure lifts the beads and grinds them.' },
      { name: 'Carbon dioxide slips through at the end of the turn', sign: 'The product gets poorer for a short while before each change to C.', cause: 'More gas is coming in than the bed can handle in one turn.', action: 'Send less gas to upgrading, or raise the pressure a little so that the beads hold more.' },
    ],
    ifRemoved: 'Vessel C would have to take over straight after A. The other three could manage only with less gas, because each of them would clean more often and rest less.',
    learnMore: [
      { title: 'Why the pressure is built up slowly', text: 'If B were opened to full pressure in one go, gas would rush in like a gust of wind. It would lift the beads and rub them to dust. Slow filling protects them and also keeps the product pressure steady.' },
      { title: 'Why it switches before it is full', text: `The border between full and fresh beads is called the front. When the front reaches the top, carbon dioxide breaks through into the product. The controller therefore switches early. On a normal day only about ${pct(d('vpsaSpareCapacity'))}% of the capacity is used.` },
    ],
  },

  'vpsa-vessel-c': {
    purpose: `The third ${VPSA} vessel. It is under vacuum while vessel A cleans gas, so that its beads are empty again when its own turn comes.`,
    likeThis: 'Like wringing out a sponge so that it can soak up water again.',
    steps: [
      'C takes over from B. Biogas rises through the beads, carbon dioxide stays behind and methane leaves at the top.',
      'When D takes over, the bottom of C is opened. The pressure falls to about that of the outside air.',
      'At this pressure the beads would still keep a large part of their carbon dioxide. So the vacuum valve opens next.',
      `The vacuum pump pulls the pressure down to ${VACUUM}. With so little gas pressing on them, the beads let go.`,
      'Carbon dioxide streams out at the bottom as off-gas. Then the vacuum valve shuts, and the pressure is built up for the next turn.',
    ],
    parts: vesselParts(
      'Beads that must be emptied fully in every round. Whatever stays behind takes up space in the next one.',
      'The way out for carbon dioxide. During the vacuum step this pipe carries thin, fast gas.',
      'Stays shut while the vacuum pump works, so that product gas is not sucked back.',
      'Dips below zero during the vacuum step. If it does not, the vacuum valve is probably stuck.',
    ),
    failures: [
      { name: 'Vacuum valve stuck shut', sign: 'The carbon dioxide in the product jumps whenever C has its turn, and a valve alarm sounds.', cause: 'The vacuum valve of C on the skid does not open, so the beads stay full.', action: 'Shut off vessel C and run on three vessels with about three-quarters of the gas. Then have the valve repaired.' },
      { name: 'Vacuum not deep enough', sign: 'The gauge of C does not drop as low as those of the other vessels.', cause: 'Air is leaking in through a worn seal on this vessel.', action: 'Stop and find the leak. Air inside gas equipment is a fire danger, not only a loss of quality.' },
    ],
    ifRemoved: 'Three vessels would share the work of four. They could clean only about three-quarters of the gas, and the rest would end up in the flare.',
    learnMore: [
      { title: 'Why vacuum is worth its electricity', text: `How much carbon dioxide the beads hold depends on how hard the gas presses on them. Letting the pressure down to that of the outside air frees only part of it. Going on to −${below} bar(g) more than doubles what one vessel can catch per round in this model.` },
      { title: 'Why one stuck valve spoils everything', text: 'If C cannot empty its beads, gas passes through it almost unchanged during its turn. That poor gas mixes with the good gas from A, B and D in the buffer tank. The mixture fails the quality check, so none of it can be sold.' },
    ],
  },

  'vpsa-vessel-d': {
    purpose: `The last ${VPSA} vessel in the round, and the one closest to the product and vacuum pipes. When D is full, vessel A starts again.`,
    likeThis: 'Like four people who share a tiring job: one works while the other three recover.',
    steps: [
      'While vessel A cleans gas, D has just finished its turn. Its beads are full and it is still under pressure.',
      'A valve opens, and the pressure falls to about that of the outside air. The gas between the beads leaves first, and it still contains some methane. It goes past the vacuum pump straight to the off-gas line.',
      'While B cleans gas, the vacuum pump pulls the carbon dioxide out of the beads of D.',
      'While C cleans gas, the pressure in D is slowly built up again.',
      'Then it is the turn of D. Carbon dioxide sticks to its beads, methane flows on towards the buffer tank, and the round is complete.',
    ],
    parts: vesselParts(
      'Beads with narrow spaces between them. The gas in these spaces is lost each time the pressure is let down.',
      'Releases the pressure and the carbon dioxide after the turn is over.',
      'Lets methane out during the turn, and must shut tightly afterwards.',
      `Shows the quick fall from about ${d('vpsaPressure')} ${BAR} at the end of the turn.`,
    ),
    failures: [
      { name: 'Pressure let down too fast', sign: 'A loud rush of gas each time, and fine dust in the vacuum pump.', cause: 'The let-down valve opens too quickly, so the beads jump and grind each other.', action: 'Specialists slow the valve down and check how many beads are left.' },
      { name: 'Product valve does not shut tightly', sign: 'More methane shows up in the off-gas while D is being emptied.', cause: 'A worn valve lets product gas flow back into D, and the vacuum pump takes it away.', action: 'Have the valve seat replaced. Until then methane is lost in every round.' },
    ],
    ifRemoved: 'After C it would be A\'s turn again at once, with less time to refresh its beads. Less gas could be cleaned, and the surplus would burn in the flare.',
    learnMore: [
      { title: 'Where the lost methane goes', text: `The spaces between the beads are full of gas when the pressure is let down, and that gas goes out with the carbon dioxide. This is the main reason why about ${pct(d('methaneRecovery'))}% of the methane is kept, and not all of it. The share that is kept is called recovery.` },
      { title: 'A trick used in many real plants', text: 'A full vessel can first be joined to an empty one, so that they share their pressure. This is called pressure equalisation. It saves methane and electricity. This model leaves it out, so that the four steps stay easy to follow.' },
      { title: 'Why four vessels?', text: `Cleaning takes one step, and refreshing the beads takes three: let down, empty and build up. With ${d('vpsaVessels')} vessels, one is always cleaning while three are refreshed. The product therefore flows without a break.` },
    ],
  },

  'vacuum-pump': {
    purpose: `Sucks carbon dioxide out of the ${VPSA} vessels, one after the other, so that their beads can be used again.`,
    likeThis: 'Like a vacuum cleaner that pulls gas out of the beads instead of dust out of a carpet.',
    steps: [
      'The valve skid connects one vessel at a time to the wide suction pipe.',
      'Inside the pump two hook-shaped wheels turn close together without touching. They open a space, and gas flows into it.',
      'The space then shrinks and pushes the gas out on the other side.',
      `The pressure in the vessel sinks to ${VACUUM}. The beads can no longer hold their carbon dioxide.`,
      'Gas from a vessel that lets its pressure down needs no pump. It comes through a pipe of its own and joins behind the pump, at the silencer.',
      'The gas, now called off-gas, flows past a methane analyser to the off-gas stack.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Drives the pump all day, because one of the vessels is always being emptied.' },
      { key: 'coupling', name: 'Coupling', does: 'Joins the motor to the pump shaft.' },
      { key: 'claw-rotors', name: 'Hook-shaped wheels', does: 'Trap gas from the suction side and push it to the outlet.' },
      { key: 'timing-gears', name: 'Timing gears', does: 'Keep the two wheels exactly in step, so that they never touch.' },
      { key: 'casing', name: 'Casing', does: 'Fits closely around the wheels. Its cooling fins give off heat.' },
      { key: 'shaft-seals', name: 'Shaft seals', does: 'Keep outside air from being sucked in along the shafts.' },
      { key: 'inlet-nozzle', name: 'Suction inlet', does: 'The wide opening for the thin gas from the vessels.' },
      { key: 'outlet-silencer', name: 'Outlet silencer', does: 'Softens the pulsing noise of the gas that leaves, and the rush of the let-down gas that joins here.' },
    ],
    failures: [
      { name: 'Weak vacuum', sign: 'No vessel reaches its usual low pressure, and the product slowly gets poorer.', cause: 'The wheels are worn, or air is sucked in through a leak.', action: 'Search for leaks first, then have the pump overhauled.' },
      { name: 'Dust in the pump', sign: 'A scraping noise, and the motor uses more electricity than usual.', cause: 'Beads are breaking up, and their dust is carried along with the off-gas.', action: 'Stop and clean the pump. Then find out which vessel loses beads.' },
    ],
    ifRemoved: 'The beads would keep a large part of their carbon dioxide after every round. The vessels could then clean only a small part of the gas.',
    learnMore: [
      { title: 'Why the suction pipe is so wide', text: `At −${below} bar(g) gas takes up about ${vacuumSwell} times as much room as at normal air pressure. It needs a wide pipe to get through. The suction pipe here is ${getConnection('vpsa-vacuum').dn} mm wide, while the product pipe is only ${getConnection('vpsa-product').dn} mm.` },
      { title: 'Leaks work the other way round', text: 'In a pipe under pressure, a leak lets gas out. In a pipe under vacuum, it pulls air in, and you hear and smell nothing. Air mixed with methane can explode, so tightness matters just as much on this side.' },
    ],
  },

  'at-offgas': {
    purpose: `Measures how much methane leaves with the off-gas. This shows how well the ${VPSA} unit keeps the valuable part of the gas.`,
    steps: [
      'A small sample of off-gas flows through a chamber with a window at each end.',
      'Infrared light, which our eyes cannot see, shines through it. Methane swallows one certain kind of this light.',
      `The less light arrives, the more methane there is. About ${offGasCH4}% is normal here.`,
    ],
    parts: [
      { key: 'sample-tube', name: 'Sample tube', does: 'Leads a little off-gas through the chamber.' },
      { key: 'light-source', name: 'Infrared lamp', does: 'Shines invisible light through the gas.' },
      { key: 'light-sensor', name: 'Light sensor', does: 'Measures how much light arrives on the other side.' },
      { key: 'display', name: 'Display', does: 'Shows the methane content and passes it on.' },
    ],
    failures: [
      { name: 'Dirty windows', sign: 'The reading creeps up although nothing else in the plant has changed.', cause: 'Dust or moisture on the windows blocks light, which looks like more methane.', action: 'Have the windows cleaned and test the meter with gas of a known content.' },
    ],
    ifRemoved: 'Methane could be lost for weeks before anyone noticed. That means less gas to sell, and methane warms the climate far more than the same weight of carbon dioxide.',
    learnMore: [
      { title: 'From this reading to recovery', text: `Off-gas with about ${offGasCH4}% methane means that about ${pct(d('methaneRecovery'))}% of all the methane reached the product. If the reading doubles, roughly twice as much methane is being lost.` },
    ],
  },

  'offgas-stack': {
    purpose: 'Releases the carbon dioxide taken out of the gas high above the ground, where the wind mixes it with air.',
    steps: [
      'Off-gas arrives from two places: pulled out by the vacuum pump, and let down from a vessel under pressure. On the way an analyser checks how much methane is in the mixture.',
      'It rises through the tall pipe and leaves at the open top.',
      'The wind thins it out before it can sink to where people walk and breathe.',
    ],
    parts: [
      { key: 'stack-pipe', name: 'Tall pipe', does: 'Carries the off-gas well above head height.' },
      { key: 'outlet', name: 'Open top', does: 'Points straight up, so that the gas is thrown clear.' },
      { key: 'base-drain', name: 'Drain at the foot', does: 'Lets rainwater out.' },
    ],
    failures: [
      { name: 'Too much methane in the off-gas', sign: `The analyser before the stack shows clearly more than its normal ${offGasCH4}%.`, cause: 'A valve on the skid leaks, the pressure is set too high, or very little gas is being cleaned.', action: 'Look for the cause at the valve skid and its settings. The stack itself cannot put this right.' },
    ],
    ifRemoved: 'Carbon dioxide would come out at ground level. It is heavier than air, so it could gather in low places and take away the air that people need to breathe.',
    learnMore: [
      { title: 'Could this gas be used?', text: `It is about ${offGasCO2}% carbon dioxide, which is much too poor to burn. Some real plants clean it further and sell it, for example for drinks or dry ice. The carbon in it came from plants that took it out of the air not long ago.` },
    ],
  },

  'pcv-product': {
    purpose: 'Holds the product gas back just enough to keep the right pressure in the vessel that is cleaning.',
    likeThis: 'Like a thumb over the end of a garden hose: it keeps the pressure up behind it.',
    steps: [
      'Product gas from the valve skid has to pass this valve on its way to the buffer tank.',
      'If the pressure before the valve falls, the valve closes a little. If it rises, the valve opens a little.',
      `The vessel stays at about ${d('vpsaPressure')} ${BAR}, while the gas flows on into the buffer tank.`,
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the product pipe.' },
      { key: 'plug', name: 'Plug', does: 'Moves up and down to make the opening larger or smaller.' },
      { key: 'stem', name: 'Stem', does: 'Joins the plug to the actuator on top.' },
      { key: 'actuator', name: 'Actuator', does: 'Moves the plug by small amounts, many times an hour.' },
    ],
    failures: [
      { name: 'Opens too far', sign: 'The pressure on the skid sags, and more carbon dioxide shows up in the product.', cause: 'The plug is worn, or the valve gets a wrong signal.', action: 'Send less gas to upgrading, then have the valve and its signal checked.' },
      { name: 'Sticks and jumps', sign: 'The pressure on the skid swings up and down instead of staying steady.', cause: 'Dust or a dry seal holds the stem, until it breaks loose with a jerk.', action: 'Have the stem and its seal serviced.' },
    ],
    ifRemoved: 'Gas would rush into the buffer tank, and the pressure in the vessel would drop. Beads without enough pressure let carbon dioxide through.',
    learnMore: [],
  },

  'buffer-tank': {
    purpose: 'Evens out the flow and the quality of the cleaned gas. The vessels before it work in turns, but the dryer and the compressor after it need a steady stream.',
    likeThis: 'Like a water tank on a roof: it is filled in bursts, but the tap below always runs evenly.',
    steps: [
      'Biomethane, which is biogas with almost everything but the methane removed, flows in near the top.',
      'Each time the vessels change over, the flow and the quality wobble for a moment.',
      'The tank holds enough gas to hide these wobbles. Slightly richer and slightly poorer gas mix inside it.',
      'Steady gas leaves near the bottom for the dryer, at a little less pressure than in the vessels.',
      'If the high-pressure compressor stops, the tank fills up. There is then less room for new gas, so upgrading slows down and stops.',
    ],
    parts: [
      { key: 'shell', name: 'Tank wall', does: 'A thick round steel wall that holds the pressure.' },
      { key: 'inlet-nozzle', name: 'Inlet', does: 'Brings in gas from the pressure control valve.' },
      { key: 'outlet-nozzle', name: 'Outlet', does: 'Leads gas to the dryer.' },
      { key: 'pressure-gauge', name: 'Pressure gauge', does: 'Shows how full the tank is.' },
      { key: 'drain', name: 'Drain', does: 'Lets out any water that might collect at the lowest point.' },
      { key: 'manhole', name: 'Inspection hatch', does: 'Lets inspectors look inside when the tank is empty and has been tested as safe.' },
      { key: 'support-legs', name: 'Legs', does: 'Hold the tank upright on its foundation.' },
    ],
    failures: [
      { name: 'Pressure keeps climbing', sign: 'The tank reaches the pressure of the vessels, and upgrading stops.', cause: 'The high-pressure compressor has stopped, or the storage cylinders are full.', action: 'Look for the problem further down the line. The tank only shows it.' },
      { name: 'Pressure sags', sign: 'The gauge falls, and the high-pressure compressor gets less and less gas.', cause: 'Upgrading has slowed or stopped, often because the gas holder is low.', action: 'Check the gas holder level and the feed compressor.' },
    ],
    ifRemoved: 'The high-pressure compressor would be starved at one moment and flooded the next. The analyser would see the quality jump with every change of vessel.',
    learnMore: [
      { title: 'The tank as a messenger', text: 'Nobody has to tell the upgrading unit that the compressor has stopped. The rising pressure in the tank does it. The same happens further back: upgrading takes less gas, so the gas holder fills, and in the end the flare starts.' },
      { title: 'Why pressure tanks are round', text: 'Gas pushes equally hard in every direction. A round wall is only stretched by this, and steel is very good at being stretched. A flat wall would bulge and bend, so it would have to be far thicker.' },
    ],
  },

  'psv-buffer': {
    purpose: 'Opens by itself if the pressure in the product buffer tank climbs above what the tank was built for.',
    steps: [
      'On top of the tank a spring holds a disc shut against the gas.',
      'The pressure can climb if gas keeps coming in while the outlet is blocked, or if a fire heats the tank.',
      'The disc lifts and gas escapes upwards. Once the pressure is safe, the spring closes the valve again.',
    ],
    parts: [
      { key: 'spring', name: 'Spring', does: 'Pushes the disc down with a fixed force.' },
      { key: 'disc', name: 'Disc', does: 'Lifts when the gas pushes harder than the spring.' },
      { key: 'vent-outlet', name: 'Outlet', does: 'Sends the gas up, away from people.' },
      { key: 'seal-and-tag', name: 'Seal and tag', does: 'Show the set pressure and the date of the last test, and that nobody has changed the setting.' },
    ],
    failures: [
      { name: 'Stuck shut', sign: 'Nothing shows in daily running, which is what makes it dangerous.', cause: 'Rust or dirt has glued the disc to its seat.', action: 'It is taken out and tested at fixed times, whether or not it looks fine.' },
    ],
    ifRemoved: 'If everything else failed, nothing would limit the pressure in the tank. A steel tank that bursts releases all its stored energy at once, like an explosion.',
    learnMore: [
      { title: 'The last guard, not the first', text: 'On a good day this valve never opens. As the tank fills, the upgrading unit slows down first. If that fails, the control system can stop the feed compressor. Only if that fails too does the spring decide.' },
    ],
  },

  'instrument-air-compressor': {
    purpose: `Makes the compressed air that opens and closes the ${VPSA} valves.`,
    steps: [
      'A small motor drives a piston that squeezes ordinary air into a storage tank.',
      'A filter and a dryer take out dust and water, because water would rust the small cylinders on the valves.',
      'A thin pipe carries the air to the valve skid. There it pushes the valves open or shut.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Drives the piston.' },
      { key: 'compressor-head', name: 'Compressor head', does: 'The cylinder where the air is squeezed. Its fins give off the heat.' },
      { key: 'air-receiver', name: 'Air tank', does: 'Stores air, so that several valves can move at the same moment.' },
      { key: 'air-dryer', name: 'Air dryer and filter', does: 'Keep water and dust away from the valves.' },
    ],
    failures: [
      { name: 'Air pressure lost', sign: 'The valves on the skid move slowly, then not at all.', cause: 'The compressor has stopped, or a hose leaks.', action: 'Upgrading stops until the air is back. Then the cycle is restarted.' },
    ],
    ifRemoved: 'Not one valve on the skid could move. The vessels could not take turns, and upgrading would come to a halt.',
    learnMore: [
      { title: 'Why not use the biogas itself?', text: 'There is plenty of gas under pressure next door. But each time a valve moves, the used air is let out into the open. With air this is harmless. With biogas it would be a small gas leak at every move.' },
    ],
  },
};
