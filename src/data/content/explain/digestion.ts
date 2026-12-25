/**
 * Explanations for the digestion section: the two digesters with everything in and on them, the heating loop,
 * and the gas holder. Text only. Every number is read from design.ts or balance.ts.
 */
import { BALANCE } from '../../balance';
import { d } from '../../design';
import type { Explanation, ExplanationSet } from './types';

const n = (x: number, digits = 0): string => x.toLocaleString('en-GB', { maximumFractionDigits: digits });
const pct = (x: number, digits = 0): string => n(x * 100, digits);

/** Pieces that all five digester agitators share, because they are the same machine. */
const agitatorParts: Explanation['parts'] = [
  { key: 'mast', name: 'Mast', does: 'A steel post from the floor to the roof area that holds the agitator in place.' },
  { key: 'carriage', name: 'Sliding carriage', does: 'Lets the agitator sit higher or lower on the mast.' },
  { key: 'motor', name: 'Sealed motor', does: 'Runs under the surface. The slurry around it keeps it cool.' },
  { key: 'gearbox', name: 'Gearbox', does: 'Turns the fast motor speed into slow, strong movement.' },
  { key: 'propeller', name: 'Propeller', does: 'Large blades that push the slurry along without chopping it.' },
  { key: 'cable', name: 'Power cable', does: 'Brings electricity through a gas-tight seal.' },
];

