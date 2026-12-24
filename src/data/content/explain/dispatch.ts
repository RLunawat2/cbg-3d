/** Learner explanations for the dispatch section. Text only; numbers come from design.ts and balance.ts. */
import { BALANCE } from '../../balance';
import { d } from '../../design';
import type { ExplanationSet } from './types';

const CBG = 'CBG (compressed biogas)';
const BAR = 'bar (one bar is about normal air pressure)';
const NM3 = 'Nm³ (normal cubic metre: gas counted at 0 °C and normal air pressure)';
const H2S = 'hydrogen sulphide (H2S)';
const VPSA = 'VPSA (vacuum pressure swing adsorption)';

const pct = (share: number) => Math.round(share * 1000) / 10;
const thousands = (x: number) => x.toLocaleString('en-GB');
const fill = d('fillPressure');
const loadsPerDay = Math.round(d('cbgOutput') / d('truckCapacity'));
const cascadeHours = Math.round(BALANCE.cascadeKg / (d('cbgOutput') / 24));

export const dispatch: ExplanationSet = {
  'gas-dryer': {
    purpose: `Takes the last traces of water out of the product gas before it is squeezed to about ${fill} ${BAR}. At that pressure even a little water can rust cylinders or freeze inside valves.`,
    likeThis: 'Like the small bag of drying beads in a new shoe box.',
    steps: [
      'Gas from the buffer tank enters one of two towers filled with drying beads.',
      'Water vapour sticks to the beads, and methane passes by.',
      `The gas leaves with only about ${d('cbgMoisture')} milligrams of water per cubic metre and flows on to the gas analyser.`,
      `Before the beads are full, after about ${d('dryerTurn')} hours, valves switch the gas over to the other tower.`,
      'The first tower is warmed, so that its beads give up their water. Then it cools and waits for its next turn.',
    ],
    parts: [
      { key: 'tower-1', name: 'First tower', does: 'Dries the gas while the second tower is being refreshed.' },
      { key: 'tower-2', name: 'Second tower', does: 'Takes over when the first tower is full of water.' },
      { key: 'bead-bed', name: 'Drying beads', does: 'Hard beads with tiny pores that hold on to water.' },
      { key: 'heater', name: 'Heater', does: 'Warms the resting tower so that the beads let go of the water.' },
      { key: 'switching-valves', name: 'Switching valves', does: 'Send the gas through one tower or the other.' },
      { key: 'dust-filter', name: 'Dust filter', does: 'Stops bead dust from reaching the compressor.' },
      { key: 'moisture-meter', name: 'Moisture meter', does: 'Shows how dry the gas is when it leaves.' },
    ],
    flowNote: 'The small gas stream that carries the water away from the warm tower is not drawn in this model.',
    failures: [
      { name: 'Beads worn out', sign: 'The gas gets damper towards the end of each turn, and the turns have to be shorter.', cause: 'The beads are old, or oil has coated them.', action: 'Replace the beads. If there is oil on them, find out where it comes from.' },
      { name: 'Heater does not work', sign: 'The gas becomes damp right after the towers switch over.', cause: 'The resting tower was never heated, so its beads are still full of water.', action: 'Stop filling cylinders, repair the heater and wait until the gas is dry again.' },
    ],
    ifRemoved: 'Water would travel into the compressor and the storage cylinders. It would rust them from the inside, and ice could plug the filling regulator.',
    learnMore: [
      { title: 'Why the gas has to be so very dry', text: 'Gas gets very cold when its pressure drops suddenly, as it does in the filling regulator. Any water there turns to ice. At high pressure, water and methane can also form a solid that looks like snow, called gas hydrate, even above 0 °C. Both can block a pipe.' },
      { title: 'Has the water not gone already?', text: `Nearly. The gas cooler removed most of it, and the ${VPSA} beads caught almost all the rest. The dryer makes sure of the last milligrams, all day and in every kind of weather.` },
      { title: 'Where the target comes from', text: `The ${d('cbgMoisture')} milligrams per cubic metre are the limit in the 2016 edition of IS 16087, the Indian standard for this gas, as repeated by the company IndianOil. The older 2013 edition allowed more.` },
    ],
  },

  'gas-analyser': {
    purpose: 'Checks the finished gas all day long and decides where it goes. Good gas goes on to the compressor. Poor gas goes back to the gas holder.',
    likeThis: 'Like a ticket inspector at a gate: only those who pass the check get through.',
    steps: [
      'Dry gas flows past, and a thin tube takes a small sample of it into the cabinet.',
      'Infrared light shines through the sample. Methane and carbon dioxide each swallow their own kind of this invisible light, so the loss of light shows how much of each there is.',
      `Small chemical cells measure oxygen and ${H2S}.`,
      `The results are compared with the limits: at least ${pct(d('ch4ProductLimit'))}% methane, at most ${pct(d('co2ProductLimit'))}% carbon dioxide and at most ${d('h2sProductLimit')} milligrams of H2S per cubic metre.`,
      'If the gas is good, the valve to the compressor stays open. If it stays poor for some minutes, that valve shuts and the return valve to the gas holder opens.',
    ],
    parts: [
      { key: 'cabinet', name: 'Cabinet', does: 'Keeps the instruments dry and at an even temperature.' },
      { key: 'sample-tube', name: 'Sample tube', does: 'Brings a little gas from the main pipe.' },
      { key: 'sample-filter', name: 'Sample filter', does: 'Keeps dust and drops out of the instruments.' },
      { key: 'infrared-cell', name: 'Infrared chamber', does: 'Measures methane and carbon dioxide with invisible light.' },
      { key: 'chemical-cells', name: 'Chemical cells', does: 'Measure traces of oxygen and H2S.' },
      { key: 'test-gas-bottle', name: 'Test gas bottle', does: 'Holds gas of an exactly known mix, to check that the readings are true.' },
      { key: 'display', name: 'Display', does: 'Shows the results and whether the gas may be sold.' },
    ],
    failures: [
      { name: 'Gas fails the check', sign: 'An alarm sounds, the compressor stops and the gas flows back to the gas holder.', cause: 'Usually a stuck VPSA (vacuum pressure swing adsorption) valve, a full carbon filter or too much gas at once.', action: 'Look for the cause further up the line. The analyser is only the messenger, and nobody may switch it off to keep selling.' },
      { name: 'Readings drift', sign: 'The analyser and a laboratory test of the same gas do not agree.', cause: 'The cells are ageing, or the windows of the light chamber are dirty.', action: 'Test it with the bottle of known gas, then clean or adjust it.' },
      { name: 'Sample tube blocked', sign: 'All the readings stand still, even when the plant changes.', cause: 'Dust or ice in the thin tube.', action: 'Treat the gas as unchecked until the tube is clear again.' },
    ],
    ifRemoved: 'Nobody would know whether the gas is fit to sell. Poor gas could reach vehicles, where too much carbon dioxide means less power and H2S corrodes engines and cylinders.',
    learnMore: [
      { title: 'What good gas looks like', text: `On a normal day the product is about ${pct(d('cbgCH4'))}% methane and ${pct(d('cbgCO2'))}% carbon dioxide. The rest is about ${pct(d('cbgN2'))}% nitrogen and a trace of oxygen, both from the dosing air.` },
      { title: 'Where the limits come from', text: 'They follow IS 16087, the Indian standard for this gas, using the 2016 table as repeated by IndianOil. Newer editions can change the limits, so a real plant has to work with the latest one.' },
      { title: 'Why it does not react at once', text: 'A single odd reading should not stop the plant. The gas has to be poor for several minutes before the valves switch. After that it must be clearly good again, not just barely, before it may be sold.' },
    ],
  },

  'xv-product': {
    purpose: 'Stands between the gas analyser and the high-pressure compressor. It shuts when the gas fails its check and when the plant makes an emergency stop.',
    steps: [
      'While the gas is good, the actuator holds the valve open against a spring.',
      'A "poor gas" signal from the analyser, or an emergency stop, lets the spring go.',
      'The spring shuts the valve, and the compressor behind it stops.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the product pipe.' },
      { key: 'ball', name: 'Ball with a hole', does: 'Opens or blocks the pipe with a quarter turn.' },
      { key: 'actuator', name: 'Spring actuator', does: 'Holds the valve open only while everything is in order.' },
      { key: 'position-indicator', name: 'Position indicator', does: 'Shows whether the valve is open or shut.' },
    ],
    failures: [
      { name: 'Stays shut although the gas is good', sign: 'The analyser shows good gas, but the compressor still waits.', cause: 'The gas has not been clearly good for long enough, or the actuator sticks.', action: 'Give the analyser some minutes first. If nothing happens, have the actuator checked.' },
    ],
    ifRemoved: `Poor gas would mix with good gas in the storage cylinders. One bad hour could spoil a whole bank of ${CBG}.`,
    learnMore: [
      { title: 'One of a pair', text: 'This valve and the off-spec return valve work together. When gas fails its check, this one shuts and the other opens, so the gas still has a way out. In an emergency stop both stay shut, because then no gas should move at all.' },
    ],
  },

  'v-offspec': {
    purpose: 'Opens a way back to the gas holder for gas that fails its quality check. Such gas is called off-spec, which means outside the agreed limits.',
    steps: [
      'On a normal day the valve is shut, and all the product goes to the compressor.',
      'When the analyser rejects the gas, the valve opens. The gas holder is at a much lower pressure, so the gas flows there without a pump.',
      'In the holder it mixes with raw biogas and gets a second chance in the upgrading unit.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the return pipe above the analyser.' },
      { key: 'plug', name: 'Plug', does: 'Opens the way and slows the gas, because the pressure drops a lot here.' },
      { key: 'actuator', name: 'Actuator', does: 'Opens the valve when the analyser asks for it.' },
      { key: 'position-indicator', name: 'Position indicator', does: 'Shows whether gas is being sent back.' },
    ],
    failures: [
      { name: 'Leaks while shut', sign: 'Less gas reaches the compressor than the upgrading unit delivers.', cause: 'Dirt on the sealing surface lets some gas slip back to the holder.', action: 'Have the valve cleaned and tested at the next stop.' },
      { name: 'Open for a long time', sign: 'The gas holder keeps filling, and in the end the flare lights.', cause: 'The quality problem has not been solved.', action: 'Repair what makes the gas poor. Sending gas round in a circle only buys time.' },
    ],
    ifRemoved: 'Rejected gas would have nowhere to go and would have to be burned. Yet it is mostly methane and only needs to be cleaned once more.',
    learnMore: [],
  },

  'hp-compressor': {
    purpose: `Squeezes the product gas in ${d('compressorStages')} steps to about ${fill} ${BAR}. Only then does enough gas fit into a cylinder to be worth driving to a customer.`,
    likeThis: `Like ${d('compressorStages')} bicycle pumps in a row, each one narrower and stronger than the one before.`,
    steps: [
      'An electric motor turns a crankshaft. Connecting rods change this turning into the back and forth of the pistons.',
      'In the first and widest cylinder the piston moves back and gas flows in. Then it moves forward and squeezes the gas to between two and three times its pressure.',
      'Squeezing makes the gas hot, so it passes through a cooler before it enters the next cylinder.',
      'The other cylinders do the same again. Each one is narrower, because the gas takes up less room every time.',
      'Small spring plates in each cylinder open for gas going in and gas going out, but never let it flow back.',
      `After the last cooler the gas passes a non-return valve and fills the storage cylinders. It is now ${CBG}.`,
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Turns the crankshaft.' },
      { key: 'flywheel', name: 'Flywheel', does: 'A heavy wheel that keeps the turning smooth between strokes.' },
      { key: 'crankshaft', name: 'Crankshaft', does: 'Changes turning into back and forth, as the pedals of a bicycle do in reverse.' },
      { key: 'connecting-rods', name: 'Connecting rods', does: 'Join the crankshaft to the pistons.' },
      { key: 'pistons', name: 'Pistons', does: 'Push the gas together. Each stage has a narrower one.' },
      { key: 'cylinders', name: 'Cylinders', does: 'Thick-walled tubes in which the pistons move.' },
      { key: 'cylinder-valves', name: 'Cylinder valves', does: 'Spring plates that open and shut by themselves with every stroke.' },
      { key: 'piston-seals', name: 'Rings and rod seals', does: 'Keep the gas from slipping past the pistons and rods.' },
      { key: 'crankcase', name: 'Crankcase', does: 'The heavy housing that holds the crankshaft and its oil.' },
      { key: 'gauge-panel', name: 'Gauge panel', does: 'Shows the pressure and temperature after each stage.' },
    ],
    failures: [
      { name: 'Stops because the gas is too hot', sign: `An alarm comes at ${d('hpTempAlarm')} °C, and at ${d('hpTempTrip')} °C the machine stops itself.`, cause: 'The fan of the coolers has failed, or the coolers are dirty.', action: 'Repair the cooling first and restart afterwards. Restarting at once only makes it overheat again.' },
      { name: 'Worn cylinder valve or ring', sign: 'One stage runs hotter than the others, and less gas is delivered.', cause: 'Squeezed gas slips back and is squeezed a second time.', action: 'Stop the machine and have trained mechanics replace the worn part.' },
      { name: 'Waiting because storage is full', sign: 'The compressor stands still with no fault, and the storage shows full pressure.', cause: 'No truck has come to take gas.', action: 'This is normal protection. Get a truck soon, or the gas holder fills and the flare has to burn the surplus.' },
    ],
    ifRemoved: 'The gas would stay at the low pressure of the buffer tank. Cylinders would hold so little of it that trucks would carry hardly anything but steel.',
    learnMore: [
      { title: 'Why not squeeze in one go?', text: `Squeezing gas from a few bar to ${fill} bar in one stroke would make it several hundred degrees hotter. The oil would break down and the seals would fail. With coolers in between, every stage starts cool and stays below its limit. Cool gas also takes up less room, so the next stage has less work to do.` },
      { title: 'Each stage multiplies the pressure', text: 'The stages do not add the same number of bar each. Each one multiplies the pressure by about the same factor. This shares the work and the heat evenly, although the last stage adds by far the most bar.' },
      { title: 'Electricity needed', text: `Compression takes about ${d('compressorSpecificPower')} kilowatt-hours (the unit on an electricity bill) for each ${NM3}. That is about ${Math.round(BALANCE.compressorPowerKW)} kilowatts at the normal flow of this plant.` },
      { title: 'Danger without fire', text: `Gas at ${fill} bar is dangerous even when nothing burns. A jet from a pinhole can cut skin, and a loose fitting can fly like a bullet. Work on such equipment is only for people who are trained and authorised for it.` },
    ],
  },

  'hp-intercoolers': {
    purpose: `Cool the gas after each of the ${d('compressorStages')} squeezing steps of the high-pressure compressor. Without them the heat would add up from step to step.`,
    likeThis: 'Like the radiator and fan at the front of a car.',
    steps: [
      'Hot gas from the first cylinder flows into thick-walled tubes.',
      'Thin metal fins on the outside of the tubes spread the heat over a large surface.',
      'A fan blows outside air between the fins, and the air carries the heat away.',
      'The cooled gas goes into the next cylinder, is squeezed and comes back hot to its own cooler.',
      'The last cooler cools the finished gas, so that the storage cylinders are not filled with hot gas.',
    ],
    parts: [
      { key: 'tube-bundles', name: 'Tube bundles', does: 'One for each stage. The later ones have thicker walls for the higher pressure.' },
      { key: 'fins', name: 'Fins', does: 'Thin plates that give the heat a large surface to leave from.' },
      { key: 'fan', name: 'Fan', does: 'Blows air through all the bundles at once.' },
      { key: 'fan-motor', name: 'Fan motor', does: 'Turns the fan. If it stops, every stage overheats.' },
      { key: 'fan-guard', name: 'Fan guard', does: 'A grid that keeps hands and loose objects away from the blades.' },
      { key: 'headers', name: 'Collecting pipes', does: 'Share the gas out to the tubes and collect it again.' },
      { key: 'temperature-sensors', name: 'Temperature sensors', does: 'Measure the gas after each stage and stop the compressor if it gets too hot.' },
    ],
    failures: [
      { name: 'Fan stops', sign: `The gas after every stage gets hotter within minutes. At ${d('hpTempAlarm')} °C an alarm comes on.`, cause: 'The fan motor has failed, or its supply is cut.', action: 'Let the compressor stop. Repair the fan, then restart.' },
      { name: 'Fins full of dust', sign: 'The temperatures creep up over weeks and are worst on hot afternoons.', cause: 'Dust and plant fibre block the way for the air.', action: 'Have the fins cleaned during a planned stop.' },
    ],
    ifRemoved: `Each stage would start with the hot gas of the one before. Within minutes the compressor would pass its limit of ${d('hpTempTrip')} °C and stop itself.`,
    learnMore: [
      { title: 'Why squeezing makes gas hot', text: 'A piston that moves into a gas hits its molecules and makes them faster. Faster molecules are what we feel as heat. You can feel the same at the end of a bicycle pump after some quick strokes.' },
      { title: 'Cool gas saves electricity', text: 'Hot gas takes up more room than cool gas. If the gas is cooled first, the next cylinder gets more kilograms of gas with every stroke. Each kilogram then needs less electricity.' },
    ],
  },

  'psv-hp': {
    purpose: 'Protects the high-pressure compressor and its coolers if the gas cannot get out at the other end.',
    steps: [
      'A very stiff spring presses a small disc onto its seat.',
      'A piston has to push out whatever gas it has taken in. If a valve after the compressor is shut, the pressure leaps up within a few strokes.',
      'The disc lifts, and gas shoots up through a vent pipe. When the pressure is back to normal, the spring shuts the valve.',
    ],
    parts: [
      { key: 'spring', name: 'Stiff spring', does: 'Holds the disc shut up to the set pressure.' },
      { key: 'disc', name: 'Small disc', does: 'Seals the opening and lifts when the pressure is too high.' },
      { key: 'seat', name: 'Seat', does: 'The hard metal ring under the disc.' },
      { key: 'vent-pipe', name: 'Vent pipe', does: 'Leads the jet of gas up, well above people.' },
    ],
    failures: [
      { name: 'Seeping valve', sign: 'A faint hiss, or frost on the vent pipe on a warm day.', cause: 'The seat is worn. Gas that escapes from high pressure gets very cold, which makes the frost.', action: 'Stay clear of the outlet, stop the compressor and have a tested valve fitted.' },
    ],
    ifRemoved: 'A shut valve after the compressor could make a pipe burst. Metal pieces would fly, and a large jet of gas would follow.',
    learnMore: [
      { title: 'Why such a small valve is enough', text: 'Gas under high pressure is packed very tightly. A lot of it fits through a small opening in a short time. The low-pressure relief valves on the digesters need much larger openings to let out the same weight of gas.' },
    ],
  },

  'nrv-cascade': {
    purpose: 'Keeps the stored high-pressure gas from flowing back into the compressor.',
    steps: [
      'While the compressor delivers gas, the flow lifts a small plug against a light spring.',
      'When the compressor stops, the spring and the stored gas push the plug back onto its seat.',
      'The storage cylinders stay full while the compressor rests or is being repaired.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'A thick steel block made for high pressure.' },
      { key: 'plug', name: 'Plug', does: 'Lifts for gas going out and seals against gas coming back.' },
      { key: 'spring', name: 'Light spring', does: 'Helps the plug to close quickly.' },
      { key: 'seat', name: 'Seat', does: 'The ring the plug seals against.' },
    ],
    failures: [
      { name: 'Leaks backwards', sign: 'The storage pressure slowly falls, although the compressor is off and no truck is filling.', cause: 'A bit of dirt has scratched the seat.', action: 'First make sure that gas is not leaking into the open. Then trained staff replace the valve.' },
    ],
    ifRemoved: 'Whenever the compressor stopped, the whole gas store would press on its last piston. Any repair would mean emptying all the storage cylinders first.',
    learnMore: [],
  },

  'pt-cascade': {
    purpose: 'Shows how full the storage cylinders are. In a closed cylinder the pressure tells how much gas is inside.',
    steps: [
      'Gas presses on a thick steel disc inside the meter, which bends by a tiny amount.',
      'A sensor turns the bending into a signal for the control room and the compressor.',
      `At about ${fill} ${BAR} the compressor stops. When a truck has taken some gas and the pressure has dropped, it starts again.`,
    ],
    parts: [
      { key: 'pressure-tap', name: 'Pressure connection', does: 'A narrow drilled hole that leads gas to the meter.' },
      { key: 'sensor-head', name: 'Sensor head', does: 'Holds the steel disc and the electronics.' },
      { key: 'display', name: 'Display', does: 'Shows the storage pressure to the crew.' },
    ],
    failures: [
      { name: 'Reads too low', sign: 'The compressor keeps running longer than usual.', cause: 'The meter has drifted, so full cylinders look only nearly full.', action: 'Stop and compare it with the gauge on the storage rack. The safety valve is the backup.' },
    ],
    ifRemoved: 'The compressor would not know when to stop, and nobody could tell whether there is enough gas for the next truck.',
    learnMore: [
      { title: 'Heat fools the gauge', text: 'Warm gas pushes harder than cool gas. The same cylinders, with the same gas inside, show a higher pressure on a hot afternoon than at night. That is why gas is sold by weight and not by pressure.' },
    ],
  },

  'cbg-cascade': {
    purpose: `Stores ${CBG} between the compressor, which should run all day, and the trucks, which come and go.`,
    likeThis: 'Like a row of diving bottles joined by one pipe.',
    steps: [
      'High-pressure gas enters a shared pipe that connects all the steel cylinders.',
      `The cylinders fill together, and their pressure climbs towards ${fill} ${BAR}.`,
      'When they are full, the compressor stops.',
      'When a truck is connected, gas flows out through the filling regulator and the mass meter to the filling point.',
      'The pressure falls, the compressor starts again and the cylinders are refilled.',
    ],
    parts: [
      { key: 'cylinders', name: 'Steel cylinders', does: 'Thick, seamless bottles that hold the gas.' },
      { key: 'manifold', name: 'Shared pipe', does: 'Joins the cylinders, so that they fill and empty together.' },
      { key: 'cylinder-valves', name: 'Cylinder valves', does: 'One on each cylinder, so that a single one can be shut off.' },
      { key: 'rack', name: 'Rack', does: 'A steel frame that keeps the cylinders from moving or falling.' },
      { key: 'pressure-gauge', name: 'Pressure gauge', does: 'Shows the pressure right at the rack.' },
      { key: 'shut-off-valve', name: 'Main shut-off valve', does: 'Closes the whole bank off from the pipes.' },
    ],
    failures: [
      { name: 'Full, but no truck', sign: 'The pressure stays at the top, and the compressor stands still.', cause: 'Trucks are late or have broken down.', action: 'Get a truck. After some hours the gas holder is full too, and the flare burns the surplus.' },
      { name: 'Leaking cylinder valve', sign: 'A hiss, a gas detector alarm, or pressure that falls while nobody is filling.', cause: 'The seal around the valve stem is worn.', action: 'Press emergency stop and clear the area. Trained staff then shut off that cylinder.' },
      { name: 'Damaged cylinder', sign: 'An inspector finds rust pits, a dent or an expired test date.', cause: 'Damp gas, a knock or simply age.', action: 'Take it out of use at once. Only an approved test station can decide whether it is still safe.' },
    ],
    ifRemoved: 'The compressor would have to stop whenever no truck was connected. During every change of trucks, gas would pile up in the gas holder instead.',
    learnMore: [
      { title: 'How much it holds', text: `The cylinders have about ${thousands(d('cascadeWaterVolume'))} litres of space. At ${fill} bar that holds about ${Math.round(BALANCE.cascadeKg)} kg of CBG, which is what the plant makes in about ${cascadeHours} hours.` },
      { title: 'Why many small cylinders', text: 'A narrow cylinder can hold a high pressure with a much thinner wall than a wide tank can. And if one of them leaks, it can be shut off while the others stay in use.' },
      { title: 'What this model simplifies', text: 'Gas only flows from high to low pressure. A real storage bank therefore cannot fill a truck to its own full pressure by itself, because both end up equal. Real plants use several banks in turn, or let the compressor finish the filling. The model leaves this out.' },
    ],
  },

  'psv-cascade': {
    purpose: 'Protects the storage cylinders when their gas gets too warm, for example in a fire nearby.',
    steps: [
      'At normal storage pressure a spring keeps the valve shut.',
      'Heat makes the gas push harder, although no gas has been added. In a closed cylinder it has no room to spread out.',
      'Before the pressure gets dangerous, the valve opens and lets some gas out upwards. Then it shuts again.',
    ],
    parts: [
      { key: 'spring', name: 'Spring', does: 'Decides at which pressure the valve opens.' },
      { key: 'disc', name: 'Disc', does: 'Lifts to let gas out.' },
      { key: 'vent-pipe', name: 'Vent pipe', does: 'Leads the gas up, away from the cylinders and people.' },
      { key: 'rain-cap', name: 'Rain cap', does: 'A light cap that keeps rain and insects out and flies off when gas comes.' },
    ],
    failures: [
      { name: 'Vent pipe blocked', sign: 'An inspection finds water, dirt or a nest in the pipe.', cause: 'The rain cap was missing.', action: 'Have the pipe cleared and the cap replaced at once. A valve that cannot blow off is no protection.' },
    ],
    ifRemoved: 'In a fire the heated cylinders could burst one after another. Letting some gas out early is far less dangerous than that.',
    learnMore: [],
  },

  'pcv-fill': {
    purpose: 'Lets gas from the storage into the truck gently, and stops at the right pressure.',
    steps: [
      'At the start the storage is full and the truck is nearly empty. Without control, gas would shoot through the hose.',
      'Inside the regulator a spring and a flexible disc move a plug. It opens just enough to keep the pressure on the truck side at the set value.',
      'As the truck fills up, the two pressures come closer. The flow slows down and stops by itself.',
    ],
    parts: [
      { key: 'body', name: 'Regulator body', does: 'A thick steel housing for high pressure.' },
      { key: 'plug', name: 'Plug', does: 'Makes the opening for the gas larger or smaller.' },
      { key: 'diaphragm', name: 'Flexible disc', does: 'Feels the pressure on the truck side and moves the plug.' },
      { key: 'setting-spring', name: 'Setting spring', does: 'Sets the pressure at which filling stops.' },
    ],
    failures: [
      { name: 'Ice inside', sign: 'Filling jerks or stops, and the regulator is covered in frost.', cause: 'The gas gets very cold as its pressure drops. If the dryer has failed, water in the gas freezes here.', action: 'Stop filling and check the gas dryer. Never warm the regulator with a flame.' },
      { name: 'Pressure creeps up', sign: 'The pressure on the truck side keeps rising after filling should have stopped.', cause: 'Dirt under the plug keeps it from closing fully.', action: 'Stop filling and shut off the storage. Then have the regulator repaired.' },
    ],
    ifRemoved: 'The full storage pressure would hit the hose and the empty truck cylinders in one blow. The rush of gas would heat the cylinders, and they could be overfilled.',
    learnMore: [
      { title: 'Cold valve, warm cylinders', text: 'Gas cools as its pressure drops in the regulator. Inside the truck it is squeezed again by the gas that follows, so it warms up. Warm gas shows a high pressure. A truck that is filled too fast therefore looks full before it really is.' },
    ],
  },

  'ft-fill': {
    purpose: `Measures how many kilograms of ${CBG} go into each truck. The bill is based on this number.`,
    steps: [
      'Gas flows through two bent tubes that are kept shaking gently, too fast for the eye to follow.',
      'The moving gas twists the shaking tubes a tiny bit. More kilograms per second twist them more.',
      'Sensors measure the twist. It shows the weight of the gas directly, whatever its pressure or temperature.',
    ],
    parts: [
      { key: 'bent-tubes', name: 'Bent tubes', does: 'Carry the gas and shake while it flows.' },
      { key: 'drive-coil', name: 'Drive coil', does: 'A small electromagnet that keeps the tubes shaking.' },
      { key: 'twist-sensors', name: 'Twist sensors', does: 'Feel the difference between the two ends of the tubes.' },
      { key: 'display', name: 'Display', does: 'Adds up the kilograms for each truck.' },
    ],
    failures: [
      { name: 'Counts when nothing flows', sign: 'The kilograms go up although no truck is connected.', cause: 'The zero point has shifted, for example after a knock.', action: 'Have an approved tester set the zero point and seal the meter again.' },
    ],
    ifRemoved: 'Nobody could say how much gas a truck has taken. Pressure alone is misleading, because warm cylinders look fuller than they are.',
    learnMore: [
      { title: 'One truck in numbers', text: `A truck takes about ${d('truckCapacity')} kg. At about ${d('truckFillRate')} kg an hour, filling takes a little over an hour.` },
    ],
  },

  'filling-point': {
    purpose: 'Connects a delivery truck to the plant, so that its cylinders can be filled safely. It is the place where people come closest to high-pressure gas.',
    likeThis: `Like a petrol pump, except that every joint must hold gas at about ${fill} times normal air pressure.`,
    steps: [
      'The truck is parked, its engine is switched off and its wheels are blocked.',
      'An earthing cable joins the truck to the ground. It leads away static electricity, which could otherwise make a spark.',
      'Trained staff lock the hose onto the truck and check the joint for leaks.',
      'Gas flows from the storage through the regulator and the mass meter into the cylinders on the truck.',
      `When the truck has taken about ${d('truckCapacity')} kg, the flow stops.`,
      'The gas left in the hose is let out at a safe place. Only then is the hose taken off.',
    ],
    parts: [
      { key: 'cabinet', name: 'Filling cabinet', does: 'Holds the pipes, valves and gauges.' },
      { key: 'hose', name: 'High-pressure hose', does: 'A flexible hose with steel wire inside.' },
      { key: 'nozzle', name: 'Nozzle', does: 'Locks onto the truck and opens only when it sits correctly.' },
      { key: 'shut-off-valve', name: 'Hand valve', does: 'Starts and stops the filling.' },
      { key: 'pressure-gauge', name: 'Pressure gauge', does: 'Shows the pressure in the hose, so staff can see that it is empty before they take it off.' },
      { key: 'earthing-clamp', name: 'Earthing clamp', does: 'Joins the truck to the ground so that no spark can jump.' },
      { key: 'vent-pipe', name: 'Vent pipe', does: 'Leads the gas from the hose up into the open air.' },
      { key: 'crash-barrier', name: 'Crash barrier', does: 'Keeps trucks from hitting the cabinet.' },
    ],
    failures: [
      { name: 'Leaking hose', sign: 'A hiss, a spot of frost on the hose, or an alarm from the gas detector at the filling point.', cause: 'The hose is worn from bending, or it has been kinked.', action: 'Press emergency stop and move away. The hose is replaced, never patched.' },
      { name: 'Filling is very slow', sign: 'The truck takes far longer than the usual hour or so.', cause: 'The storage pressure is low, or ice narrows the regulator.', action: 'Wait until the compressor has refilled the storage, and check the gas dryer.' },
    ],
    ifRemoved: 'The plant could make and store its product, but not hand it over. The storage would be full within hours.',
    learnMore: [
      { title: 'Why the hose is emptied first', text: 'A hose that is taken off under pressure whips around with great force and can kill. That is why the gas in it is let out first, and why the gauge is checked before anyone touches the joint.' },
      { title: 'What could start a fire here', text: 'A fire needs gas, air and something to light it. Air is everywhere, and small puffs of gas cannot be fully avoided. So everything that could light it is kept away: running engines, phones, cigarettes and static electricity.' },
    ],
  },

  'breakaway-coupling': {
    purpose: 'A weak point in the filling hose, built in on purpose. It comes apart safely if a truck drives off while it is still connected.',
    likeThis: 'Like a magnetic charging plug on a laptop: a pull on the cable lets it go before anything breaks.',
    steps: [
      'In normal use, thin pins hold the two halves together, and gas flows through the middle.',
      'If the truck pulls away, the pins snap before the hose or the filling point can tear.',
      'As the halves part, a spring valve in each one snaps shut. Both ends of the hose are sealed.',
    ],
    parts: [
      { key: 'fixed-half', name: 'Plant half', does: 'Stays on the hose end that is joined to the filling point.' },
      { key: 'truck-half', name: 'Truck half', does: 'Goes with the hose end that is joined to the truck.' },
      { key: 'shear-pins', name: 'Break pins', does: 'Snap at a pull that the hose can still stand.' },
      { key: 'spring-valves', name: 'Spring valves', does: 'Close both halves the moment they part.' },
    ],
    failures: [
      { name: 'Comes apart too easily', sign: 'Filling stops with a bang, although the truck has not moved.', cause: 'The pins are tired from years of small tugs.', action: 'Check the hose for damage and fit a tested coupling. Broken pins are never pushed back in.' },
    ],
    ifRemoved: 'A truck that drove off too early would rip the hose or pull over the filling cabinet. Gas would blast out until somebody shut a valve.',
    learnMore: [],
  },

  'cascade-truck': {
    purpose: `Carries ${CBG} in cylinders from the plant to filling stations, because this plant has no gas pipeline.`,
    steps: [
      'A truck with empty cylinders parks at the filling point.',
      `It takes on about ${d('truckCapacity')} kg of gas.`,
      `It leaves for a filling station. About ${Math.round(d('truckSwapTime') * 60)} minutes later the next truck is connected.`,
    ],
    parts: [
      { key: 'cab', name: 'Driver cab', does: 'Where the driver sits. The driver steps out during filling.' },
      { key: 'cylinder-rack', name: 'Cylinder rack', does: 'Holds the steel cylinders tightly, even in a crash.' },
      { key: 'fill-connection', name: 'Filling connection', does: 'The part that the hose locks onto.' },
      { key: 'warning-plates', name: 'Warning plates', does: 'Tell others on the road, and the fire service, what is inside.' },
    ],
    flowNote: 'At 60 times real speed or slower you can watch the truck leave and come back. At higher speeds it stays here, and only the colour of its cylinders changes.',
    failures: [
      { name: 'No truck comes', sign: 'The storage stays full and the compressor waits.', cause: 'A breakdown, a blocked road or a mistake in planning.', action: 'Send another truck. A real plant keeps a spare one ready for such days.' },
    ],
    ifRemoved: 'The gas would be ready, with no way to reach a customer. First the storage would fill, then the gas holder, and in the end the flare would burn it all.',
    learnMore: [
      { title: 'How many trips a day?', text: `The plant makes about ${thousands(d('cbgOutput'))} kg a day. At about ${d('truckCapacity')} kg a load, that means about ${loadsPerDay} trips every day of the year.` },
    ],
  },
};
