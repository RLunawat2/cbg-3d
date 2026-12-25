/** Learner explanations for safety and utilities. Text only; numbers come from design.ts and balance.ts. */
import { BALANCE } from '../../balance';
import { d } from '../../design';
import { getConnection } from '../../equipment';
import type { ExplanationSet } from './types';

const LEL = 'LEL (lower explosive limit, the leanest mix of gas and air that can burn)';
const H2S = 'hydrogen sulphide (H2S)';
const VPSA = 'VPSA (vacuum pressure swing adsorption)';
const CBG = 'CBG (compressed biogas)';
const ESD = 'ESD (emergency shutdown)';
const NM3 = 'Nm³ (normal cubic metres: gas counted at 0 °C and normal air pressure)';

const pct = (share: number) => Math.round(share * 100);
const to10 = (x: number) => Math.round(x / 10) * 10;
const thousands = (x: number) => x.toLocaleString('en-GB');
const low = d('gasAlarmLow');
const high = d('gasAlarmHigh');
const flareStart = pct(d('flareStartLevel'));
const holderVolume = thousands(Math.round(BALANCE.holderVolume / 100) * 100);
const flareLineLength = Math.round(getConnection('flare-line').length);

export const safety: ExplanationSet = {
  // ---------------------------------------------------------------- flare and flame arrestors
  flare: {
    purpose: 'Burns biogas that the plant cannot use, for example when the gas holder is full or upgrading has stopped. Burning is much safer than letting the gas escape.',
    likeThis: 'Like the overflow of a bathtub, except that it burns what comes out.',
    steps: [
      `When the gas holder is more than ${flareStart}% full, the flare control valve starts to open.`,
      'Gas flows through a flame arrestor, which stops a flame from running back along the pipe.',
      'A small pilot flame burns at the top of the burner day and night. It lights the gas the moment it arrives.',
      'Air is drawn in through openings near the ground, and the gas burns inside a tall steel shroud.',
      'Hot carbon dioxide and water vapour leave at the top. A sensor watches the flame and raises an alarm if it goes out.',
      'When the holder level has dropped, the valve closes again and only the pilot flame stays on.',
    ],
    parts: [
      { key: 'shroud', name: 'Shroud', does: 'The tall steel shell that keeps wind away from the flame. It hides nearly all of it: only the tip shows when a lot of gas burns.' },
      { key: 'lining', name: 'Heat lining', does: 'Protects the steel shell from the heat inside.' },
      { key: 'burner', name: 'Burner', does: 'Spreads the gas so that it mixes well with air.' },
      { key: 'pilot', name: 'Pilot flame', does: 'A small flame that never goes out and lights the main gas.' },
      { key: 'igniter', name: 'Igniter', does: 'Makes a spark to light the pilot again if it has gone out.' },
      { key: 'flame-sensor', name: 'Flame sensor', does: 'Checks that the pilot is really burning.' },
      { key: 'air-inlets', name: 'Air openings', does: 'Let in the air that the flame needs.' },
      { key: 'base', name: 'Base', does: 'Anchors the tall flare to its foundation.' },
    ],
    failures: [
      { name: 'Pilot flame goes out', sign: 'The flame sensor reports no flame.', cause: 'Strong wind, wet gas or a blocked pilot nozzle.', action: 'Use the igniter from a safe distance. Nobody walks up to a flare that has gas but no flame.' },
      { name: 'Burns for hours', sign: 'The flare keeps burning although the digesters look normal.', cause: `The gas is not being used. A ${VPSA} valve may be stuck, a compressor may have stopped, or no truck has come.`, action: 'Solve the problem that holds the gas up. Every hour of flaring burns gas that could be sold.' },
      { name: 'Flame is weak or lifts off', sign: 'The flame flickers or stands well above the burner.', cause: 'The gas contains too little methane, or it comes too fast.', action: 'Check the methane in the gas holder and the opening of the flare valve.' },
    ],
    ifRemoved: 'Once the gas holder was full, its pressure would rise until the relief valve opened. Unburned biogas would then pour out. It can explode, it is poisonous, and it harms the climate far more than burned gas.',
    learnMore: [
      { title: 'Why the pilot must always burn', text: 'Gas sent to an unlit flare comes out as an invisible cloud. It can drift away, meet a spark and burn all at once. With a pilot flame, the very first gas that arrives is lit, so no cloud can form.' },
      { title: 'How big it has to be', text: `This flare can burn about ${d('flareCapacity')} ${NM3} an hour. The digesters make about ${to10(BALANCE.rawTotal / 24)}. So it can burn all the gas, with some to spare, if nothing else is running.` },
      { title: 'Why it stands so far away', text: `The model keeps the flare at least ${d('flareClearance')} m clear of everything that holds gas, because of its heat and its open flame. This distance is our assumption. In a real plant the authorities and the designer set it.` },
    ],
  },

  'xv-flare': {
    purpose: 'Decides how much gas goes to the flare. It acts on the level in the gas holder.',
    steps: [
      `Up to a level of about ${flareStart}% it lets through only a trickle for the pilot flame.`,
      'Above that level it opens more and more, the fuller the holder gets.',
      'When the level falls, it closes again, so that no useful gas is burned.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing at the start of the flare pipe, close to the gas holder.' },
      { key: 'plug', name: 'Plug', does: 'Makes the opening for the gas larger or smaller.' },
      { key: 'actuator', name: 'Actuator', does: 'Moves the plug as the holder level asks.' },
      { key: 'position-indicator', name: 'Position indicator', does: 'Shows how far the valve is open.' },
    ],
    flowNote: 'In this model the pilot gas uses the same pipe, so the valve is never quite shut. Many real flares have a thin separate pipe for the pilot.',
    failures: [
      { name: 'Stuck shut', sign: 'The gas holder is full, but only the pilot flame burns.', cause: 'Wet raw gas has corroded the moving parts.', action: 'Use as much gas as possible elsewhere and have the valve freed. The relief valve on the holder is the last protection.' },
      { name: 'Stuck open', sign: 'The flare burns although the holder is getting emptier.', cause: 'Dirt keeps the plug from closing, or the level signal is wrong.', action: 'Compare the level meter with the real holder, then have the valve repaired.' },
    ],
    ifRemoved: 'Either all the gas would run to the flare all the time, or none of it could get there when it was needed.',
    learnMore: [
      { title: 'Which way should it fail?', text: 'Most gas valves are built to shut when their signal is lost. For a flare valve the safe direction is the opposite. The digesters cannot stop making gas, so many flare valves are built to spring open and keep a way out.' },
    ],
  },

  'fa-flare': {
    purpose: 'Stops the flame of the flare from running back through the pipe to the gas holder. It sits right before the flare, because a flame is always burning there.',
    likeThis: 'Like a metal tea strainer: the gas gets through, but the flame does not.',
    steps: [
      'Gas has to squeeze through a pack of thin metal strips with very narrow passages between them.',
      'If a flame burns back into the pipe, it enters these passages. The metal soaks up its heat at once.',
      'The gas on the other side stays too cool to catch fire, so the flame dies.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'A strong, wider piece of pipe around the metal pack.' },
      { key: 'arrestor-element', name: 'Metal pack', does: 'Rolled-up strips with narrow passages that cool the flame. The model shows the passages much wider than they are.' },
      { key: 'flame-stop', name: 'Where a flame would stop', does: 'Drawn only to explain. There is no flame here now.' },
      { key: 'temperature-sensor', name: 'Temperature sensor', does: 'Notices if a flame sits on the pack and keeps heating it.' },
    ],
    failures: [
      { name: 'A flame settles on the pack', sign: 'The temperature in the housing climbs.', cause: 'The gas flows so slowly that the flame burns right at the metal.', action: 'The gas has to be shut off quickly, because hot metal no longer stops a flame. The pack is replaced afterwards.' },
      { name: 'Passages blocked', sign: 'The gas holder stays full although the flare valve is wide open.', cause: 'Sulphur and rust from the raw gas have collected in the pack.', action: 'Have the pack cleaned or replaced during a planned stop.' },
    ],
    ifRemoved: `If air had got into the pipe, a flame could race back along its ${flareLineLength} m to the gas holder.`,
    learnMore: [
      { title: 'When can a flame run back?', text: 'Pure biogas cannot burn inside a pipe, because there is far too little air in it. The danger comes when air gets in, for example at a first start, or when the flow is so slow that air creeps down from the flare. The arrestor is there for exactly these moments.' },
    ],
  },

  'fa-boiler': {
    purpose: 'Keeps the flame in the boiler from running back along the fuel pipe towards the scrubber.',
    steps: [
      'Fuel gas passes the boiler gas valve first, then the arrestor, and then reaches the burner a step further on.',
      'If the burner flame is ever drawn back into the pipe, it meets a stack of narrow metal passages.',
      'In such narrow gaps a flame loses heat to the metal faster than it can make it. It goes out.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'Holds the metal pack in the fuel pipe.' },
      { key: 'arrestor-element', name: 'Metal pack', does: 'Splits the gas into many narrow streams and cools any flame.' },
      { key: 'flame-stop', name: 'Where a flame would stop', does: 'Drawn only to explain. There is no flame here now.' },
      { key: 'inspection-cover', name: 'Inspection cover', does: 'Lets staff take the pack out for cleaning once the pipe is free of gas.' },
    ],
    failures: [
      { name: 'Partly blocked', sign: 'The boiler flame is weak, and the digesters get less heat.', cause: 'The fuel gas is washed but not dried, so water and sulphur dust collect in the narrow passages.', action: 'Shut off the fuel gas, then have trained staff clean the pack.' },
    ],
    ifRemoved: 'A flame that slipped back from the burner could reach the scrubber, a whole tower filled with biogas.',
    learnMore: [
      { title: 'Why it sits so close to the burner', text: 'A flame in a pipe speeds up as it runs, and a fast flame is harder to stop. So the arrestor sits right beside the burner. The boiler gas valve just before it does the opposite job: it stops gas from flowing on when there is no flame.' },
    ],
  },

  'fa-gas-main': {
    purpose: 'Protects the gas holder, the largest store of biogas on the site, from a fire in the pipes and machines that come after it.',
    steps: [
      'All the gas for the boiler and for upgrading flows through this arrestor, just after the main shutdown valve.',
      'If gas and air ever burned inside the pipe further on, the flame would run back towards the holder.',
      'The narrow metal passages take the heat out of the flame, and it stops here. The shutdown valve can then cut off the gas.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'Thick enough to stand the pressure of a flame that arrives at speed.' },
      { key: 'arrestor-element', name: 'Metal pack', does: 'Lets gas pass but puts out a flame.' },
      { key: 'flame-stop', name: 'Where a flame would stop', does: 'Drawn only to explain. There is no flame here now.' },
      { key: 'drain-plug', name: 'Drain plug', does: 'Lets out water that the wet raw gas leaves behind.' },
    ],
    failures: [
      { name: 'Slowly clogging', sign: 'The blower has to pull harder, and the raw gas meter just after it shows less flow.', cause: `Raw gas is wet and contains ${H2S}. Water, rust and sulphur stick in the passages.`, action: 'Have the pack cleaned at fixed times, before it blocks the gas.' },
    ],
    ifRemoved: `A small fire in the cleaning area could travel back to the holder and its ${holderVolume} m³ of biogas. A pipe fire would become a very large one.`,
    learnMore: [
      { title: 'Not every arrestor fits every place', text: 'A flame that runs along a pipe gets faster and faster. In a long pipe it can turn into a detonation, a shock wave that moves faster than sound. Arrestors are tested for a certain distance from the place where the flame may start. One made for a short distance does not stop a detonation.' },
    ],
  },

  // ---------------------------------------------------------------- control, shutdown and power
  'control-room': {
    purpose: 'The place where operators watch and steer the whole plant.',
    likeThis: 'Like the bridge of a ship: everything that matters can be seen from one place.',
    steps: [
      'Cables bring in the readings of all the meters and gas detectors.',
      'A computer compares each reading with its limits and sounds an alarm when one is passed.',
      'The operators decide what to do. They change a setting, send trained staff to look, or start an emergency stop.',
    ],
    parts: [
      { key: 'building', name: 'Building', does: 'Shelters the operators and the computers.' },
      { key: 'operator-desk', name: 'Desk', does: 'Where the operators sit and change the settings.' },
      { key: 'screens', name: 'Screens', does: 'Show the plant as a drawing, with live numbers on it.' },
      { key: 'alarm-list', name: 'Alarm screen', does: 'Lists what is wrong, in the order it happened.' },
    ],
    failures: [
      { name: 'Too many alarms at once', sign: 'The list fills up within seconds, and it is hard to see what matters.', cause: 'One fault sets off others. A stopped compressor, for example, soon gives a full buffer tank and a full gas holder.', action: 'Look for the alarm that came first. It is usually closest to the real cause.' },
      { name: 'Power cut', sign: 'The lights go out and the machines stop.', cause: 'The supply from the grid has failed.', action: 'Batteries keep the screens and the gas detectors alive, so that the operators can check that the plant is safe.' },
    ],
    ifRemoved: 'Someone would have to walk from meter to meter all day. Slow changes, such as a digester that turns acidic, would be noticed much too late.',
    learnMore: [
      { title: 'Why it stands where it does', text: 'The wind here usually comes from the south-west. The control room stands on that side of the site, and the gas areas lie on the other. Leaking gas is therefore usually blown away from the people who have to deal with it.' },
    ],
  },

  'esd-panel': {
    purpose: `Stops the plant safely and all at once when something dangerous happens. It is the heart of the ${ESD} system.`,
    likeThis: 'Like the emergency brake of a train: one pull, and everything that has to stop, stops.',
    steps: [
      'It is wired to the emergency stop buttons out in the plant and gets the readings of the gas detectors.',
      `A pressed button starts the shutdown. So does a detector that reads ${high}% of the ${LEL}.`,
      'Valves shut in the gas main, before the upgrading unit and before the high-pressure compressor.',
      'The blower, the gas compressors, the boiler and the feed pump stop. Filling of trucks stops too.',
      'The bacteria in the digesters cannot be switched off. Their gas collects in the gas holder and is then burned in the flare.',
      `The plant starts again only when a person resets the panel. It refuses as long as any detector reads ${low}% of the LEL or more.`,
    ],
    parts: [
      { key: 'cabinet', name: 'Cabinet', does: 'Keeps the shutdown system separate from the normal controls.' },
      { key: 'stop-button', name: 'Red stop button', does: 'Lets the operator start a shutdown from the control room.' },
      { key: 'logic-unit', name: 'Decision unit', does: 'Watches all the inputs and decides whether to shut down.' },
      { key: 'relays', name: 'Relays', does: 'Switches that cut the power to valves and motors.' },
      { key: 'indicator-lamps', name: 'Lamps', does: 'Show which button or detector started the shutdown.' },
      { key: 'reset-key', name: 'Reset key', does: 'Makes sure that only an authorised person can restart the plant.' },
      { key: 'battery', name: 'Battery', does: 'Keeps the panel working when the power fails.' },
      { key: 'siren', name: 'Siren', does: 'Warns everyone on the site.' },
    ],
    failures: [
      { name: 'Shutdown without a visible reason', sign: 'The plant stops, but no gas is found.', cause: 'A faulty detector or a damaged cable.', action: 'Treat it as real until the air has been checked. Then find the fault and reset the panel.' },
      { name: 'Reset does not work', sign: 'The panel stays in shutdown after the key is turned.', cause: 'A detector still reads gas, or a button is still pushed in.', action: 'Find out which one it is. Never bridge a detector to get the plant going.' },
    ],
    ifRemoved: 'Every valve and every motor would have to be stopped one by one while gas was escaping. Some of them stand right next to the danger.',
    learnMore: [
      { title: 'Safe when it breaks', text: 'The safety signals are always on while all is well. A cut cable or a loss of power looks just like a pressed button, so the plant stops. Engineers call this fail-safe.' },
      { title: 'What happens in the hours after', text: `With nothing taking gas, an empty gas holder would fill in about ${BALANCE.holderHours.toFixed(1)} hours. In practice it is already partly full, so the flare usually lights sooner. This is normal and shows that the system works.` },
      { title: 'Why it has its own cabinet', text: 'The computer that runs the plant every day can crash or be set wrongly. The shutdown system therefore usually has its own electronics. A fault in the one should not disable the other.' },
    ],
  },

  'esd-digestion': {
    purpose: `One of the red buttons of the ${ESD} system. It stands a few steps from the boiler, for people who work there or at the digesters.`,
    steps: [
      'Anyone who sees a gas leak, a fire or a burst pipe pushes the button. It stays pushed in.',
      'The signal runs through a buried cable to the shutdown panel, and the whole plant stops.',
      'For this area it means that the boiler goes out, no more slurry is pumped in and the dosing air stops.',
    ],
    parts: [
      { key: 'button', name: 'Red button', does: 'Large enough to hit with a gloved hand.' },
      { key: 'post', name: 'Post', does: 'Holds the button at a height where it is easy to see and reach.' },
      { key: 'cover', name: 'Hinged cover', does: 'Prevents pressing it by accident.' },
    ],
    failures: [
      { name: 'Hidden or blocked', sign: 'Parked machines or stored goods stand in front of the post.', cause: 'Nobody thought of it as a safety device.', action: 'Clear the space at once and mark it on the ground.' },
    ],
    ifRemoved: 'Someone at the digesters or the boiler would have to run to the control room first. A boiler flame near a gas leak does not leave that much time.',
    learnMore: [
      { title: 'What the button cannot do', text: 'It does not stop the bacteria. The digesters go on making gas for days. That is why gas from the digesters can still reach the gas holder and the flare after a shutdown.' },
    ],
  },

  'esd-holder': {
    purpose: `The button of the ${ESD} system that stands beside the gas main, close to the gas holder.`,
    steps: [
      'Pushing the button in breaks a safety signal that is normally always on.',
      'The main gas valve, only a few steps away, shuts at once. The gas in the holder can no longer reach the machines.',
      'The flare pipe stays open on purpose, so that the holder can still get rid of surplus gas.',
    ],
    parts: [
      { key: 'button', name: 'Red button', does: 'Starts the shutdown and stays pushed in until it is released.' },
      { key: 'post', name: 'Post', does: 'Stands on the side the wind usually comes from, so that gas tends to blow away from it.' },
      { key: 'sign', name: 'Sign', does: 'Shows from a distance what the button is for.' },
    ],
    failures: [
      { name: 'Water in the button box', sign: 'The panel reports a fault on the cable, or the plant stops for no reason.', cause: 'The rubber seal has aged in sun and rain.', action: 'Have the box dried and sealed, then test the button.' },
    ],
    ifRemoved: 'The spot next to the largest gas store would have no quick way to cut off the gas. The nearest other button is on the far side of the cleaning area.',
    learnMore: [
      { title: 'Press first, ask later', text: 'A shutdown without need costs some hours of production. A shutdown that comes too late can cost lives. In a well-run plant nobody is blamed for pressing the button in good faith.' },
    ],
  },

  'esd-upgrading': {
    purpose: `The button of the ${ESD} system at the corner between the upgrading unit and the dispatch area.`,
    steps: [
      'The noise of compressors and pumps makes shouting useless here, so the button is the quickest way to raise the alarm.',
      'The panel shuts the valve in front of the valve skid and stops the feed compressor and the vacuum pump.',
      'No more compressed gas comes in. What is left in the pipes is only a small amount.',
    ],
    parts: [
      { key: 'button', name: 'Red button', does: 'Gives the stop signal with one push.' },
      { key: 'post', name: 'Post', does: 'Stands at the edge of the area, on the way out rather than between the machines.' },
      { key: 'status-lamp', name: 'Lamp', does: 'Shows whether the button is ready or has been pressed.' },
    ],
    failures: [
      { name: 'Pressed by accident', sign: 'The plant stops, and this button is found pushed in.', cause: 'Somebody bumped into it while carrying something.', action: 'Check the area as if it were real. Then release the button and reset the panel.' },
    ],
    ifRemoved: 'People at the compressor and the vessels would have to pass the machines to reach another button. That could lead them straight past the leak.',
    learnMore: [
      { title: 'Why every button does the same', text: 'All the buttons stop the whole plant, not just their own area. In an emergency nobody should have to think about which button is the right one. The nearest one is always right.' },
    ],
  },

  'esd-dispatch': {
    purpose: `The button of the ${ESD} system beside the storage cylinders, between the high-pressure compressor and the filling point.`,
    steps: [
      'A driver or a filler sees a leaking hose or hears a loud hiss and pushes the button.',
      'The high-pressure compressor stops, and so does the filling of the truck.',
      'The stored gas stays in its cylinders. Everyone walks away across the wind, never through the gas. They meet on the side the wind comes from and wait for the all-clear.',
    ],
    parts: [
      { key: 'button', name: 'Red button', does: 'Starts the shutdown.' },
      { key: 'post', name: 'Post', does: 'Holds the button beside the path between the compressor and the trucks.' },
      { key: 'picture-sign', name: 'Picture sign', does: 'Explains the button without words, for drivers from other places.' },
    ],
    failures: [
      { name: 'Drivers do not know it', sign: 'A driver who is asked cannot point to the button.', cause: 'Drivers come from outside and may be here for the first time.', action: 'Show it to every new driver before the first filling.' },
    ],
    ifRemoved: 'The people who handle the hoses would have no button near them. High-pressure gas escapes so fast that every extra second counts.',
    learnMore: [
      { title: 'Why it is tested', text: 'A button that is never used can fail without anyone knowing. Plants therefore press each one on purpose at fixed times, and check that the valves really shut.' },
    ],
  },

  'electrical-panel': {
    purpose: 'Takes in electricity and shares it out to all the motors in the plant. Each one has its own switch and its own protection.',
    likeThis: 'Like the fuse box at home, only very much bigger.',
    steps: [
      'Electricity comes in through one main switch and flows into thick copper bars.',
      'From these bars a separate circuit goes to each area: feed, digesters, upgrading, digestate, dispatch, control room and fire pump.',
      'When the control room asks for a motor, a starter in the panel switches it on.',
      'If a motor jams or a cable is damaged, too much current flows. The breaker cuts off that one circuit within a moment.',
      'The rest of the plant goes on running, because every circuit is separate.',
    ],
    parts: [
      { key: 'main-breaker', name: 'Main switch', does: 'Cuts off the whole plant if it has to.' },
      { key: 'busbars', name: 'Copper bars', does: 'Carry the current along the whole row of cabinets.' },
      { key: 'feeder-breakers', name: 'Circuit breakers', does: 'One for each area. They switch off when the current is too high.' },
      { key: 'motor-starters', name: 'Motor starters', does: 'Switch the motors on and off, and bring the big ones up to speed gently.' },
      { key: 'overload-relays', name: 'Overload relays', does: 'Notice when a motor works too hard and stop it before it burns out.' },
      { key: 'earth-bar', name: 'Earth bar', does: 'Leads stray current safely into the ground instead of through a person.' },
      { key: 'cables', name: 'Outgoing cables', does: 'Run underground to each area.' },
      { key: 'ventilation', name: 'Ventilation fan', does: 'Carries away the heat of the equipment.' },
    ],
    failures: [
      { name: 'One circuit switches off', sign: 'A group of machines stops, for example the agitators of the primary digester.', cause: 'A jammed motor or a damaged cable has drawn too much current.', action: 'A qualified electrician finds the reason first. Switching it on again and again can start a fire.' },
      { name: 'A loose connection gets hot', sign: 'A burning smell, or a hot spot on a heat camera.', cause: 'A screw has worked loose over the years.', action: 'Have that circuit switched off and the connection repaired by an electrician.' },
      { name: 'Grid failure', sign: 'All the motors stop at the same time.', cause: 'The public supply has failed.', action: 'Check that the flare is ready. The digesters keep making gas, whether there is power or not.' },
    ],
    ifRemoved: 'No motor would turn. Nothing would be fed, stirred, cooled or compressed, and all the gas would end up in the flare.',
    learnMore: [
      { title: 'Why it stands far from the gas', text: 'Every switch makes a small spark when it opens. In air with enough biogas in it, one spark is enough to start an explosion. So the panel room stands on the side the wind usually comes from, well away from the gas. Motors near the gas are built so that they cannot light it.' },
      { title: 'Who uses the most', text: `On a normal day upgrading needs about ${Math.round(BALANCE.vpsaPowerKW)} kilowatts and the high-pressure compressor about ${Math.round(BALANCE.compressorPowerKW)}. The motor of each digester agitator is rated at ${d('agitatorPower')} kilowatts. Preparing the gas for sale takes more electricity than stirring the digesters.` },
    ],
  },

  // ---------------------------------------------------------------- fire water
  'fire-water-tank': {
    purpose: `Keeps about ${d('fireWaterVolume')} m³ of water that is used for nothing but fighting fires. It is there even when the normal water supply has failed.`,
    steps: [
      'The tank is filled once and then kept full. No machine in the plant may take water from it.',
      'A pipe near the bottom leads to the fire pump next door. Water flows to the pump by its own weight.',
      'When a hydrant is opened, the pump draws from here.',
    ],
    parts: [
      { key: 'shell', name: 'Tank', does: 'Holds the water above ground, so that it runs to the pump by itself.' },
      { key: 'outlet-nozzle', name: 'Outlet', does: 'The wide pipe to the fire pump.' },
      { key: 'level-gauge', name: 'Level gauge', does: 'Shows from outside whether the tank is full.' },
      { key: 'roof-vent', name: 'Roof vent', does: 'Lets air in when water is drawn quickly, so that the tank is not sucked in.' },
    ],
    failures: [
      { name: 'Not full', sign: 'The level gauge stands below its mark.', cause: 'A slow leak, or somebody used the water for cleaning.', action: 'Fill it up the same day and find out where the water went.' },
    ],
    ifRemoved: 'The hydrants would have nothing to give. Until the fire service arrived, nobody could cool a tank or put out burning grass.',
    learnMore: [
      { title: 'Why nobody sprays water on a gas flame', text: 'If a jet of burning gas is put out while gas still flows, the gas collects and can explode. So the first step is always to shut off the gas. Water is used to keep tanks and cylinders nearby cool, and to put out grass, wood and buildings.' },
    ],
  },

  'fire-pump': {
    purpose: 'Pushes water from the fire water tank into a buried pipe that serves all the hydrants. Without high pressure, a hose cannot throw water far enough.',
    likeThis: 'Like the heart of the fire water system: it is useless to have water if nothing pushes it round.',
    steps: [
      'On a normal day the pump stands still, full of water and ready to start.',
      'When someone opens a hydrant, the pressure in the buried pipe drops. A pressure switch notices this and starts the motor.',
      'Inside the pump a fast-turning wheel with curved blades throws the water outwards, which gives it pressure.',
      'The water flows through a non-return valve into the buried pipe and on to the open hydrant.',
      'The pump keeps running until a person stops it by hand. It must never switch itself off during a fire.',
    ],
    parts: [
      { key: 'motor', name: 'Electric motor', does: 'Drives the pump. It has its own cable straight from the electrical panel.' },
      { key: 'coupling', name: 'Coupling', does: 'Joins the motor to the pump.' },
      { key: 'impeller', name: 'Impeller', does: 'The spinning wheel that gives the water its pressure.' },
      { key: 'casing', name: 'Pump casing', does: 'A snail-shaped housing that guides the water to the outlet.' },
      { key: 'suction-pipe', name: 'Suction pipe', does: 'Brings water from the tank.' },
      { key: 'non-return-valve', name: 'Non-return valve', does: 'Keeps the buried pipe full and under pressure when the pump stands still.' },
      { key: 'pressure-switch', name: 'Pressure switch', does: 'Starts the pump when the pressure in the pipe drops.' },
      { key: 'control-box', name: 'Control box', does: 'Lets staff start the pump by hand, test it and stop it.' },
    ],
    failures: [
      { name: 'Does not start', sign: 'Nothing happens at the regular test run.', cause: 'No power, a faulty pressure switch or a pump that has rusted tight from standing still.', action: 'Repair it at once. Until then everyone on the site must know that the fire protection is down.' },
      { name: 'Runs but gives no pressure', sign: 'The motor turns, yet only a trickle comes out of the hydrant.', cause: 'There is air in the suction pipe, or the tank valve is shut.', action: 'Stop the pump, open the tank valve and let the air out.' },
    ],
    ifRemoved: 'Water would only run out of the hydrants under the small pressure of the tank. No jet could reach the roof of a digester.',
    learnMore: [
      { title: 'What if the power fails in a fire?', text: 'This model has a single electric pump with its own cable. Many real sites add a second pump with a diesel engine, which starts without any mains power. A fire and a power cut often come together.' },
      { title: 'Why it runs when nothing burns', text: 'The pump may stand still for years and then has to work at the first try. So it is started for a short time at regular intervals. This keeps its bearings and seals moving and shows faults while there is still time to repair them.' },
    ],
  },

  'hydrant-dispatch': {
    purpose: 'Gives fire crews water for the high-pressure compressor, the storage cylinders and the filling point.',
    steps: [
      'It is the first hydrant after the fire pump, so the water arrives here with the least loss of pressure.',
      'A crew connects its hoses to the outlets and opens the valve with the wheel on top.',
      'Their most urgent job here is to spray the storage cylinders, so that a fire nearby cannot heat them up.',
    ],
    parts: [
      { key: 'barrel', name: 'Standpipe', does: 'Brings water up from the buried pipe.' },
      { key: 'hose-outlets', name: 'Hose outlets', does: 'Standard couplings that fit the hoses of the fire service. More hoses hang in the red cabinet beside them.' },
      { key: 'valve-wheel', name: 'Hand wheel', does: 'Opens and closes the water.' },
      { key: 'impact-posts', name: 'Guard posts', does: 'Keep trucks from running into the hydrant.' },
    ],
    failures: [
      { name: 'Hit by a truck', sign: 'The hydrant leans, or water stands around its foot.', cause: 'Trucks turn and park in this part of the site.', action: 'Shut off this part of the pipe and replace the hydrant. The guard posts need a check too.' },
    ],
    ifRemoved: 'Hoses for the filling point would have to come from the upgrading area. That hydrant stands where the wind usually blows the smoke.',
    learnMore: [
      { title: 'Why it stands to the west', text: 'The wind here usually comes from the south-west. This hydrant stands on that side of the storage and the filling point, at some distance. A crew can connect hoses there without standing in the smoke or right beside the cylinders.' },
    ],
  },

  'hydrant-upgrading': {
    purpose: `Gives fire crews water on the east side of the feed compressor and the ${VPSA} vessels.`,
    steps: [
      'Water arrives through the buried pipe that has already passed the dispatch hydrant.',
      'The crew opens the hand wheel and sprays the vessels and pipes near a fire to keep the steel cool.',
      'They keep the water away from motors and cables until the electricity has been switched off.',
    ],
    parts: [
      { key: 'barrel', name: 'Standpipe', does: 'Rises from the buried pipe to a handy height.' },
      { key: 'hose-outlets', name: 'Hose outlets', does: 'Take several hoses at the same time. The red cabinet keeps them dry.' },
      { key: 'valve-wheel', name: 'Hand wheel', does: 'Opens the water slowly, so that the hoses do not jump.' },
    ],
    failures: [
      { name: 'Hand wheel stuck', sign: 'The wheel does not turn at the regular check.', cause: 'It has not been moved for years, and the thread has rusted.', action: 'Have it freed and greased, and turn it at fixed times from now on.' },
    ],
    ifRemoved: 'Crews could reach the upgrading unit from the west side only. If smoke or heat blocked that way, the vessels could not be cooled.',
    learnMore: [
      { title: 'Why steel must stay cool', text: 'Steel does not burn, but it loses much of its strength long before it melts. A hot vessel can burst at a pressure it holds easily when it is cold. A film of water on the outside keeps the steel strong.' },
    ],
  },

  'hydrant-holder': {
    purpose: 'Gives fire crews water for cooling the gas holder. It stands south-east of the holder, out of the path that smoke would usually take.',
    steps: [
      'If something burns nearby, the crew sprays a curtain of water between the fire and the holder.',
      'The water keeps the skin of the holder cool, so that it does not weaken and let gas out.',
      'The gas itself is not sprayed. Burning gas is controlled by shutting off its supply.',
    ],
    parts: [
      { key: 'barrel', name: 'Standpipe', does: 'Brings up water from the buried pipe.' },
      { key: 'hose-outlets', name: 'Hose outlets', does: 'Connect hoses with wide nozzles that make a water curtain. The red cabinet keeps them dry.' },
      { key: 'valve-wheel', name: 'Hand wheel', does: 'Opens and closes the water.' },
    ],
    failures: [
      { name: 'Standing in the smoke', sign: 'Smoke and heat from a fire at the holder blow over the hydrant.', cause: 'The wind has turned. It usually comes from the south-west and carries smoke past this hydrant, not over it.', action: 'Do not go there. Use another hydrant and bring the hoses in from the side the wind comes from.' },
    ],
    ifRemoved: `Nothing close by could cool the largest gas store of the plant. Heat could open its skin and set free up to ${holderVolume} m³ of biogas.`,
    learnMore: [],
  },

  'hydrant-digester': {
    purpose: 'Gives fire crews water at the back of the site, in the gap between the two digesters.',
    steps: [
      'From this spot hoses can reach the back of both digester roofs.',
      'It also serves the store for digestate solids next to it. Dry fibre can catch fire.',
      'The crew opens the hand wheel, and the fire pump starts as soon as the pressure in the pipe drops.',
    ],
    parts: [
      { key: 'barrel', name: 'Standpipe', does: 'Rises from the buried pipe behind the digesters.' },
      { key: 'hose-outlets', name: 'Hose outlets', does: 'Point both ways, so that hoses can be laid towards either tank. The red cabinet keeps them dry.' },
      { key: 'valve-wheel', name: 'Hand wheel', does: 'Opens and closes the water.' },
    ],
    failures: [
      { name: 'Buried under stored fibre', sign: 'Digestate solids or parked trailers stand around it.', cause: 'The store next door is full, and the pile has spread.', action: 'Clear it at once and mark the free space on the ground.' },
    ],
    ifRemoved: 'The back of the site would have no water at all. Hoses would have to be laid around the digesters, which takes far too long.',
    learnMore: [],
  },

  'hydrant-feed': {
    purpose: 'Gives fire crews water near the feed store and the shredder, where dry plants burn like hay.',
    steps: [
      'It is the last hydrant on the buried pipe, so the water has travelled the longest way to get here.',
      'In this area the main danger is an ordinary fire in grass or cotton stalk, not a gas fire.',
      'Water works well on such a fire. It cools the plants until they stop smouldering.',
    ],
    parts: [
      { key: 'barrel', name: 'Standpipe', does: 'Marks the end of the buried fire pipe.' },
      { key: 'hose-outlets', name: 'Hose outlets', does: 'Take hoses long enough to reach the feed bunker. The red cabinet keeps them dry.' },
      { key: 'valve-wheel', name: 'Hand wheel', does: 'Opens and closes the water.' },
    ],
    failures: [
      { name: 'Weak water jet', sign: 'At the test the jet is weaker than at all the other hydrants.', cause: 'A leak or a half-closed valve somewhere along the pipe. The last hydrant feels every loss before it.', action: 'Test the other hydrants one after another to find the place where the pressure is lost.' },
    ],
    ifRemoved: 'A small fire in the feed bunker could spread through the whole store before hoses arrived from the digester hydrant.',
    learnMore: [
      { title: 'One pipe or a ring?', text: 'In this model one pipe runs from hydrant to hydrant, and this is its end. If it breaks, everything behind the break is dry. Many real plants lay the pipe as a ring, so that water can arrive from two sides.' },
    ],
  },

  // ---------------------------------------------------------------- gas detectors
  'gd-boiler': {
    purpose: 'Watches for leaking gas around the fuel pipe of the boiler. Here a gas pipe ends at a flame that burns nearly all day, so even a small leak has something to light it.',
    steps: [
      'Air drifts through a fine mesh into the sensor. Inside, a beam of infrared light shines through it.',
      'Methane swallows part of this light. The sensor turns the loss into a reading.',
      `The reading is given in percent of the ${LEL}. At ${low}% a warning comes, and at ${high}% the plant shuts down.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures how much methane is in the air.' },
      { key: 'mesh', name: 'Mesh', does: 'Lets air in and keeps dust and insects out.' },
      { key: 'post', name: 'Post', does: 'Holds the sensor beside the fuel pipe, its flame arrestor and its shut-off valve.' },
      { key: 'cable', name: 'Signal cable', does: 'Sends the reading to the control room through a buried loop.' },
    ],
    failures: [
      { name: 'Blind sensor', sign: 'The reading stays at exactly zero, even when test gas is held to it.', cause: 'Dust or a coat of paint covers the mesh.', action: 'Clean or replace it, then test it again with test gas.' },
    ],
    ifRemoved: 'Gas from a loose joint at the boiler could reach the flame before anyone noticed. The first sign would be a fire.',
    learnMore: [
      { title: 'What the percentage means', text: `Methane needs to make up about ${d('methaneLEL')}% of the air before the mixture can burn. That point counts as 100% of the LEL. A reading of ${low}% therefore means only one-fifth of the way to danger. It leaves time to act.` },
    ],
  },

  'gd-holder': {
    purpose: 'Watches the gas holder, the largest store of gas on the site. It stands north-east of the holder, because the wind usually comes from the south-west and carries any leak this way.',
    steps: [
      'The sensor checks the air that has just blown past the holder, all the time.',
      `Its reading goes to the control room in percent of the ${LEL}.`,
      'If the relief valve of the holder blows gas out, this reading rises too. The wind has thinned the gas out by the time it gets here.',
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures methane in the air.' },
      { key: 'rain-shield', name: 'Rain shield', does: 'Keeps rain and splashes off the sensor.' },
      { key: 'post', name: 'Post', does: 'Holds the sensor downwind of the holder. The sensor sits low, because raw biogas does not rise like pure methane.' },
    ],
    failures: [
      { name: 'The wind hides a leak', sign: 'People smell rotten eggs, but the reading stays low.', cause: 'On some days the wind turns and blows the gas away from this post.', action: 'Believe the smell. Raise the alarm and walk away across the wind, never towards the holder. Then wait on the side the wind comes from.' },
    ],
    ifRemoved: 'A tear in the skin of the holder would go unseen until somebody smelled it. No other detector stands downwind of it this close.',
    learnMore: [
      { title: 'Where does leaking biogas go?', text: 'Methane alone is much lighter than air and rises quickly. Raw biogas also contains a lot of heavy carbon dioxide, so it weighs about the same as air. It does not rise away. It drifts with the wind and can stay near the ground.' },
    ],
  },

  'gd-cleaning': {
    purpose: 'Watches the blower, the scrubber, the gas cooler and the carbon filter. From the blower onwards the gas is under pressure, so a loose joint blows gas into the air.',
    steps: [
      'It stands north-east of the cleaning machines, where the usual wind carries any leaking gas.',
      `At ${low}% of the ${LEL} it gives a warning. People leave the area, and the operators look for the cause on their screens.`,
      `At ${high}% nobody has to decide any more. The plant shuts down by itself, and the main gas valve closes.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures methane in the air that drifts past.' },
      { key: 'warning-lamp', name: 'Warning lamp', does: 'Lights up on the spot, so that nobody walks into the gas.' },
      { key: 'post', name: 'Post', does: 'Holds the sensor in the usual path of the wind.' },
    ],
    failures: [
      { name: 'It rings, and it is real', sign: 'The reading climbs from minute to minute.', cause: 'A joint after the blower has come loose.', action: 'Press emergency stop and stay away. Trained people repair the joint after the reading is back near zero.' },
      { name: 'Reading drifts upwards', sign: 'It shows a small value all the time, on windy days as well.', cause: 'The sensor is ageing.', action: 'Check the area for a real leak first. Then have the sensor adjusted with test gas.' },
    ],
    ifRemoved: 'A leak behind the blower would grow until someone smelled it or a spark lit it. In the gas leak lesson of this app, this detector is what saves the plant.',
    learnMore: [
      { title: 'It does not measure the poison', text: `This sensor sees methane, not ${H2S}. Raw biogas can be poisonous long before it can burn. That is why people who work here also carry a small personal detector. It warns at about ${d('h2sPersonalAlarm')} parts per million of H2S.` },
    ],
  },

  'gd-vpsa': {
    purpose: `Watches the feed compressor, the inlet valve and the ${VPSA} vessels, where many pipe joints and fast valves stand close together.`,
    steps: [
      'Valves that move all day wear out faster than others, so small leaks are most likely here.',
      'Gas at higher pressure comes out of a small hole as a jet. It mixes with air and drifts east with the usual wind, to this post.',
      `The control room sees the reading in percent of the ${LEL}. A warning comes at ${low}% and a shutdown at ${high}%.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures methane in the air.' },
      { key: 'post', name: 'Post', does: 'Holds the sensor just east of the inlet valve.' },
      { key: 'junction-box', name: 'Junction box', does: 'Joins the sensor to the buried cable and keeps water out.' },
    ],
    failures: [
      { name: 'Mesh blocked by insects', sign: 'The reading hardly reacts to test gas.', cause: 'Wasps or spiders have built a nest in the opening.', action: 'Clear it and repeat the test. Regular tests are the only way to find this.' },
    ],
    ifRemoved: 'A worn valve seal on the skid could leak for days without notice. The machines are so loud that nobody would hear it hiss.',
    learnMore: [
      { title: 'A danger it cannot see', text: 'The off-gas of this unit is almost only carbon dioxide. It does not burn, and this sensor does not show it. But it pushes air away, and a person can faint in it without warning. That is why it leaves through a tall stack and not at ground level.' },
    ],
  },

  'gd-dispatch': {
    purpose: 'Watches the space between the high-pressure compressor and the storage cylinders. The pressure is higher here than anywhere else in the plant.',
    steps: [
      'At this pressure even a hole as fine as a hair lets out a lot of gas in a short time.',
      'The product is almost pure methane and much lighter than air, so a leak spreads upwards. The sensor sits well above the pipes.',
      `At ${low}% of the ${LEL} the operators are warned. At ${high}% the compressor and the filling are stopped at once.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures methane in the air above the pipes.' },
      { key: 'post', name: 'Tall post', does: 'Lifts the sensor to where light gas passes on its way up.' },
      { key: 'warning-lamp', name: 'Warning lamp', does: 'Warns people on the spot not to go nearer.' },
    ],
    failures: [
      { name: 'Out of date', sign: 'The sticker shows that the next test is overdue.', cause: 'The check was forgotten. Sensors slowly lose their strength.', action: 'Have it tested with gas of a known strength now, and write down the next date.' },
    ],
    ifRemoved: `A fine jet of ${CBG} cannot be seen, and after cleaning it has hardly any smell. People could walk straight into it.`,
    learnMore: [
      { title: 'Why the product has no smell', text: 'The rotten-egg smell of raw biogas comes from sulphur compounds, which have been taken out by now. Methane itself has no smell. So at this end of the plant, people cannot rely on their noses at all.' },
    ],
  },

  'gd-filling': {
    purpose: 'Watches the filling point, where hoses are joined and taken off several times a day and where drivers and engines are close by.',
    steps: [
      'Each time a hose is taken off, a small puff of gas can escape. The sensor reads it for a moment and falls back to zero.',
      `If the reading stays up or passes ${low}% of the ${LEL}, something is leaking and filling has to stop.`,
      `At ${high}% the shutdown panel stops the filling by itself.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Measures methane in the air beside the filling point.' },
      { key: 'post', name: 'Post', does: 'Stands clear of the trucks, so that it is not knocked over.' },
      { key: 'horn', name: 'Horn', does: 'Warns the driver, who cannot see the screens in the control room.' },
    ],
    failures: [
      { name: 'Short alarms at every hose change', sign: 'The reading jumps each time a truck leaves.', cause: 'The seal in the nozzle is worn, so too much gas escapes.', action: 'Have the seal replaced. Do not get used to the alarm and ignore it.' },
    ],
    ifRemoved: 'A leaking hose would only be noticed by ear. A truck engine started nearby could then light the gas.',
    learnMore: [
      { title: 'Why it is not enough on its own', text: 'The sensor stands north-east of the filling point, where the usual wind carries a leak. If the wind blows the other way, it sees a leak late or not at all. Checking every joint for leaks at each filling therefore stays necessary.' },
    ],
  },
};