export const digestion: ExplanationSet = {
  // ------------------------------------------------------------ primary digester
  'primary-digester': {
    purpose: `A warm, stirred, airless tank where bacteria turn feed into biogas. About ${pct(d('primaryGasShare'))}% of the gas in the plant is made here. Biogas is mostly methane, the part that burns, and carbon dioxide.`,
    likeThis: 'The stomach of a cow, made very large. Both are warm, wet, dark and without air, and both are full of bacteria that eat grass.',
    steps: [
      'The feed pump pushes fresh slurry (feed mixed with liquid) in low down, below the surface. That way no air gets in.',
      `Agitators (large, slow stirrers) fold it into the warm slurry, and heating pipes hold the tank at about ${n(d('digesterTemp'))} °C.`,
      'One group of bacteria breaks grass, dung and press mud down into simple acids.',
      'A second group eats the acids and gives off methane and carbon dioxide.',
      'The gas bubbles up into the space under the roof and flows through a pipe to the gas holder.',
      'As fresh slurry comes in, about the same amount of digested slurry flows over into the secondary digester.',
    ],
    parts: [
      { key: 'wall', name: 'Concrete wall', does: `Holds back about ${n(BALANCE.primaryVolume)} cubic metres of slurry.` },
      { key: 'insulation', name: 'Insulation and cladding', does: 'A thick warm coat, with thin metal sheet outside to keep rain off it.' },
      { key: 'floor', name: 'Floor', does: 'A concrete slab. Sand that slips past the stone trap slowly collects on it.' },
      { key: 'membrane-roof', name: 'Membrane roof', does: 'A flexible, gas-tight cover. The light pressure of the gas holds it up like a dome.' },
      { key: 'gas-space', name: 'Gas space', does: 'Room above the slurry where gas gathers, with some height to spare for foam.' },
      { key: 'slurry', name: 'Slurry', does: 'Feed, water and living bacteria. On the opened wall, green marks the normal level, amber the alarm and red the point where the feed pump stops.' },
      { key: 'feed-pipe', name: 'Feed pipe', does: 'Brings in fresh slurry near the floor.' },
      { key: 'overflow-pipe', name: 'Overflow pipe', does: 'Leads digested slurry to the secondary digester. Its opening lies below the surface, so gas cannot escape through it.' },
      { key: 'gas-outlet', name: 'Gas outlet', does: 'Sits at the top of the wall, above the normal reach of the foam.' },
      { key: 'sight-glass', name: 'Sight glass', does: 'A thick window where the operator can look for foam or a floating crust.' },
      { key: 'centre-post', name: 'Centre column', does: 'Carries wooden beams that catch the roof if the gas pressure ever drops.' },
      { key: 'walkway', name: 'Ladder and platform', does: 'Gives safe access to the sight glass, the relief valve and the sensors at the roof edge.' },
    ],
    failures: [
      { name: 'Turning acidic', sign: 'Acids climb first. The pH (how acid the slurry is) falls later. The gas then holds less methane.', cause: 'Too much feed, or a tank that is too cold. Acids form faster than the methane-making bacteria can eat them.', action: 'Cut the feed and correct the cause. Add a buffer, such as sodium bicarbonate (baking soda), to soak up acid.' },
      { name: 'Foaming', sign: 'The foam reading rises, then the gas pressure.', cause: 'A bad batch of feed, sour slurry, or stirring too fast.', action: 'Add antifoam (a liquid that bursts the bubbles), drop the bad batch, feed less and stir more slowly.' },
      { name: 'Cooling down', sign: 'The temperature slips by a fraction of a degree each day, then gas output falls.', cause: 'No hot water, usually because the hot water pump or the boiler has stopped.', action: 'Bring the heating back and feed less until the tank is warm again.' },
      { name: 'Overfilling', sign: 'The level alarm sounds, and then the feed pump stops by itself.', cause: 'The overflow pipe to the secondary digester is blocked.', action: 'Stop feeding and have the pipe flushed clear.' },
    ],
    ifRemoved: 'All the feed would have to go to the secondary digester. That is more than it can eat, so it would turn sour. After some weeks there would be almost no gas, and nothing after it would have work to do.',
    learnMore: [
      { title: 'Two teams of bacteria', text: 'The first team is tough and works fast. It turns feed into VFA (volatile fatty acids, the sour stage of digestion). The second team turns those acids into methane. It grows slowly and dislikes cold, acid and sudden change. Most digester trouble starts when the first team runs ahead of the second. Strictly speaking, the methane makers are archaea, a separate family of tiny living things. This app calls them bacteria to keep it simple.' },
      { title: 'How long the slurry stays', text: `Slurry spends about ${n(BALANCE.hrtPrimary)} days here on average, then moves on. This is called retention time. If it were much shorter, the slow methane team would be washed out faster than it can grow.` },
      { title: 'How much it can eat', text: `Loading is measured in kilograms of volatile solids (the part of dry feed that is not ash) per cubic metre of tank per day. Here it is about ${n(BALANCE.olrPrimary, 1)}. Above about ${n(d('olrMax'))} the risk of turning sour grows. So this tank works close to its limit, and extra feed has to be added with care.` },
      { title: 'Never go inside', text: 'The gas in a digester can burn, it holds no oxygen to breathe, and its hydrogen sulphide can kill within minutes. Gas stays trapped in the sludge even after a tank has been emptied. Only specially trained crews, with air supply and rescue ready, enter one.' },
    ],
  },

  'agitator-p1': {
    purpose: 'Stirs the back of the primary digester, the side furthest from the feed pipe. Without it, this area would go still and make far less gas.',
    likeThis: 'A slow ship propeller that pushes water along while the ship stays tied up.',
    steps: [
      'A sealed electric motor sits under the slurry (feed mixed with liquid) on a steel mast.',
      'A gearbox slows the motor down, so the big propeller turns gently and does not harm the bacteria.',
      'The propeller pushes a broad stream of slurry along the curve of the wall.',
      'Together with the other two agitators, it keeps the whole tank turning in a slow circle.',
      'The movement brings fresh food and heat from the front of the tank to the bacteria at the back.',
    ],
    parts: [...agitatorParts, { key: 'mast-foot', name: 'Mast foot', does: 'Fixes the mast to the tank floor at the back of the tank.' }],
    failures: [
      { name: 'No power', sign: 'The agitator alarm sounds and all three primary agitators stop together.', cause: 'A fault in the electrical supply they share.', action: 'Repair the supply, then restart slowly. Still slurry holds trapped gas, and a fast start lets it all out at once.' },
      { name: 'Dead corner', sign: 'Gas output falls slowly although feed and temperature are normal.', cause: 'This agitator turns too slowly or sits at the wrong height, so solids settle at the back.', action: 'Check its speed and height, and compare its power use with the other two.' },
    ],
    ifRemoved: 'The back of the tank would turn into a dead zone. Solids would settle there and take up room. Fresh slurry would spend less time in the part of the tank that still works, so less gas would be made.',
    learnMore: [
      { title: 'Why the motor is under the slurry', text: 'The space above holds gas that can burn. Below the surface there is no air, so there is nothing for a spark to light. The motor is sealed as well. This model shows agitators on masts. Other plants use long shafts through the wall or the roof.' },
      { title: 'What stirring costs', text: `Each digester agitator has a motor of about ${n(d('agitatorPower'))} kilowatts. That is as much power as several electric kettles. So many plants stir in turns, and not at full speed all day. In the model you can slow the agitators and watch what happens.` },
    ],
  },

  'agitator-p2': {
    purpose: 'Stirs the side of the primary digester nearest to the feed pipe. It spreads each new portion of slurry (feed mixed with liquid) before it can gather in one sour lump.',
    likeThis: 'Stirring sugar into tea. Without stirring, it sits in one place.',
    steps: [
      'Fresh slurry comes in from the feed pump. It is cooler than the tank and full of uneaten food.',
      'The propeller pushes a strong stream past that spot and carries the new slurry away.',
      'The fresh food is thinned out among slurry that is already full of bacteria.',
      'Acid that forms from the easy parts of the feed is spread out too, so no corner turns sour.',
      'The stream also flows past the sensors for temperature and pH (how acid the slurry is). So they measure mixed slurry and not a still pocket.',
    ],
    parts: [...agitatorParts, { key: 'mast-foot', name: 'Mast foot', does: 'Fixes the mast to the floor, in the path of the incoming feed.' }],
    failures: [
      { name: 'Fibre around the propeller', sign: 'The motor uses more power while the slurry moves less.', cause: 'Long, badly shredded grass. This agitator meets fresh feed first, so it catches the most.', action: 'Run it backwards for a moment to throw the fibre off. If that fails, a trained crew lifts it out.' },
      { name: 'Jumping sensor readings', sign: 'Temperature and pH jump each time the feed pump runs.', cause: 'Fresh slurry is not being mixed in, so it reaches the sensors in lumps.', action: 'Check whether the agitator is really pushing, and feed in smaller portions until it is.' },
      { name: 'No power', sign: 'The agitator alarm sounds and all three primary agitators stop.', cause: 'A fault in the electrical supply they share.', action: 'Feed less at once, because fresh slurry now piles up at the inlet. Restart slowly after the repair.' },
    ],
    ifRemoved: 'Cool, fresh slurry would collect around the feed pipe. That corner would turn sour while bacteria elsewhere went hungry. Some of the new feed could drift to the overflow pipe before it had been digested.',
    learnMore: [
      { title: 'Fast is not better', text: 'The two teams of bacteria live close together and pass food to each other. Hard stirring tears these groups apart and whips up foam. A slow stream that keeps everything moving is enough.' },
    ],
  },

  'agitator-p3': {
    purpose: 'Stirs the side of the primary digester nearest to the overflow pipe and the gas outlet. It breaks up floating fibre there, so that both openings stay clear.',
    likeThis: 'Pushing the skin on hot milk back under with a spoon.',
    steps: [
      'Gas bubbles stick to grass fibre in the slurry (feed mixed with liquid) and lift it to the surface.',
      'The propeller draws the floating fibre down and mixes it back in.',
      'The movement shakes bubbles loose, so gas rises into the roof space steadily.',
      'Slurry that reaches the overflow pipe is evenly mixed, not a plug of fibre.',
      'The stream also passes the place where the heating pipes come in and carries fresh heat away from them.',
    ],
    parts: [...agitatorParts, { key: 'mast-foot', name: 'Mast foot', does: 'Fixes the mast to the floor on the overflow side.' }],
    failures: [
      { name: 'Floating crust', sign: 'A dry, matted layer can be seen through the sight glass. Gas comes in bursts.', cause: 'Stirring was too weak for several days, so fibre floated up and dried.', action: 'Raise the speed in small steps, so the crust softens and breaks up without releasing all its gas at once.' },
      { name: 'Worn shaft seal', sign: 'The moisture alarm inside the motor sounds.', cause: 'Sand in the slurry wears the seal where the shaft leaves the motor.', action: 'Switch the agitator off before water ruins it, and call the trained crew to lift it out.' },
      { name: 'No power', sign: 'The agitator alarm sounds and all three primary agitators stop.', cause: 'A fault in the electrical supply they share.', action: 'Repair the supply and restart slowly. A fast start would send a rush of gas to the outlet and could open the relief valve.' },
    ],
    ifRemoved: 'Fibre would gather on this side and form a crust. It could plug the overflow pipe, which would raise the level until the feed pump stopped. Gas held under the crust would break out in bursts.',
    learnMore: [
      { title: 'What happens if all three stop', text: `The gas output does not stop at once. Mixing fades over hours, and digestion falls to about ${pct(d('stoppedMixingContact'))}% of its normal speed. Without any stirring, a crust forms in about ${n(d('crustGrowthTime'))} days. Meanwhile bubbles stay stuck in the slurry. That is why the restart has to be gentle.` },
    ],
  },

  'primary-heating-coils': {
    purpose: `Hot water pipes inside the primary digester that keep it at about ${n(d('digesterTemp'))} °C. Most of their heat goes into warming the fresh slurry (feed mixed with liquid), which comes in cooler than the tank.`,
    likeThis: 'A room radiator, but under slurry instead of in air.',
    steps: [
      `Water at about ${n(d('hotWaterSupply'))} °C comes from the boiler, through the heating control valve.`,
      'It flows through rings of pipe fixed around the inside of the wall, below the surface.',
      'Heat passes through the steel into the slurry. The water and the slurry never touch.',
      'The agitators (stirrers) keep slurry moving past the pipes, so the heat spreads through the whole tank.',
      `The water goes back to the boiler at about ${n(d('hotWaterReturn'))} °C and is heated again.`,
    ],
    parts: [
      { key: 'pipe-rings', name: 'Pipe rings', does: 'Carry the hot water around the inside of the tank.' },
      { key: 'supply-pipe', name: 'Supply pipe', does: 'Brings hot water in from the boiler.' },
      { key: 'return-pipe', name: 'Return pipe', does: 'Takes the cooler water back.' },
      { key: 'wall-brackets', name: 'Wall brackets', does: 'Hold the pipes a little away from the wall, so slurry can flow behind them.' },
      { key: 'wall-sleeves', name: 'Wall sleeves', does: 'Sealed openings where the pipes pass through the concrete.' },
    ],
    flowNote: `On a normal day these pipes give about ${n(BALANCE.heatDemandPrimary)} kilowatts of heat. Fresh slurry takes nearly all of it. Only a small part makes up for heat lost through the walls and roof.`,
    failures: [
      { name: 'No hot water', sign: 'The hot water alarm sounds. The tank then cools by a fraction of a degree each day.', cause: 'The hot water pump or the boiler has stopped.', action: 'Start the standby pump or get the boiler going, and feed less until the tank is warm.' },
      { name: 'Slurry baked onto the pipes', sign: 'The control valve is wide open but the tank stays cool. The water comes back hotter than usual.', cause: 'The water was too hot, or stirring stopped, so slurry dried onto the steel and now insulates it.', action: 'Keep the water temperature moderate and the agitators running. Cleaning has to wait until the tank is next emptied.' },
      { name: 'Leaking pipe', sign: 'The heating loop keeps losing water and has to be topped up.', cause: 'Rust or a cracked weld inside the tank.', action: 'Shut off the leaking ring. The other rings have to carry the load until a repair is possible.' },
    ],
    ifRemoved: `The tank would cool towards the temperature of the incoming slurry. Just below ${n(d('digesterTemp'))} °C, the methane-making bacteria lose about ${pct(d('methanogenTempEffect'))}% of their speed for every degree. Acids would build up, the tank would turn sour, and gas would nearly stop.`,
    learnMore: [
      { title: 'Why not use hotter water?', text: 'Slurry touching a very hot pipe would bake onto it like milk in a pan. The layer then blocks the heat. Many pipes with moderately warm water work better than a few very hot ones.' },
      { title: 'A big tank is slow', text: 'Thousands of tonnes of slurry warm up and cool down very slowly. If heating fails, the operator has days to repair it. But warming a cold tank back up takes days as well.' },
    ],
  },

  'pvrv-primary': {
    purpose: 'Protects the roof of the primary digester. It lets gas out if the pressure gets too high, and lets air in if suction could pull the roof down.',
    likeThis: 'The weighted valve on a pressure cooker, plus a second one that works the other way round.',
    steps: [
      `On a normal day both discs rest on their seats and the valve is shut. The gas presses with only about ${n(d('gasHolderPressure'))} mbar (millibar, a thousandth of a bar).`,
      `If the pressure reaches about ${n(d('pvrvPressure'))} mbar, the gas lifts the pressure disc and escapes all round, under the rain cap.`,
      'When the pressure drops again, the weight of the disc closes it.',
      `If gas is drawn out faster than it is made, the roof space comes under suction. At about ${n(Math.abs(d('pvrvVacuum')))} mbar of suction, the vacuum disc opens and lets outside air in.`,
      'The valve needs no electricity and no person, so it also works in a power cut.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'The metal body that holds both discs.' },
      { key: 'pressure-disc', name: 'Pressure disc', does: 'Lifts to let gas out.' },
      { key: 'vacuum-disc', name: 'Vacuum disc', does: 'Opens to let air in.' },
      { key: 'disc-weights', name: 'Disc weights', does: 'Set the pressure at which each disc moves.' },
      { key: 'seats', name: 'Seats', does: 'Smooth rings that the discs close against.' },
      { key: 'vent-outlet', name: 'Vent outlet', does: 'Lets escaping gas out all round, under the rain cap. The wind carries it away from the roof.' },
      { key: 'rain-cap', name: 'Rain cap', does: 'Keeps rain, leaves and birds out.' },
      { key: 'roof-flange', name: 'Mounting ring', does: 'The gas-tight joint between the valve and the roof.' },
    ],
    failures: [
      { name: 'Valve is blowing gas', sign: 'The relief valve alarm sounds and there may be a gas smell.', cause: 'Gas cannot leave by its normal pipe. Foam has choked the outlet, or the gas valve is shut.', action: 'Keep people and sparks away. Cut the feed and clear the way for the gas. The valve is doing its job, so never block it.' },
      { name: 'Stuck shut', sign: 'The pressure passes the opening point, but the valve stays closed.', cause: 'Dried foam or sulphur has glued the disc to its seat.', action: 'Treat it as an emergency. Clear the area, stop feeding, and get trained help.' },
      { name: 'Does not close fully', sign: 'A gas smell near the valve at normal pressure.', cause: 'Dirt on the seat, or a bent disc.', action: 'Keep ignition sources away and have the valve cleaned or replaced.' },
    ],
    ifRemoved: 'Nothing would protect the roof. If foam choked the gas pipe, rising pressure could tear the membrane. Strong suction could drag it down onto the slurry (feed mixed with liquid). Either way, a large cloud of gas could escape. It is poisonous, and it can burn or explode.',
    learnMore: [
      { title: 'A last resort, not a way out', text: `The flare is meant to deal with surplus gas. It starts when the gas holder is about ${pct(d('flareStartLevel'))}% full. This valve should open only when gas cannot get out of the digester by its normal pipe. Gas that leaves here is not burned. That wastes methane, which also warms the climate strongly.` },
      { title: 'Is letting air in not dangerous?', text: `Methane burns in air only when the mix is right, starting at about ${n(d('methaneLEL'), 1)}% methane. A little air in a roof full of gas leaves far too much methane to burn. Even so, more air brings the mix closer to danger, so the operator has to end the suction quickly.` },
    ],
  },

  'tt-primary': {
    purpose: 'Measures the temperature of the slurry (feed mixed with liquid) in the primary digester. The heating control valve follows this reading.',
    steps: [
      'A metal pocket reaches through the wall into the slurry.',
      'Inside it sits a thin piece of platinum. Its electrical resistance rises as it gets warmer.',
      `The control system compares the reading with the target of ${n(d('digesterTemp'))} °C and lets in more or less hot water.`,
    ],
    parts: [
      { key: 'pocket', name: 'Protective pocket', does: 'A closed steel tube, so the sensor can be changed without emptying the tank.' },
      { key: 'sensor-rod', name: 'Sensor rod', does: 'Holds the platinum element at its tip.' },
      { key: 'connection-head', name: 'Connection head', does: 'The small box outside the wall where the cable starts.' },
    ],
    failures: [
      { name: 'Wrong reading', sign: 'The sensor disagrees with a thermometer held in a fresh sample.', cause: 'A loose wire, or a thick crust on the pocket.', action: 'Set the hot water valve by hand and check samples until the sensor is repaired.' },
      { name: 'Reading is right and too low', sign: 'The cold digester alarm sounds.', cause: 'Heating has failed, or a lot of cool slurry went in quickly.', action: 'Check the hot water pump and the boiler first, and feed less.' },
    ],
    ifRemoved: 'The heating valve would work blind. The tank could cool for days before falling gas output gave it away. It could also overheat, and the methane-making bacteria die quickly when it is too hot.',
    learnMore: [
      { title: 'One point in a very large tank', text: 'The sensor feels only the slurry around its tip. While the agitators (stirrers) run, that is a fair picture of the whole tank. If they stop, the reading may look normal while the rest of the tank is cooler.' },
    ],
  },

  'ph-primary': {
    purpose: 'Measures pH, a scale of how acid or alkaline the slurry (feed mixed with liquid) is. A falling pH means that acids are winning, and that the methane-making bacteria are in danger.',
    steps: [
      'A glass tip sits in the slurry just inside the wall of the primary digester.',
      'Acid changes a tiny voltage across the glass. The meter turns that voltage into a pH number.',
      `A healthy tank reads about ${n(d('digesterPH'), 1)}. The control room gets an alarm when it falls too low, and a stronger one if it keeps falling.`,
    ],
    parts: [
      { key: 'glass-tip', name: 'Glass tip', does: 'The part that senses acid.' },
      { key: 'probe-body', name: 'Probe', does: 'Holds the tip and the liquid it needs to work.' },
      { key: 'retractable-holder', name: 'Pull-out holder', does: 'Lets staff draw the probe back and close a valve behind it for cleaning.' },
      { key: 'transmitter', name: 'Transmitter', does: 'Shows the pH and sends it to the control room.' },
    ],
    failures: [
      { name: 'Reading drifts', sign: 'The pH changes slowly, but a fresh sample tested by hand does not.', cause: 'Slurry coats the glass, or the probe is old.', action: 'Clean the probe and check it against liquids of known pH.' },
      { name: 'Real drop in pH', sign: 'The probe and the hand test both show the fall, and gas output drops too.', cause: 'Overfeeding or a cold tank has let acids build up.', action: 'Cut the feed at once. Add a buffer such as sodium bicarbonate (baking soda), which soaks up acid.' },
    ],
    ifRemoved: 'The operator would lose one of the signs of a sour tank. Only samples from the laboratory, and gas output that drops late, would show that acids were winning.',
    learnMore: [
      { title: 'pH is a late warning', text: `Slurry contains natural buffers that soak up acid. While they last, the pH hardly moves. A better early sign is the ratio of VFA (volatile fatty acids, the sour stage of digestion) to alkalinity, which measures those buffers. On a normal day the ratio is about ${n(d('vfaAlkRatio'), 2)}. This plant raises an alarm at ${n(d('vfaAlkAlarm'), 1)}, days before the pH falls.` },
    ],
  },

  'lt-primary': {
    purpose: 'Watches two things from the roof of the primary digester. One is how high the slurry (feed mixed with liquid) stands. The other is whether foam is rising on top of it.',
    steps: [
      'A radar pulse goes down, bounces off the slurry and comes back. The time it takes gives the level.',
      'A separate foam probe hangs above the surface and sends a signal when foam touches it.',
      `The slurry normally stands at about ${n(d('digesterLiquidDepth'), 1)} metres. At ${n(d('levelAlarm'), 1)} metres an alarm sounds. At ${n(d('levelTrip'), 1)} metres the feed pump is stopped automatically.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Sends the radar pulse and works out the level.' },
      { key: 'antenna', name: 'Antenna', does: 'Aims the pulse at the surface.' },
      { key: 'foam-probe', name: 'Foam probe', does: 'A hanging rod that senses foam by touch.' },
      { key: 'roof-nozzle', name: 'Roof nozzle', does: 'The gas-tight opening that holds the instrument.' },
    ],
    failures: [
      { name: 'High level', sign: 'The level climbs steadily, and then the feed pump stops by itself.', cause: 'The overflow pipe to the secondary digester is blocked, or its valve is closed.', action: 'Leave the feed off and have the pipe cleared. Never bypass the automatic stop.' },
      { name: 'False foam alarm', sign: 'The foam alarm stays on, but no foam can be seen through the sight glass.', cause: 'Dried slurry bridges the foam probe.', action: 'Check the gas pressure too. If it is normal, have the probe cleaned.' },
    ],
    ifRemoved: 'A blocked overflow pipe or a rush of foam would go unseen. Slurry or foam could reach the gas outlet, choke it, and force the relief valve open.',
    learnMore: [
      { title: 'High level and high foam are different', text: 'A high level means too much slurry, so the answer is to stop feeding and clear the way out. Foam is mostly gas bubbles with thin skins. The slurry below may stand at its normal height. The answer to foam is antifoam and gentler stirring.' },
    ],
  },

  'pt-primary': {
    purpose: 'Measures the gas pressure under the roof of the primary digester. If it rises, gas is not getting away to the gas holder.',
    steps: [
      'Gas presses on a thin metal disc inside the meter.',
      'The disc bends very slightly, and a sensor turns that into a pressure reading.',
      'The operator compares it with the pressure in the gas holder. A small difference is normal, because it is what pushes gas along the pipe.',
    ],
    parts: [
      { key: 'meter-body', name: 'Meter body', does: 'Holds the sensor and its electronics.' },
      { key: 'sensing-disc', name: 'Sensing disc', does: 'The thin disc that bends under pressure.' },
      { key: 'connecting-tube', name: 'Connecting tube', does: 'Leads gas from the roof space to the disc.' },
    ],
    failures: [
      { name: 'Pressure too high', sign: 'The reading climbs towards the relief valve setting.', cause: 'Foam is choking the gas outlet, or the gas valve is not fully open.', action: 'Look at the foam reading and the valve position, and cut the feed so less gas is made.' },
      { name: 'Water in the tube', sign: 'The reading jumps or sticks.', cause: 'The gas is warm and wet, so water collects in the tube.', action: 'Have the tube drained by trained staff. The gas behind it is poisonous and can burn.' },
    ],
    ifRemoved: 'The first sign of a choked gas pipe would be the relief valve opening. By then biogas would already be escaping into the air.',
    learnMore: [
      { title: 'Very small pressures', text: `The normal pressure is only about ${n(d('gasHolderPressure'))} mbar (millibar, a thousandth of a bar). You could hold that back with your hand over a small hole. But a roof has a very large area, so even a small extra pressure pushes on it with great force.` },
    ],
  },

  // ------------------------------------------------------------ secondary digester
  'secondary-digester': {
    purpose: `Gives the slurry (digesting feed and liquid) a second, quieter stay. The food that is left is digested here. About ${pct(1 - d('primaryGasShare'))}% of the gas in the plant comes from this tank.`,
    likeThis: 'Letting a stew simmer on after the main cooking. The tough pieces need the extra time.',
    steps: [
      'Slurry flows over from the primary digester as fast as new feed pushes it out.',
      'It is already warm, so the heating pipes only replace what escapes through the walls and roof.',
      'Bacteria that came along with it work on the tough fibres that are left.',
      'Gas rises under the roof and leaves through its own pipe to the gas holder.',
      'The digestate pump draws finished slurry from near the floor and keeps the level steady. From here on it is called digestate.',
    ],
    parts: [
      { key: 'wall', name: 'Concrete wall', does: `Holds about ${n(BALANCE.secondaryVolume)} cubic metres, somewhat less than the primary digester.` },
      { key: 'insulation', name: 'Insulation and cladding', does: 'Keeps heat in. Heat loss is almost the only reason this tank needs heating.' },
      { key: 'floor', name: 'Floor', does: 'Carries the tank. Fine sand settles here.' },
      { key: 'membrane-roof', name: 'Membrane roof', does: 'A flexible, gas-tight cover held up by the light gas pressure.' },
      { key: 'gas-space', name: 'Gas space', does: 'Collects the last of the gas.' },
      { key: 'slurry', name: 'Slurry', does: 'Thinner than in the primary digester, because part of the solids has already become gas.' },
      { key: 'inlet-pipe', name: 'Inlet pipe', does: 'Brings slurry from the primary digester. It ends below the surface.' },
      { key: 'outlet-pipe', name: 'Outlet pipe', does: 'Near the floor on the far side, so digestate leaves together with some of the sand.' },
      { key: 'gas-outlet', name: 'Gas outlet', does: 'At the top of the wall, leading to the gas holder.' },
      { key: 'manhole', name: 'Manhole', does: 'A bolted door. It is only opened after the tank has been emptied and made safe by a trained crew.' },
    ],
    failures: [
      { name: 'Level rises', sign: 'The level reading climbs, and less digestate reaches the separator (the press after this tank).', cause: 'The digestate pump has stopped, or its line is blocked.', action: 'Restore the pump. If that takes long, stop feeding, because the primary digester will fill next.' },
      { name: 'Sour slurry arrives', sign: 'Its pH (how acid it is) falls some days after the primary digester has turned acidic.', cause: 'Unfinished acids are carried over from the first tank.', action: 'Treat the primary digester first. This tank recovers once the acids stop coming.' },
      { name: 'Sand fills the tank', sign: 'Over the years, gas output slips although feed and temperature stay the same.', cause: 'Sand and grit have settled and taken up space, so slurry stays for less time.', action: 'Plan to have the tank emptied and cleaned by a specialist crew.' },
    ],
    ifRemoved: `Slurry would leave after about ${n(BALANCE.hrtPrimary)} days instead of ${n(BALANCE.hrtTotal)}. Much of the last gas would then form in the liquid tank, where nothing collects it. The plant would sell less, and methane would leak into the air.`,
    learnMore: [
      { title: 'Why two tanks and not one big one?', text: 'In a stirred tank, new feed spreads everywhere at once. So a little of it finds the way out within hours, almost untouched. With a second tank, most of that early leaver is caught and digested after all.' },
      { title: 'A gentler place', text: 'The easy food has gone, so little acid forms here and the slurry foams less. That is why two agitators (stirrers) are enough, and why this tank rarely turns sour first.' },
      { title: 'Just as dangerous inside', text: 'Less gas does not mean less danger. The space under the roof is full of biogas, with no oxygen to breathe and with poisonous hydrogen sulphide. Nobody looks in or climbs in without a specialist crew.' },
    ],
  },

  'agitator-s1': {
    purpose: 'Stirs the side of the secondary digester where slurry (digesting feed and liquid) arrives from the primary digester. It stops that slurry from taking a shortcut to the outlet.',
    likeThis: 'A traffic officer at a busy entrance who sends people the long way round.',
    steps: [
      'Slurry comes in through the overflow pipe, near the surface.',
      'The propeller catches it and sends it around the tank along the wall.',
      'On the way, it mixes with slurry that has already been here for days.',
      'So most pieces of fibre get their share of extra time before they reach the outlet.',
    ],
    parts: [...agitatorParts, { key: 'mast-foot', name: 'Mast foot', does: 'Fixes the mast to the floor on the inlet side.' }],
    failures: [
      { name: 'Agitator stops', sign: 'Its power use drops to zero. Later, the liquid that leaves the tank still bubbles strongly.', cause: 'The motor has switched itself off, or its cable is damaged.', action: 'Repair it and restart slowly, so trapped gas comes out bit by bit.' },
      { name: 'Set at the wrong height', sign: 'Fibre floats near the inlet although the motor runs normally.', cause: 'The propeller sits too deep to pull the floating layer down.', action: 'Have the trained crew raise it on its mast.' },
    ],
    ifRemoved: 'Slurry could drift from inlet to outlet along the shortest path. Some of it would leave with gas still to give, while older slurry stood still on the other side.',
    learnMore: [
      { title: 'Why only two agitators here', text: `Slurry leaving this tank is about ${pct(BALANCE.digestateTS)}% dry matter, compared with ${pct(BALANCE.slurryTS)}% when it entered the primary digester. Thinner slurry is easier to move, so two agitators do what takes three next door.` },
    ],
  },

  'agitator-s2': {
    purpose: 'Stirs the far side of the secondary digester, away from the inlet. It frees the last gas bubbles and keeps fine solids from settling before the slurry (digesting feed and liquid) leaves.',
    likeThis: 'Swirling a glass of soda water. The movement sets the last bubbles free.',
    steps: [
      'Little gas is made here, so bubbles alone cannot keep the slurry moving.',
      'The propeller pushes slurry along the wall and completes the circle started by the other agitator.',
      'Small bubbles that cling to fibre are shaken off and rise to the roof space.',
      'Fine solids are kept moving, so they leave with the slurry and do not pile up on the floor.',
      'The stream also carries warm slurry past the temperature sensor on this side.',
    ],
    parts: [...agitatorParts, { key: 'mast-foot', name: 'Mast foot', does: 'Fixes the mast to the floor on the side away from the inlet.' }],
    failures: [
      { name: 'Solids settle', sign: 'The digestate pump draws thick sludge at times and thin liquid at others.', cause: 'This agitator is stopped or too slow.', action: 'Bring it back gently. Settled sludge holds gas that comes out when it is disturbed.' },
      { name: 'Worn propeller', sign: 'The motor runs, but it uses less power than its neighbour.', cause: 'Sand has worn the blades down, so they push less.', action: 'Plan to lift it out and change the blades.' },
    ],
    ifRemoved: 'This half of the tank would go quiet. Sludge would build up on the floor, and bubbles would leave with the slurry. Their methane would escape later, where nothing collects it.',
    learnMore: [
      { title: 'Little and gentle', text: 'Many plants stir the second tank only for part of each hour. The aim here is to free gas and stop settling, not to spread fresh food. In this model both digesters follow the same stirring control, to keep things simple.' },
    ],
  },

  'secondary-heating-coils': {
    purpose: 'Hot water pipes that replace the heat the secondary digester loses through its walls and roof. The slurry (digesting feed and liquid) arrives warm, so there is little else to heat.',
    likeThis: 'The keep-warm setting on a rice cooker, not the cooking setting.',
    steps: [
      'A thinner pipe from the boiler brings hot water through its own control valve.',
      'The water flows through a few rings of pipe around the inside of the wall.',
      'It gives off a small, steady amount of heat to the slurry.',
      'The cooler water goes back to the boiler through its own return pipe.',
    ],
    parts: [
      { key: 'pipe-rings', name: 'Pipe rings', does: 'Pass heat from the water to the slurry.' },
      { key: 'supply-pipe', name: 'Supply pipe', does: 'Brings in hot water. It is thinner than the one to the primary digester.' },
      { key: 'return-pipe', name: 'Return pipe', does: 'Takes water back to the boiler.' },
      { key: 'wall-brackets', name: 'Wall brackets', does: 'Hold the rings clear of the wall.' },
      { key: 'wall-sleeves', name: 'Wall sleeves', does: 'Sealed openings through the concrete.' },
    ],
    flowNote: `On a normal day this tank needs only about ${n(BALANCE.heatDemandSecondary)} kilowatts of heat, compared with ${n(BALANCE.heatDemandPrimary)} kilowatts for the primary digester.`,
    failures: [
      { name: 'Air in the pipes', sign: 'Gurgling sounds, and one ring stays cool.', cause: 'Air has collected at a high point. Water moves slowly here, so it does not push the air out.', action: 'Let the air out at the vent and check why the loop is losing water.' },
      { name: 'Tank slowly cools', sign: 'The temperature slips, although the primary digester is still warm.', cause: 'The control valve of this loop is stuck closed, or insulation has become wet.', action: 'Check the valve first, then look for wet or damaged cladding.' },
    ],
    ifRemoved: 'The tank would still get warm slurry, so on a normal day it would cool by less than a degree. It would lose a little gas. But if the plant stopped feeding for a long time, nothing would keep this tank warm.',
    learnMore: [
      { title: 'A small job, but not nothing', text: `All fresh, cool slurry goes into the primary digester, and that is where nearly all the heat is needed. This tank only loses heat to the outside air, about ${n(d('ambientTemp'))} °C on average here. In cool weather it loses more, and the valve opens a little further.` },
    ],
  },

  'pvrv-secondary': {
    purpose: 'Protects the roof of the secondary digester from too much pressure or suction. Each tank needs its own valve, because one blocked gas pipe cuts that tank off from all the others.',
    steps: [
      'At normal pressure two weighted discs keep it shut.',
      `If gas cannot leave this tank, the pressure climbs. At about ${n(d('pvrvPressure'))} mbar (millibar, a thousandth of a bar) one disc lifts and lets gas out.`,
      'If the tank comes under suction, for example when liquid is pumped out while the gas valve is shut, the other disc lets air in.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'Holds both discs above the roof.' },
      { key: 'pressure-disc', name: 'Pressure disc', does: 'Lifts to let gas out.' },
      { key: 'vacuum-disc', name: 'Vacuum disc', does: 'Opens to let air in.' },
      { key: 'rain-cap', name: 'Rain cap', does: 'Keeps the discs dry and clean.' },
    ],
    failures: [
      { name: 'Sticks because it never moves', sign: 'A test shows that the disc lifts too late.', cause: 'This tank is quiet, so the valve may not move for months. Sulphur and dirt build up around the discs.', action: 'Have it cleaned and tested on a fixed schedule, not only when something goes wrong.' },
    ],
    ifRemoved: 'If the gas valve of this tank were closed by mistake, the bacteria would go on making gas with no way out. The roof would stretch until it tore.',
    learnMore: [],
  },

  'tt-secondary': {
    purpose: 'Measures how warm the slurry (digesting feed and liquid) in the secondary digester is, and steers the small heating valve of this tank.',
    steps: [
      'A platinum sensor sits in a steel pocket that reaches into the slurry.',
      'The control system compares the reading with the same target that is used for the primary digester.',
      'If the tank is too cool, the secondary heating valve opens a little more.',
    ],
    parts: [
      { key: 'pocket', name: 'Protective pocket', does: 'Keeps slurry away from the sensor.' },
      { key: 'sensor-rod', name: 'Sensor rod', does: 'Carries the sensing element.' },
      { key: 'connection-head', name: 'Connection head', does: 'Joins the sensor to its cable.' },
    ],
    failures: [
      { name: 'Slow drop in temperature', sign: 'The reading falls some days after the primary digester has cooled.', cause: 'Cooler slurry is flowing over from the first tank. This heating loop is too small to make up for it.', action: 'Solve the heating problem at the primary digester. This tank follows it.' },
    ],
    ifRemoved: 'The small heating loop would have to run at a guessed setting. The tank would drift away from its target as the weather and the feed changed. Nobody would know if this loop had failed.',
    learnMore: [
      { title: 'Comparing the two readings', text: 'The two temperatures together say more than one alone. If both fall, look at the boiler or the hot water pump. If only this one falls, look at the heating valve of this tank.' },
    ],
  },

  'lt-secondary': {
    purpose: 'Measures how high the slurry (digesting feed and liquid) stands in the secondary digester. The digestate pump follows this reading, so that as much slurry leaves as comes in.',
    steps: [
      'A radar pulse goes down from the roof, bounces off the slurry and returns.',
      'If the level rises a little, the digestate pump moves more.',
      `If it falls, the pump slows down. This holds the level near ${n(d('digesterLiquidDepth'), 1)} metres.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Sends the pulse and works out the level.' },
      { key: 'antenna', name: 'Antenna', does: 'Aims the pulse at the surface.' },
      { key: 'roof-nozzle', name: 'Roof nozzle', does: 'The gas-tight opening that holds the instrument.' },
    ],
    failures: [
      { name: 'Reads too high', sign: 'The pump runs hard while less gas comes from this tank.', cause: 'Foam or a crust reflects the pulse, so the tank looks fuller than it is.', action: 'Compare it with the primary digester, which should stand at almost the same height. Set the pump by hand until the sensor is repaired.' },
    ],
    ifRemoved: 'The digestate pump would not know how fast to run. Too fast, and slurry would leave before it was fully digested. Too slow, and both digesters would fill up.',
    learnMore: [
      { title: 'This level reaches back to the first tank', text: 'The overflow pipe joins the two digesters below the surface. So the level here also sets how low the primary digester can settle. Its own sensor mainly watches for a blockage.' },
    ],
  },

  // ------------------------------------------------------------ air, heat
  'air-dosing-blower': {
    purpose: `Blows a tiny stream of air under the roof of the primary digester, only about ${pct(d('airDosing') / BALANCE.rawTotal)}% of the gas made. Bacteria there use the oxygen to turn part of the hydrogen sulphide (H2S, a poisonous gas) into solid sulphur.`,
    steps: [
      'The blower draws in outside air through a filter and pushes it through a thin pipe to the top of the digester.',
      'Special bacteria live as a yellow film on the damp walls and under the roof. They turn H2S and oxygen into sulphur and water.',
      'Flakes of sulphur drop into the slurry (feed mixed with liquid) and leave the plant with the manure.',
    ],
    parts: [
      { key: 'motor', name: 'Motor', does: 'Drives the blower wheel.' },
      { key: 'blower-housing', name: 'Blower housing', does: 'Guides the air to the outlet.' },
      { key: 'air-filter', name: 'Air filter', does: 'Keeps dust out.' },
      { key: 'non-return-flap', name: 'Non-return flap', does: 'Stops biogas from coming back down the pipe when the blower is off.' },
    ],
    failures: [
      { name: 'Too much air', sign: 'Oxygen and nitrogen in the gas rise.', cause: 'The air flow is set too high, or stays the same while less gas is made.', action: 'Turn the air down at once. Nitrogen spoils the product, and far too much air could make a mix that explodes.' },
      { name: 'Too little air', sign: 'More H2S arrives at the scrubber (the washing tower for gas).', cause: 'A blocked filter or a stopped blower.', action: 'Clean the filter or repair the blower. Watch the H2S reading after the carbon filter.' },
    ],
    ifRemoved: 'More H2S would leave with the raw gas. The scrubber would have to work harder, and the carbon filter would fill up sooner and need changing more often.',
    learnMore: [
      { title: 'Why so little', text: 'The bacteria need only a small amount of oxygen. But air is mostly nitrogen, which does not burn. The machines later in the plant can hardly remove it, so it ends up diluting the gas that is sold. The air flow is therefore tied to the gas flow and kept low.' },
    ],
  },

  boiler: {
    purpose: `Burns about ${pct(BALANCE.boilerGas / BALANCE.rawTotal)}% of the biogas to heat water for the digesters. The plant warms itself with its own gas.`,
    likeThis: 'A giant kettle with the flame inside it.',
    steps: [
      'Biogas arrives after most of its poisonous hydrogen sulphide (H2S) has been washed out. It passes a shutdown valve and then a flame arrestor, which stops flames from running back.',
      'The burner mixes it with air from a fan and lights it.',
      'The flame and hot smoke pass through steel tubes that are surrounded by water.',
      `The water takes up the heat and leaves at about ${n(d('hotWaterSupply'))} °C.`,
      'The hot water pump sends it through the pipes in both digesters and back again.',
      'The cooled smoke leaves through the chimney.',
    ],
    parts: [
      { key: 'burner', name: 'Burner', does: 'Mixes gas and air and holds the flame.' },
      { key: 'air-fan', name: 'Air fan', does: 'Supplies the air that the flame needs.' },
      { key: 'flame-sensor', name: 'Flame sensor', does: 'Watches the flame and cuts off the gas if it goes out.' },
      { key: 'fire-tube', name: 'Fire tube', does: 'The wide tube in which the flame burns.' },
      { key: 'smoke-tubes', name: 'Smoke tubes', does: 'Many thin tubes that take the last useful heat out of the smoke.' },
      { key: 'water-space', name: 'Water space', does: 'The water around the tubes, which is heated.' },
      { key: 'shell', name: 'Insulated shell', does: 'Keeps water and heat in.' },
      { key: 'chimney', name: 'Chimney', does: 'Carries the smoke up and away.' },
      { key: 'safety-valve', name: 'Water safety valve', does: 'Opens if the water pressure gets too high.' },
    ],
    flowNote: `Four water pipes join the boiler: one out and one back for each digester. On a normal day the two tanks together need about ${n(BALANCE.heatDemand)} kilowatts of heat.`,
    failures: [
      { name: 'Flame goes out', sign: 'The gas valve snaps shut and the water cools.', cause: 'Low gas pressure, weak gas or a dirty burner.', action: 'Find the cause first. Trained staff blow the boiler through with air before lighting it, because gas left inside could explode.' },
      { name: 'Water stops moving', sign: 'The hot water alarm sounds and the burner switches off.', cause: 'The hot water pump has failed, so heat has nowhere to go.', action: 'Start the standby pump, then relight.' },
      { name: 'Dirty or rusty tubes', sign: 'The smoke gets hotter, and more gas is burned for the same heat.', cause: 'Soot, or acid formed from sulphur in the gas.', action: 'Have the tubes cleaned, and check that the scrubber (the washing tower for gas) is doing its job.' },
    ],
    ifRemoved: 'There would be no hot water. Fresh slurry (feed mixed with liquid) is cooler than the digesters, so both tanks would slip down in temperature day by day. Within weeks the gas output would fall, and the tank could turn sour.',
    learnMore: [
      { title: 'Why it burns scrubbed gas', text: `Raw gas holds about ${n(d('rawH2S') * 1e6)} ppm of H2S (ppm means parts per million). When H2S burns, it forms acids that eat steel. After the scrubber, about ${n(d('scrubberOutH2S'))} ppm is left, which a boiler can stand much better. The pipe leaves before the cooler and carbon filter, because a boiler does not need gas that clean.` },
      { title: 'Why not burn the off-gas?', text: `The upgrading section throws away a stream of carbon dioxide with a little methane in it. That is only about ${pct(BALANCE.offGasCH4Fraction)}% methane, too weak to keep a flame alight.` },
      { title: 'Bigger than it needs to be', text: `The burner can use up to ${n(d('boilerRating'))} kilowatts of fuel, while a normal day needs about ${n(BALANCE.boilerFuel)}. The spare helps in cold weather, and when a tank has to be warmed up again.` },
    ],
  },

  'hot-water-pump': {
    purpose: 'Keeps the heating water moving in a loop, from the boiler through the pipes in both digesters and back. Heat only travels where the water goes.',
    steps: [
      'A motor spins a small wheel with curved blades inside a round housing.',
      'The wheel throws water outwards into the pipes, and more water follows into its centre.',
      'The two heating control valves decide how much of this water goes to each digester.',
    ],
    parts: [
      { key: 'motor', name: 'Motor', does: 'Spins the pump wheel.' },
      { key: 'pump-housing', name: 'Pump housing', does: 'A snail-shaped casing that guides the water.' },
      { key: 'impeller', name: 'Pump wheel', does: 'The spinning wheel that moves the water.' },
      { key: 'shaft-seal', name: 'Shaft seal', does: 'Keeps water in where the shaft passes through.' },
    ],
    failures: [
      { name: 'Pump fails', sign: 'The alarm for no hot water sounds, and the boiler switches itself off.', cause: 'A worn bearing, a burnt motor or a lost power supply.', action: 'Start the standby pump, then have this one repaired. Feed less if the tank has already cooled.' },
      { name: 'Runs but moves little water', sign: 'The pump is noisy and the water comes back much cooler than normal.', cause: 'Air in the loop, or a blocked strainer.', action: 'Let the air out, clean the strainer, and find out where the water was lost.' },
    ],
    ifRemoved: 'Hot water would sit still in the boiler while both digesters cooled. Burning more gas would not help, because no heat would leave the boiler.',
    learnMore: [
      { title: 'A small pump with a big effect', text: 'This is one of the smallest machines on the site. Yet if it stops and nobody reacts, the primary digester gets a little colder every day. After a few weeks it can turn sour. That is why a standby pump is worth its price.' },
    ],
  },

  // ------------------------------------------------------------ gas holder
  'gas-holder': {
    purpose: `Stores raw biogas for a few hours. Bacteria make gas day and night, but the machines that use it speed up, slow down and sometimes stop. The full store holds about ${n(BALANCE.holderHours, 1)} hours of gas.`,
    likeThis: 'A balloon inside a balloon. The outer one keeps its shape while the inner one fills and empties.',
    steps: [
      'Raw gas from both digesters flows in near the ground.',
      'It gathers under the inner membrane, a gas-tight sheet that rises as gas comes in.',
      `A small fan blows air between the inner and outer membranes. This air keeps the outer dome firm. It also presses on the gas with a steady ${n(d('gasHolderPressure'))} mbar (millibar, a thousandth of a bar).`,
      'When the plant takes out more gas than comes in, the inner membrane sinks. From outside you see no change.',
      'The plant follows the level. When it runs low, upgrading (the section that takes out carbon dioxide) slows down and then stops. So the store is never sucked flat.',
      `When the store is about ${pct(d('flareStartLevel'))}% full, surplus gas goes to the flare.`,
    ],
    parts: [
      { key: 'outer-membrane', name: 'Outer membrane', does: 'The tough dome that stands up to wind, sun and rain.' },
      { key: 'inner-membrane', name: 'Inner membrane', does: 'The moving sheet that holds the gas.' },
      { key: 'floor-membrane', name: 'Floor membrane', does: 'Seals the bottom, so gas cannot seep into the ground.' },
      { key: 'gas-space', name: 'Gas space', does: 'The room below the inner membrane.' },
      { key: 'air-space', name: 'Air space', does: 'The room between the membranes. It shrinks as the gas space grows.' },
      { key: 'support-fan', name: 'Support air fan', does: 'Keeps the air space under pressure, day and night.' },
      { key: 'base-ring', name: 'Base ring', does: 'Clamps all three membranes to the concrete.' },
      { key: 'gas-pipes', name: 'Gas pipes', does: 'Two bring gas in from the digesters, one leads to cleaning, one to the flare, and one brings rejected gas back.' },
      { key: 'window', name: 'Window', does: 'A clear patch in the outer dome for checking the inner membrane.' },
    ],
    failures: [
      { name: 'Too full', sign: 'The level alarm sounds and the flare lights.', cause: 'Upgrading has stopped, or it takes less gas than the digesters make.', action: 'Get the gas users going again. If that takes long, feed less, though the digesters respond only slowly.' },
      { name: 'Nearly empty', sign: 'The low level alarm sounds and upgrading stops by itself.', cause: 'Less gas is being made, or too much is being taken out.', action: 'Let the store fill again, and find out why the digesters make less.' },
      { name: 'Support fan stops', sign: 'The outer dome goes soft and flaps in the wind.', cause: 'A power cut or a failed fan.', action: 'Get the fan or its backup running quickly. A loose membrane can tear in a strong wind.' },
      { name: 'Inner membrane leaks', sign: 'Methane is found in the air that comes out between the membranes.', cause: 'A worn fold or a small tear.', action: 'Keep sparks and people away, run the store low, and call the membrane specialist.' },
    ],
    ifRemoved: 'Every small mismatch between gas made and gas used would hit the digester roofs. When a compressor paused, gas would go to the flare or out of the relief valves. Minutes later the same compressor would run short of gas.',
    learnMore: [
      { title: 'Large, but almost without pressure', text: `The store holds about ${n(BALANCE.holderVolume)} cubic metres of gas. At this low pressure a flexible sheet is strong enough. The storage cylinders at the other end of the plant are the opposite. They are small, made of thick steel, and hold gas at about ${n(d('fillPressure'))} bar.` },
      { title: 'Gas can come back', text: 'If the analyser finds that the finished gas is not good enough to sell, that gas is sent back to this store. It mixes with raw gas and gets another chance. Nothing has to be burned, as long as there is room.' },
      { title: 'Why it stands apart', text: 'This is one of the largest amounts of burnable gas on the site. It stands in the open, away from traffic and buildings, so that a leak is thinned out by the wind. Flames, smoking and ordinary phones are not allowed near it.' },
    ],
  },

  'pvrv-holder': {
    purpose: 'Protects the membranes of the gas holder. It opens if the store is completely full and the flare cannot take the surplus.',
    steps: [
      'Normally it stays shut, because the flare starts burning gas before the store is full.',
      `If gas still keeps coming, the membranes have no more room to move and the pressure jumps. At about ${n(d('pvrvPressure'))} mbar (millibar, a thousandth of a bar) the valve lets gas out.`,
      'If the store is sucked empty, a second disc lets air in, so that the inner membrane is not pulled into the outlet pipe.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'Holds the discs beside the foot of the dome.' },
      { key: 'pressure-disc', name: 'Pressure disc', does: 'Lifts to let gas out.' },
      { key: 'vacuum-disc', name: 'Vacuum disc', does: 'Opens to let air in.' },
      { key: 'vent-outlet', name: 'Vent outlet', does: 'Lets escaping gas out all round, under a rain cap. The wind carries it away and thins it out.' },
    ],
    failures: [
      { name: 'Opens although a flare exists', sign: 'The relief alarm sounds and the gas detector near the holder may react.', cause: 'The store is full, and the flare did not light or its control valve did not open.', action: 'Keep everyone away and upwind. Cut gas production, and get the flare working before anything else.' },
    ],
    ifRemoved: 'If the flare failed on a day when the compressors were stopped, the pressure in the store would climb with nothing to limit it. In the end the membranes could burst at a weak seam.',
    learnMore: [
      { title: 'The order of defence', text: 'First, upgrading (the section that takes out carbon dioxide) works harder as the store fills. Second, the flare burns the surplus. Only third does this valve open. Each step is worse than the one before: sold gas, burned gas, and then gas lost to the air.' },
    ],
  },

  'lt-holder': {
    purpose: 'Shows how full the gas holder is. Two others follow this reading: the flare, and upgrading, the section that takes out carbon dioxide.',
    steps: [
      'The meter sits at the top of the outer dome and looks down at the inner membrane.',
      'It sends out sound pulses and times the echo. A quick echo means that the inner membrane is high and the store is nearly full.',
      `When the store is low, upgrading slows down or stops. At about ${pct(d('flareStartLevel'))}% full, the flare valve opens.`,
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Sends the sound pulses and listens for the echo.' },
      { key: 'dome-mount', name: 'Dome mount', does: 'Holds the meter at the highest point of the outer dome.' },
      { key: 'cable', name: 'Signal cable', does: 'Carries the reading to the control room.' },
    ],
    failures: [
      { name: 'Reads too low', sign: 'The pressure rises although the meter still shows free space.', cause: 'The inner membrane has folded unevenly, so the echo comes from a low spot.', action: 'Trust the pressure meter, let more gas go to the users or the flare, and have the membrane checked.' },
    ],
    ifRemoved: 'Nobody could see from outside how much gas is left, because the outer dome always looks the same. The flare would start too late, and the compressor could suck the store empty.',
    learnMore: [],
  },

  'pt-holder': {
    purpose: 'Measures the light pressure inside the gas holder. It shows whether the support air fan is working, and whether the store has run out of room.',
    steps: [
      'Gas pushes on a thin disc inside the meter, and the disc bends slightly.',
      `While the inner membrane can move freely, the reading stays near ${n(d('gasHolderPressure'))} mbar (millibar, a thousandth of a bar), whether the store is half full or nearly full.`,
      'It rises only when the store is completely full, and falls only when it is almost empty.',
    ],
    parts: [
      { key: 'meter-body', name: 'Meter body', does: 'Holds the sensor and shows the pressure.' },
      { key: 'sensing-disc', name: 'Sensing disc', does: 'Bends under the pressure of the gas.' },
      { key: 'connecting-tube', name: 'Connecting tube', does: 'Joins the meter to the gas space.' },
    ],
    failures: [
      { name: 'Pressure falls while the store has gas', sign: 'The reading drops although the level looks normal.', cause: 'The support air fan has stopped or is leaking air.', action: 'Check the fan at once, before the outer dome goes slack.' },
    ],
    ifRemoved: 'A failed support fan would first be noticed when the dome sagged. A store that was full to bursting would first be noticed when the relief valve opened.',
    learnMore: [
      { title: 'Why level and pressure are both needed', text: 'In a steel gas bottle, pressure tells you how much gas is left. Here it does not, because the sheet moves and the pressure stays almost the same. So one meter shows how much gas there is, and this one shows whether the store is healthy.' },
    ],
  },

  // ------------------------------------------------------------ valves
  'v-transfer': {
    purpose: 'Closes the pipe that carries slurry (digesting feed and liquid) from the primary to the secondary digester, so that one tank can be worked on while the other stays full.',
    steps: [
      'It stays fully open. Slurry flows through whenever the primary digester stands slightly higher than the secondary.',
      'Before it is closed, feeding is stopped, because slurry from the primary digester would have nowhere to go.',
      'A flat plate slides across the pipe and separates the two tanks.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'Bolted into the middle of the overflow pipe.' },
      { key: 'gate', name: 'Gate', does: 'The plate that closes the pipe.' },
      { key: 'chain-wheel', name: 'Chain wheel', does: 'Lets staff turn the valve from below, because the pipe is high above the ground.' },
      { key: 'flushing-point', name: 'Flushing point', does: 'A small capped branch for washing out a blockage.' },
    ],
    failures: [
      { name: 'Pipe blocked at the valve', sign: 'The level in the primary digester climbs, and later the feed pump stops by itself.', cause: 'Long fibre has caught at the valve and built up into a plug.', action: 'Stop the feed and have the pipe flushed. The extra slurry then drains over within hours.' },
      { name: 'Closed by mistake', sign: 'The same rising level, but the valve shows closed.', cause: 'It was not opened again after maintenance.', action: 'Open it slowly, because the two levels may be far apart.' },
    ],
    ifRemoved: 'The two digesters could never be separated. To repair one, both would have to be lowered, and the plant would lose all its gas instead of part of it.',
    learnMore: [
      { title: 'Why the pipe is so high up', text: 'If the pipe or this valve ever broke, only the slurry above the pipe could run out. A pipe near the floor could empty both tanks. The pipe is still a little below the surface, so gas and floating crust stay out of it.' },
    ],
  },

  'v-gas-primary': {
    purpose: 'Closes the gas pipe from the primary digester. It cuts that roof off from the gas holder when either of them needs work.',
    steps: [
      'It is open whenever the digester is working, which means almost always.',
      'Before it is closed, feeding is stopped and the gas has to have another safe way out.',
      'A quarter turn swings a disc inside the pipe across the flow.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'Bolted between two pipe ends, high on the pipe rack.' },
      { key: 'disc', name: 'Disc', does: 'Turns to open or close the pipe.' },
      { key: 'lever', name: 'Lever', does: 'Points along the pipe when the valve is open, and across it when closed.' },
      { key: 'lock', name: 'Lock', does: 'Keeps the lever in the open position, so nobody shuts it by mistake.' },
    ],
    failures: [
      { name: 'Closed on a working digester', sign: 'The pressure under the roof rises quickly, then the relief valve blows.', cause: 'Someone closed it without stopping the digester. Bacteria do not stop making gas because a valve is shut.', action: 'Clear the area of people and sparks, then have it opened again from a safe position.' },
    ],
    ifRemoved: 'No one could work safely on this gas pipe. Gas stored in the holder would flow back towards the digester and out of any opening.',
    learnMore: [
      { title: 'The bigger of two gas pipes', text: `About ${pct(d('primaryGasShare'))}% of all raw gas passes this valve, on a wider pipe than the one from the secondary digester. If it has to stay shut for a long time, the plant loses most of its production.` },
    ],
  },

  'v-gas-secondary': {
    purpose: 'Closes the gas pipe from the secondary digester. Both digesters share one gas holder, so this valve stops gas from the holder from flowing back when the secondary tank is opened for work.',
    steps: [
      'It stays open on a normal day, and gas passes on its way to the holder.',
      'When the secondary digester has to be taken out of use, the valve is closed and locked.',
      'The primary digester can keep sending gas to the holder through its own pipe.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The metal ring around the disc, bolted into the pipe.' },
      { key: 'disc', name: 'Disc', does: 'Turns across the pipe to close it.' },
      { key: 'lever', name: 'Lever', does: 'Shows at a glance whether the valve is open or closed.' },
    ],
    failures: [
      { name: 'Leaks when closed', sign: 'Gas is still measured in the isolated tank.', cause: 'Dirt or sulphur on the seal of the disc.', action: 'Do not rely on this valve alone. Trained crews also put a solid plate in the pipe before anyone opens the tank.' },
    ],
    ifRemoved: 'Opening the secondary digester for cleaning would mean emptying the gas holder too. The whole plant would stop for work on its quieter tank.',
    learnMore: [],
  },

  'tcv-primary': {
    purpose: 'Sets how much hot water flows to the primary digester, so that the slurry (feed mixed with liquid) stays at the chosen temperature.',
    likeThis: 'The thermostat valve on a radiator, but driven by a small motor.',
    steps: [
      'The temperature sensor in the primary digester sends its reading to the control system.',
      'If the slurry is too cool, a small motor opens the valve further and more hot water passes.',
      'As the tank comes near its target, the valve closes down bit by bit.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the hot water pipe.' },
      { key: 'plug', name: 'Plug', does: 'Moves up and down to widen or narrow the opening.' },
      { key: 'actuator', name: 'Motor drive', does: 'Moves the plug when the control system tells it to.' },
      { key: 'position-pointer', name: 'Position pointer', does: 'Shows how far the valve is open.' },
    ],
    failures: [
      { name: 'Wide open but the tank stays cool', sign: 'The pointer shows fully open, and the temperature keeps slipping.', cause: 'No hot water is moving. The valve is asking for heat that the pump or boiler does not deliver.', action: 'Look at the hot water pump and the boiler. Raising the temperature setting does not help.' },
      { name: 'Stuck in one position', sign: 'The temperature drifts away from the target while the pointer does not move.', cause: 'Scale on the plug, or a failed motor drive.', action: 'Set it by hand and have it repaired. There is time, because the tank changes slowly.' },
    ],
    ifRemoved: 'Hot water would flow at one fixed rate. The tank would run too warm when little feed goes in, and too cool when a lot goes in.',
    learnMore: [
      { title: 'It mainly follows the feed', text: `This digester needs about ${n(BALANCE.heatDemandPrimary)} kilowatts of heat on a normal day, and most of it warms fresh slurry. So if you raise the feed rate in the model, this valve opens further, even though the target temperature has not changed.` },
    ],
  },

  'tcv-secondary': {
    purpose: 'Sets the small flow of hot water to the secondary digester. Having its own valve means that this tank is not overheated while the primary digester calls for a lot of heat.',
    steps: [
      'The temperature sensor in the secondary digester reports to the control system.',
      'A small motor drive opens or closes the valve a little to match.',
      'It stays nearly closed most of the time, because the tank only needs to replace heat lost to the outside.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The housing in the thinner of the two hot water supply pipes.' },
      { key: 'plug', name: 'Plug', does: 'Adjusts the size of the opening.' },
      { key: 'actuator', name: 'Motor drive', does: 'Moves the plug.' },
    ],
    failures: [
      { name: 'Stuck open', sign: 'The secondary digester slowly becomes warmer than the primary, and more gas is burned in the boiler.', cause: 'Dirt under the plug, or a failed motor drive.', action: 'Close the loop down by hand and have the valve cleaned.' },
    ],
    ifRemoved: 'Both tanks would have to share one setting, although one needs far more heat than the other. Water would take the easy path, and one of the two would always be wrong.',
    learnMore: [
      { title: 'Two valves, one pump', text: `The primary digester needs about ${n(BALANCE.heatDemandPrimary / BALANCE.heatDemandSecondary)} times as much heat as this one. One pump serves both loops, and the two valves share the water out between them.` },
    ],
  },

  'v-boiler-gas': {
    purpose: 'Cuts off the fuel gas to the boiler by itself if the flame goes out or the plant is shut down in an emergency.',
    steps: [
      'Power holds the valve open against a strong spring while the boiler burns normally.',
      'If the flame sensor sees no flame, or an emergency stop is pressed, the power is cut.',
      'The spring then snaps the valve shut. It needs no help, so it also closes in a power cut.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'Sits in the gas pipe just before the boiler.' },
      { key: 'closing-spring', name: 'Closing spring', does: 'Always pushes towards closed.' },
      { key: 'actuator', name: 'Actuator', does: 'Holds the valve open as long as it has power.' },
      { key: 'position-switch', name: 'Position switch', does: 'Tells the control room whether the valve is really closed.' },
    ],
    failures: [
      { name: 'Closes again and again', sign: 'The boiler lights, then stops after a short time.', cause: 'The flame is unstable, or the flame sensor is dirty and cannot see it.', action: 'Do not bypass the sensor. Have the burner and sensor checked by a trained person.' },
      { name: 'Does not seal', sign: 'Gas is found in the boiler while it is off.', cause: 'Dirt inside keeps the valve from closing fully.', action: 'Keep the boiler off and close the gas supply by hand until the valve is repaired.' },
    ],
    ifRemoved: 'If the flame blew out, biogas would keep pouring into the hot boiler. It would mix with air, and the next spark could make the boiler explode.',
    learnMore: [
      { title: 'It works together with the flame arrestor', text: 'The flame arrestor just after this valve stops a flame from travelling back along the pipe. This valve stops gas from travelling forward when there is no flame. One guards the pipe, and the other guards the boiler.' },
    ],
  },
};
