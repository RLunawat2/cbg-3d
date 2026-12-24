/**
 * Explanations for the feed section: what arrives, how it is prepared, and how it gets into the primary digester.
 * Text only. Every number is read from design.ts or balance.ts.
 */
import { BALANCE } from '../../balance';
import { d } from '../../design';
import type { ExplanationSet } from './types';

const n = (x: number, digits = 0): string => x.toLocaleString('en-GB', { maximumFractionDigits: digits });
const pct = (x: number, digits = 0): string => n(x * 100, digits);

export const feed: ExplanationSet = {
  weighbridge: {
    purpose: `Weighs each vehicle twice, once full and once empty. The difference is the feed it delivered. All the loads together come to about ${n(BALANCE.feedTotal)} tonnes a day.`,
    likeThis: 'A bathroom scale that is big enough to drive on.',
    steps: [
      'A loaded trailer stops with every wheel on the steel deck.',
      'Load cells (electronic weight sensors) under the deck are squeezed a tiny amount. They turn that squeeze into a weight.',
      'The trailer tips its load at the bunker and is weighed again when empty. Full minus empty gives the load.',
    ],
    parts: [
      { key: 'deck', name: 'Deck', does: 'The strong steel plate that carries the whole vehicle.' },
      { key: 'load-cells', name: 'Load cells', does: 'Sensors under the deck that turn weight into an electric signal.' },
      { key: 'ramps', name: 'Ramps', does: 'Let vehicles roll on and off without a bump.' },
      { key: 'display', name: 'Weight display', does: 'Shows the weight to the driver and sends it to the records.' },
    ],
    failures: [
      { name: 'Readings drift', sign: 'The recorded tonnes no longer match how fast the bunker empties.', cause: 'Mud is packed under the deck, or a load cell is damaged.', action: 'Clean under the deck and have the scale checked against known weights.' },
      { name: 'Vehicle not fully on the deck', sign: 'A full trailer weighs far less than usual.', cause: 'One wheel is still on the ramp, so the ground carries part of the load.', action: 'Move the vehicle and weigh again before it tips.' },
    ],
    ifRemoved: 'Nobody would know how much feed arrived. Farmers could not be paid fairly. The operator could not compare feed used with gas made, which is how slow problems are noticed.',
    learnMore: [
      { title: 'Why tonnes alone are not enough', text: `Much of every load is water. Napier grass here is only about ${pct(d('napierTS'))}% dry matter, while press mud is about ${pct(d('pressMudTS'))}%. Bacteria can only use the dry part, so a plant also tests samples to see how much real food it bought.` },
    ],
  },

  'feed-tractor': {
    purpose: 'Brings napier grass, cattle dung and press mud to the plant from farms and a sugar mill. Press mud is the damp cake left on the filters when cane juice is cleaned.',
    steps: [
      'It stops on the weighbridge while full, and staff look over the load.',
      'It follows the site road to the feed bunker, backs up to the right bay and tips its trailer.',
      `It is weighed again when empty and leaves for the next load. A normal day takes about ${n(BALANCE.feedTotal / d('trailerLoad'))} loads of ${n(d('trailerLoad'))} tonnes.`,
    ],
    parts: [
      { key: 'tractor', name: 'Tractor', does: 'Pulls the trailer between farm, mill and plant.' },
      { key: 'trailer', name: 'Trailer', does: 'Carries the loose feed.' },
      { key: 'load', name: 'Load', does: 'Grass, dung or press mud. One kind per trip keeps the bays separate.' },
      { key: 'tipping-ram', name: 'Tipping ram', does: 'An oil-driven rod that lifts the front of the trailer so the load slides out.' },
    ],
    failures: [
      { name: 'Dirty load', sign: 'Stones, wire, plastic or rotten patches can be seen in the trailer.', cause: 'Grass was cut too close to the ground, or rubbish got mixed in at the farm.', action: 'Refuse the load, or set it aside, before it is tipped with good feed.' },
      { name: 'Deliveries stop', sign: 'No trailers arrive and the bays run low.', cause: 'Heavy rain, a gap in the harvest, or the sugar mill has shut for the season.', action: 'Lower the daily feed a little at a time to stretch the store. Sudden changes upset the bacteria.' },
    ],
    ifRemoved: 'The bunker would run empty. The bacteria would live on what is already in the tanks, and gas production would fade over the following weeks.',
    learnMore: [
      { title: 'Feed has seasons', text: 'A sugar mill makes press mud only while it is crushing cane. Napier grass can be cut several times a year. This model assumes that enough press mud has been stored to use the same amount every day. Finding steady feed is one of the hardest parts of running a real plant.' },
    ],
  },

  'feed-bunker': {
    purpose: 'Stores the feed under a roof, with each kind in its own bay. The bacteria need the same meal every day, even on days when no trailer comes.',
    likeThis: 'A larder. You shop now and then, but you eat every day.',
    steps: [
      'Trailers tip their loads on the side facing the road.',
      'Grass, dung and press mud stay apart in walled bays, so the operator can choose the mix.',
      'A wheel loader scoops from one bay after another. A scale in the loader weighs each bucket.',
      'The oldest feed is used first, because stored grass slowly rots and loses some of its gas.',
      `The loader drops the recipe into the loading hopper. A normal day takes about ${n(d('napierFeed'))} tonnes of grass, ${n(d('pressMudFeed'))} tonnes of press mud and ${n(d('dungFeed'))} tonnes of dung.`,
      'From the hopper a moving belt carries the feed to the shredder.',
    ],
    parts: [
      { key: 'bay-walls', name: 'Bay walls', does: 'Keep the three kinds of feed apart and hold the heaps up.' },
      { key: 'roof', name: 'Roof', does: 'Keeps monsoon rain off. Wet feed spoils faster and adds water nobody measured.' },
      { key: 'floor', name: 'Sloping floor', does: 'Lets juice from the heaps run to a drain instead of lying in puddles.' },
      { key: 'napier-heap', name: 'Napier grass', does: 'The biggest heap, and the source of most of the gas.' },
      { key: 'dung-heap', name: 'Cattle dung', does: 'Brings fresh bacteria, and natural protection against acid.' },
      { key: 'press-mud-heap', name: 'Press mud', does: 'Dense, damp cake from the sugar mill. Rich in gas for its weight.' },
      { key: 'wheel-loader', name: 'Wheel loader', does: 'Scoops feed, weighs it and carries it to the hopper.' },
      { key: 'loading-hopper', name: 'Loading hopper', does: 'Takes each bucket and feeds it steadily onto the belt.' },
    ],
    failures: [
      { name: 'Loader scale reads too low', sign: 'The bays empty faster than the records say. Days later, acids build up in the primary digester.', cause: 'A faulty scale, so far more feed goes in than the operator thinks.', action: 'Correct the scale, cut the feed, and watch the acid readings until they settle.' },
      { name: 'Feed spoils', sign: 'Grass is hot, slimy or mouldy.', cause: 'It was stored too long, or rain got in.', action: 'Use the oldest feed first. Leave badly spoiled feed out of the recipe.' },
      { name: 'Bad air around a heap', sign: 'A strong smell, headaches, or a personal gas alarm.', cause: 'Wet heaps rot. They can give off carbon dioxide, ammonia and hydrogen sulphide (H2S), a poisonous gas.', action: 'Leave the bay, stay upwind and let it air out before anyone goes back.' },
    ],
    ifRemoved: 'The plant would live from one trailer to the next. The bacteria would go hungry on quiet days and be overfed on busy ones. Gas output would swing up and down, and the tank could turn acidic.',
    learnMore: [
      { title: 'Why a mix and not one feed', text: `Napier grass gives about ${pct(BALANCE.feeds.napier.ch4 / BALANCE.ch4Generated)}% of the methane here, and press mud about ${pct(BALANCE.feeds.pressMud.ch4 / BALANCE.ch4Generated)}%. Cattle dung gives only about ${pct(BALANCE.feeds.dung.ch4 / BALANCE.ch4Generated)}%. But dung carries living bacteria, and it is rich in buffers, which are natural substances that soak up acid. A digester fed on grass alone turns sour more easily.` },
      { title: 'Change the recipe slowly', text: 'Different bacteria are good at different foods. If the recipe changes overnight, the mix of bacteria needs time to catch up. Operators change feed in small steps, over days or weeks.' },
    ],
  },

  'cotton-pretreatment': {
    purpose: 'Grinds and soaks cotton stalk, which is dry and woody, until bacteria can eat it. It is an optional extra feed, and it is switched off on a normal day.',
    likeThis: 'Soaking dried beans before cooking. The time in liquid softens what is too hard to use dry.',
    steps: [
      'Dry stalk is loaded into the hopper. A magnet pulls out nails and wire, because this feed does not go through the main stone and metal trap.',
      'A hammer mill, a drum of fast swinging hammers, smashes the stalk into small splinters.',
      'The splinters drop into a soaking tank with water and a mild chemical.',
      'The chemical loosens lignin, the natural glue that makes wood stiff. A slow stirrer keeps every piece wet.',
      'A screw lifts the softened stalk out and lets spare liquid drain back into the tank.',
      'A raised conveyor carries the stalk over to the mixing tank.',
    ],
    parts: [
      { key: 'hopper', name: 'Hopper', does: 'Takes in the dry stalk.' },
      { key: 'magnet', name: 'Magnet', does: 'Pulls out steel before it can strike sparks in the mill.' },
      { key: 'hammer-mill', name: 'Hammer mill', does: 'Swinging hammers break the stalk into splinters.' },
      { key: 'mill-motor', name: 'Mill motor', does: 'Drives the hammers.' },
      { key: 'soaking-tank', name: 'Soaking tank', does: 'Holds the splinters in liquid while the chemical works.' },
      { key: 'chemical-tank', name: 'Chemical tank', does: 'Stores the softening chemical and adds it in small doses.' },
      { key: 'stirrer', name: 'Stirrer', does: 'Turns the soaking stalk so that no dry lumps are left.' },
      { key: 'lift-screw', name: 'Lift screw', does: 'Raises the wet stalk out of the tank and lets liquid drain off.' },
    ],
    failures: [
      { name: 'Stalk not soft enough', sign: 'Stiff pieces float in the digester, and gas output hardly rises.', cause: 'Too little soaking time or too little chemical.', action: 'Stop adding stalk and correct the soaking before starting again.' },
      { name: 'Dust in the air', sign: 'A haze hangs around the hammer mill.', cause: 'Dry stalk makes fine dust, and the dust collector or covers are not working.', action: 'Stop the mill and keep sparks and flames away. Fine plant dust in air can explode.' },
      { name: 'Chemical leak', sign: 'A wet patch or sharp smell near the chemical tank.', cause: 'A leaking hose, joint or tank.', action: 'Keep people away and call the trained team. The chemical can burn skin and eyes.' },
    ],
    ifRemoved: `On a normal day nothing would change, because the plant runs without cotton stalk. If stalk were then fed raw, it would give only about ${pct(d('cottonCH4Raw') / d('cottonCH4Treated'))}% of the gas that treated stalk gives. Stiff pieces would float and tangle.`,
    learnMore: [
      { title: 'How much the treatment gains', text: `Raw stalk gives about ${n(d('cottonCH4Raw') * 1000)} litres of methane per kilogram of volatile solids, which means dry matter without the ash. Treated stalk gives about ${n(d('cottonCH4Treated') * 1000)} litres. The energy was always in the stalk. The treatment only opens the way to it.` },
      { title: 'What this model leaves out', text: 'The model counts the stalk and its extra gas, but not the weight of the soaking water and chemical. A real plant has to count both, along with their cost.' },
    ],
  },

  shredder: {
    purpose: 'Cuts long feed, above all napier grass, into short pieces. Short pieces pass through pumps, do not wrap around the agitators (stirrers), and give bacteria more surface to work on.',
    likeThis: 'Chopping greens before making soup. Short pieces stir easily, but long ones wrap around the spoon.',
    steps: [
      'Feed arrives on a belt from the bunker and drops into the hopper.',
      'Two slow, strong shafts turn towards each other and pull the feed in.',
      'Hooked discs on the shafts pass close beside each other and cut the stems, like many pairs of scissors.',
      'Combs along the sides scrape the discs clean, so fibre does not wind around the shafts.',
      'If something jams, the control system senses the strain, turns the shafts backwards for a moment and tries again.',
      'The cut feed falls through the outlet and goes to the conveyor.',
    ],
    parts: [
      { key: 'hopper', name: 'Hopper', does: 'Guides feed onto the shafts and keeps people away from them.' },
      { key: 'cutter-shafts', name: 'Cutter shafts', does: 'Two shafts that turn slowly towards each other.' },
      { key: 'cutter-discs', name: 'Cutter discs', does: 'Hooked steel discs that grab and cut the feed.' },
      { key: 'side-combs', name: 'Side combs', does: 'Clean the discs as they turn.' },
      { key: 'gearbox', name: 'Gearbox', does: 'Turns the fast motor speed into slow, strong movement.' },
      { key: 'motor', name: 'Motor', does: 'Drives the shafts, forwards or backwards.' },
      { key: 'housing', name: 'Housing', does: 'The heavy steel box that holds everything in line.' },
      { key: 'outlet', name: 'Outlet', does: 'Lets cut feed drop out towards the conveyor.' },
    ],
    flowNote: 'All three feeds pass through here. Grass needs it most. Dung and press mud mainly have their lumps broken up.',
    failures: [
      { name: 'Jam', sign: 'The shafts keep reversing, or stop. No feed reaches the conveyor.', cause: 'Too much matted grass at once, or a branch or strap in the feed.', action: 'Stop loading. Trained people cut off the power and lock it off before anyone clears the machine.' },
      { name: 'Stone or steel in the cutters', sign: 'A loud bang, then knocking.', cause: 'A hard object was hidden in the feed. The stone and metal trap comes after the shredder, so nothing has caught it yet.', action: 'Stop at once and have the discs checked. Find out which delivery it came from.' },
      { name: 'Blunt discs', sign: 'Long strings show up in the mixing tank, and the motor uses more power.', cause: 'Sand in the feed wears the edges away.', action: 'Plan a stop to sharpen or change the discs.' },
    ],
    ifRemoved: 'Long grass would go straight to the mixing tank. It would wrap around the agitators, plug the feed pump and float in the digester as a thick mat.',
    learnMore: [
      { title: 'Why shred before the stone trap?', text: 'Feed arrives in matted clumps that hide stones. Shredding opens the clumps, so the trap can catch what falls out. The price is that the shredder meets the stones first. That is why it is slow, strong and able to reverse. Many plants also put a magnet ahead of it.' },
      { title: 'How short is short enough?', text: 'Finer pieces digest faster, but cutting them takes more electricity. The aim is feed that pumps and stirs well, not powder.' },
    ],
  },

  'feed-conveyor': {
    purpose: 'Lifts shredded feed from near the ground to the top of the stone and metal trap. From up there it can drop through the trap and into the mixing tank.',
    likeThis: 'An escalator for grass.',
    steps: [
      'Shredded feed lands on the low end of a moving belt.',
      'A motor turns the drum at the top end, and the drum pulls the belt round in an endless loop.',
      'Raised bars across the belt, called cleats, stop damp feed from sliding back down the slope.',
      'Rollers under the belt carry the weight and let it run freely.',
      'At the top the belt turns over the drum, and the feed falls into the trap.',
      'A scraper cleans off what sticks before the belt goes back down.',
    ],
    parts: [
      { key: 'belt', name: 'Belt', does: 'The rubber loop that carries the feed.' },
      { key: 'cleats', name: 'Cleats', does: 'Raised bars that hold feed in place on the slope.' },
      { key: 'drive-drum', name: 'Drive drum', does: 'The top drum. It grips the belt and pulls it.' },
      { key: 'tail-drum', name: 'Tail drum', does: 'The bottom drum. It turns the belt around and keeps it tight.' },
      { key: 'motor', name: 'Motor and gearbox', does: 'Turn the drive drum slowly and strongly.' },
      { key: 'rollers', name: 'Rollers', does: 'Support the belt along its length.' },
      { key: 'side-walls', name: 'Side walls', does: 'Stop feed from spilling over the edges.' },
      { key: 'scraper', name: 'Scraper', does: 'Cleans sticky feed off the belt.' },
      { key: 'pull-cord', name: 'Emergency pull cord', does: 'A cord along the belt. Pulling it anywhere stops the conveyor.' },
    ],
    failures: [
      { name: 'Belt slips', sign: 'The drum turns, but the belt slows down or stops. It may smell of hot rubber.', cause: 'The belt is loose, wet or overloaded.', action: 'Stop loading and stop the belt. Have it tightened before it wears through or gets hot enough to burn.' },
      { name: 'Belt wanders to one side', sign: 'The belt edge rubs on the frame and feed spills.', cause: 'Feed lands off centre, or a roller is stuck.', action: 'Stop the belt and have the rollers and drums lined up again.' },
      { name: 'Pile-up at the top', sign: 'Feed heaps up at the drive drum.', cause: 'The trap below is full or blocked.', action: 'Stop the conveyor and the shredder, then clear the trap first.' },
    ],
    ifRemoved: `Feed would stay on the ground beside the shredder. A loader would have to lift about ${n(BALANCE.feedTotal)} tonnes a day into the trap, one bucket at a time. The mixing tank would get lumps instead of a steady stream.`,
    learnMore: [
      { title: 'Why it has so many guards', text: 'A belt can pull in a sleeve or a hand faster than a person can react. The points where the belt meets a drum are the worst. That is why real conveyors have covers, side guards and a pull cord, and are locked off before anyone cleans them.' },
      { title: 'A steady stream helps the trap', text: 'The next machine sorts stones from grass while both are falling. That only works if the layer of feed is thin and even. The belt speed sets how thick that layer is.' },
    ],
  },

  'stone-metal-trap': {
    purpose: 'Takes stones and metal out of the feed before it gets wet. This is the last place where they are easy to reach.',
    likeThis: 'Sorting rice by hand before cooking, so that nobody bites on a stone.',
    steps: [
      'Feed falls in from the top of the conveyor in a loose, thin layer.',
      'A strong magnet grabs nails, wire and other steel.',
      'A turning drum with paddles carries the light, springy feed across a gap.',
      'Stones are much heavier for their size. They drop straight through the gap.',
      'Stones and metal fall down a shaft. A small screw at its foot pushes them into the reject bin.',
      'The cleaned feed leaves higher up. A screw conveyor pushes it across to the mixing tank.',
    ],
    parts: [
      { key: 'housing', name: 'Housing', does: 'Encloses the falling feed and keeps dust and flying stones inside.' },
      { key: 'magnet', name: 'Magnet', does: 'Holds steel back while grass falls past.' },
      { key: 'paddle-drum', name: 'Paddle drum', does: 'Carries light feed across the gap.' },
      { key: 'drum-motor', name: 'Drum motor', does: 'Turns the paddle drum at a steady speed.' },
      { key: 'drop-gap', name: 'Drop gap', does: 'The opening that heavy pieces fall through.' },
      { key: 'reject-shaft', name: 'Reject shaft', does: 'Leads stones and metal down to the bin.' },
      { key: 'outlet-screw', name: 'Outlet screw', does: 'A long turning spiral that pushes cleaned feed across to the mixing tank.' },
      { key: 'inspection-door', name: 'Inspection door', does: 'Lets staff look inside when the machine is stopped and locked off.' },
    ],
    flowNote: `About ${n(d('rejects'), 1)} tonnes of stones and metal come out each day, from ${n(BALANCE.feedTotal)} tonnes of feed.`,
    failures: [
      { name: 'Stones get past', sign: 'Knocking in the feed pump, or fewer stones than usual in the bin.', cause: 'The layer of feed is too thick, so stones ride across with the grass.', action: 'Slow down the loading and check the speed of the paddle drum.' },
      { name: 'Magnet is covered', sign: 'Little new metal is caught, although the deliveries have not changed.', cause: 'The magnet is already covered in nails and wire.', action: 'Stop the machine so that trained staff can clean the magnet.' },
      { name: 'Reject shaft is blocked', sign: 'Nothing reaches the bin, and stones rattle inside the trap.', cause: 'The bin is overfull, or wire has made a tangle in the shaft.', action: 'Stop the conveyor, then have the bin emptied and the shaft cleared.' },
    ],
    ifRemoved: 'Stones and metal would go into the mixing tank. They would tear the rubber sleeve in the feed pump and chip the blades of the agitators (stirrers). In the digester they would sink to the floor, where only emptying the tank gets them out.',
    learnMore: [
      { title: 'Sand still gets through', text: 'Fine sand sticks to grass and dung and rides along with it. Over the years some of it settles in the digesters and takes up space that bacteria could use. That is one reason why digesters are emptied and cleaned now and then.' },
    ],
  },

  'reject-bin': {
    purpose: `Collects the stones, wire and other hard pieces that the trap removes, about ${n(d('rejects'), 1)} tonnes a day.`,
    steps: [
      'Rejects leave the foot of the trap and drop into the bin.',
      'Staff look at what was caught. A sudden rise points to a dirty delivery.',
      'A full bin is swapped for an empty one.',
    ],
    parts: [
      { key: 'bin-body', name: 'Bin', does: 'Strong open steel box that can take falling stones.' },
      { key: 'rejects', name: 'Rejects', does: 'The stones and metal caught so far.' },
      { key: 'lifting-lugs', name: 'Lifting lugs', does: 'Steel hooks that a truck or loader uses to pick up the bin.' },
    ],
    failures: [
      { name: 'Bin overfull', sign: 'The heap reaches the outlet of the trap.', cause: 'The bin was not swapped in time, or one load was very dirty.', action: 'Pause the feed and swap the bin before stones back up into the trap.' },
    ],
    ifRemoved: 'Stones would pile up at the foot of the trap until they blocked its outlet. After that the trap could not drop anything, and stones would travel on with the feed.',
    learnMore: [],
  },

  'process-water-tank': {
    purpose: `Keeps fresh water ready for the mixing tank, about ${n(d('freshWater'))} tonnes a day. It is only a top-up, because most of the liquid in the mix is recycled from the far end of the plant.`,
    steps: [
      'The tank is kept topped up, so a short break in the water supply does not stop feeding.',
      'While feed is being mixed, water goes through a pipe to the mixing tank.',
      'The amount follows the feed. More feed means more water.',
    ],
    parts: [
      { key: 'tank-wall', name: 'Tank wall', does: 'Holds the water.' },
      { key: 'lid', name: 'Lid', does: 'Keeps out dust, leaves and mosquitoes.' },
      { key: 'level-gauge', name: 'Level gauge', does: 'A clear tube on the side that shows how much water is left.' },
      { key: 'outlet-pipe', name: 'Outlet pipe', does: 'Leads water to the mixing tank.' },
    ],
    failures: [
      { name: 'Tank runs low', sign: 'The level gauge drops, and the mix in the mixing tank gets thicker.', cause: 'The water supply has failed, or the tank leaks.', action: 'Restore the supply. More recycled liquid can fill the gap for a short time.' },
    ],
    ifRemoved: 'The mix would depend on recycled liquid alone. At first little would change. But salts and ammonia would build up a bit more on every trip around the plant, and in time they would slow the bacteria down.',
    learnMore: [
      { title: 'Why this tank is so tall', text: 'Water runs by itself only from a higher level to a lower one. This tank is taller than the mixing tank, so its water stands higher and flows across without a pump. If the water in it drops too low, the flow stops. Many plants use a small pump instead.' },
    ],
  },

  'mixing-tank': {
    purpose: 'Blends solid feed with recycled liquid and fresh water into slurry. Slurry is a thick soup that a pump can move and bacteria can work in.',
    likeThis: 'Making porridge. You stir the dry part into liquid until the lumps are gone.',
    steps: [
      'Cleaned feed drops in at the top from the stone and metal trap.',
      `Recycled liquid comes back from the digestate liquid tank, about ${n(d('recycleLiquid'))} tonnes a day. It is thin, still warm, and carries living bacteria.`,
      `Fresh water adds about ${n(d('freshWater'))} tonnes a day.`,
      'The agitator (a large stirrer) turns everything over until the lumps have broken up.',
      `The slurry stays here for about ${n(BALANCE.mixingTankHours)} hours on average, so the feed pump always has an even mix to draw from.`,
      'It leaves near the bottom and goes to the feed pump.',
    ],
    parts: [
      { key: 'wall', name: 'Tank wall', does: 'Holds the slurry.' },
      { key: 'cover', name: 'Cover', does: 'Keeps rain out and smells in, and stops people from falling in.' },
      { key: 'feed-inlet', name: 'Feed inlet', does: 'Where cleaned feed drops in.' },
      { key: 'recycle-inlet', name: 'Recycled liquid inlet', does: 'Brings back liquid from the end of the plant. It ends above the surface, so slurry cannot run back up the pipe.' },
      { key: 'water-inlet', name: 'Fresh water inlet', does: 'Adds the top-up of clean water.' },
      { key: 'slurry', name: 'Slurry', does: `The finished mix, about ${pct(BALANCE.slurryTS)}% dry matter. The rest is water.` },
      { key: 'outlet', name: 'Outlet', does: 'Near the floor, so the pump gets slurry and not air.' },
      { key: 'inspection-hatch', name: 'Inspection hatch', does: 'A closed lid for looking in. It is only opened by trained staff with gas meters.' },
    ],
    flowNote: `The whole recipe comes together here. About ${n(BALANCE.slurry)} tonnes of slurry a day leave for the digester.`,
    failures: [
      { name: 'Slurry too thick', sign: 'The dry matter reading climbs, and the pump strains.', cause: `Too little liquid for the amount of feed. Above about ${pct(d('slurryTSmax'))}% dry matter the pump cannot move it.`, action: 'Add recycled liquid or water, and feed less until the mix is thin enough.' },
      { name: 'Tank too full', sign: 'The level alarm sounds and feeding pauses.', cause: 'The feed pump has stopped. Often that is because the primary digester is already too full.', action: 'Find out why the pump stopped. The tank is only showing a problem further along.' },
      { name: 'Poisonous gas at the hatch', sign: 'A smell of rotten eggs, or a personal gas alarm. In strong gas you may smell nothing at all.', cause: 'Stirred slurry can release hydrogen sulphide (H2S) suddenly, above all when sour feed meets recycled liquid.', action: 'Leave at once, stay upwind and raise the alarm. Nobody may lean in or climb in.' },
    ],
    ifRemoved: 'A pump cannot move lumps of grass. Without a mixing tank there would be no slurry. Feed would have to go into the digester dry, where much of it would float in clumps that the bacteria could not reach.',
    learnMore: [
      { title: 'Why reuse liquid?', text: `Recycled liquid saves water, returns bacteria to the start, and arrives at about ${n(d('recycleTemp'))} °C, so the boiler has less work. It also brings back salts and ammonia, which is why some fresh water is still added.` },
      { title: 'Digestion starts here', text: 'Easy parts of the feed, such as sugars, begin to turn into acids within hours. A little gas forms too. That is why even this simple tank counts as a place where gas can be dangerous.' },
    ],
  },

  'mixing-agitator': {
    purpose: 'Stirs the mixing tank so that feed, recycled liquid and water become one even slurry (a thick, pumpable soup).',
    likeThis: 'A very large, slow kitchen mixer.',
    steps: [
      'The motor sits on a bridge above the tank, where it stays dry.',
      'A gearbox turns the fast spin of the motor into a slow, strong turn.',
      'A long shaft carries that turn down into the slurry.',
      'Angled blades push slurry downwards in the middle of the tank. It rises again along the wall.',
      'This loop pulls floating grass under the surface and keeps heavy bits off the floor.',
    ],
    parts: [
      { key: 'motor', name: 'Motor', does: 'Provides the turning power.' },
      { key: 'gearbox', name: 'Gearbox', does: 'Slows the turn down and makes it stronger.' },
      { key: 'bridge', name: 'Bridge', does: 'The steel beam across the tank that carries the motor.' },
      { key: 'shaft', name: 'Shaft', does: 'The long steel rod from the gearbox down to the blades.' },
      { key: 'upper-blades', name: 'Upper blades', does: 'Pull floating grass down into the mix.' },
      { key: 'lower-blades', name: 'Lower blades', does: 'Sweep the slurry above the floor.' },
    ],
    failures: [
      { name: 'Grass wound around the blades', sign: 'The motor uses more power, the shaft shakes, and mixing gets weaker.', cause: 'Long, badly shredded grass.', action: 'Stop and lock off the agitator so that a trained crew can clear it. Then check the shredder.' },
      { name: 'Agitator stops', sign: 'The surface goes still and a layer of grass forms on top.', cause: 'The motor has switched itself off, or the link between motor and shaft has broken.', action: 'Stop adding solid feed until it turns again. Otherwise the tank splits into a floating mat with thin liquid below.' },
    ],
    ifRemoved: 'Grass would float, grit would sink, and thin liquid would lie between them. The feed pump would get almost clear liquid at one moment and a plug of grass at the next.',
    learnMore: [
      { title: 'Not the same as the digester agitators', text: 'This stirrer has its motor in the open air and only has to break up lumps for some hours. The digester agitators work under a gas-tight roof. Their sealed motors run below the surface, and they keep a far bigger tank moving day and night.' },
    ],
  },

  'lt-mixing': {
    purpose: 'Measures how high the slurry (feed mixed with liquid) stands in the mixing tank, and pauses the feed when the tank gets too full.',
    steps: [
      'The meter sits on top of the tank and sends a radar pulse down to the surface of the slurry.',
      'The pulse bounces back. A longer trip means a lower level.',
      'If the level is too high, feed, water and recycled liquid all pause until the feed pump has caught up.',
    ],
    parts: [
      { key: 'sensor-head', name: 'Sensor head', does: 'Sends the pulse and times its return.' },
      { key: 'antenna', name: 'Antenna', does: 'The cone that aims the pulse straight down.' },
      { key: 'mounting-flange', name: 'Mounting flange', does: 'The bolted ring that holds the meter on the cover.' },
    ],
    failures: [
      { name: 'Stuck reading', sign: 'The level stays the same even though the pump is running.', cause: 'Splashed slurry has dried on the antenna.', action: 'Do not trust the reading. Clean the antenna and compare the level with the feed flow meter.' },
    ],
    ifRemoved: 'Nothing would stop the filling when the feed pump stops, so slurry could spill over the top. The opposite could happen too. The pump could empty the tank, run dry and ruin its rubber sleeve.',
    learnMore: [
      { title: 'Why radar and not a float', text: 'A float is simple and works well in clean water. In this tank, grass would tangle around it and hold it down. Radar never touches the slurry.' },
    ],
  },

  'feed-pump': {
    purpose: 'Pushes slurry (the mix of feed and liquid) from the mixing tank into the primary digester. It has to push uphill, because the liquid in the digester stands much higher than in the mixing tank.',
    steps: [
      'Slurry runs from the foot of the mixing tank into the pump. The liquid standing above keeps the pump full.',
      'A motor turns a steel rotor that is shaped like a long corkscrew.',
      'The rotor turns inside a rubber sleeve called the stator. Closed pockets of slurry form between the two.',
      'As the rotor turns, the pockets move along and carry the slurry with them.',
      'The slurry leaves through the feed line, past a non-return valve and a flow meter. It enters the digester below the surface.',
      `While running, the pump moves about ${n(d('feedPumpFlow'))} cubic metres an hour. That is more than the digester needs, so it runs in short turns, for about ${pct(BALANCE.slurryVolume / 24 / d('feedPumpFlow'))}% of the time.`,
    ],
    parts: [
      { key: 'inlet-housing', name: 'Inlet housing', does: 'Takes in slurry from the mixing tank.' },
      { key: 'rotor', name: 'Rotor', does: 'The steel screw that moves the pockets along.' },
      { key: 'stator', name: 'Stator', does: 'The rubber sleeve around the rotor. It is made to wear out and be replaced.' },
      { key: 'cavities', name: 'Slurry pockets', does: 'Closed pockets between rotor and stator. They move towards the outlet as the rotor turns. Here every second one is drawn darker, so you can follow it.' },
      { key: 'joint-shaft', name: 'Joint shaft', does: 'Links the straight-running gearbox to the wobbling rotor.' },
      { key: 'shaft-seal', name: 'Shaft seal', does: 'Stops slurry from leaking out where the shaft enters.' },
      { key: 'gearbox', name: 'Gearbox', does: 'Slows the motor down and adds strength.' },
      { key: 'motor', name: 'Motor', does: 'Drives the pump.' },
      { key: 'outlet-flange', name: 'Outlet', does: 'Connects to the feed line.' },
    ],
    failures: [
      { name: 'Stopped by the digester level', sign: 'The feed pump alarm sounds and slurry flow drops to zero.', cause: 'The primary digester is too full, usually because the pipe to the secondary digester is blocked.', action: 'Clear the blocked pipe. Do not simply restart the pump.' },
      { name: 'Runs dry', sign: 'The flow meter shows nothing, and the pump gets hot and squeals.', cause: 'The inlet valve is closed, the inlet is plugged, or the mixing tank is empty.', action: 'Stop it at once. Slurry cools and lubricates the rubber sleeve, so a dry pump ruins itself within minutes.' },
      { name: 'Worn sleeve', sign: 'The pump runs for longer each day to deliver the same amount.', cause: 'Sand wears the rubber, and slurry slips back past the rotor.', action: 'Plan a stop and fit a new stator.' },
      { name: 'Plugged with fibre', sign: 'The motor uses more power and the flow falls.', cause: 'Long grass, or slurry that is too thick.', action: 'Stop the pump and have it cleared. Then check the shredder and the thickness of the mix.' },
    ],
    ifRemoved: 'No slurry would reach the digester. The mixing tank would fill up and feeding would stop. The bacteria would use up the food they still have, and gas production would fade over the following weeks.',
    learnMore: [
      { title: 'Little and often', text: 'Many small portions a day keep the bacteria working evenly. One big meal a day would cause a rush of acid, gas and foam, followed by a hungry gap. To keep things simple, the model shows the average flow and not each short turn of the pump.' },
      { title: 'Why this kind of pump', text: 'It is called a progressive cavity pump. A fast spinning pump, like the one in a water supply, suits thin liquids, but thick stringy slurry clogs it. This type moves almost the same amount with every turn, whatever it has to push against.' },
      { title: 'It does not give up', text: 'If a valve ahead of it is closed, this pump does not just slow down. The pressure climbs until something stops the motor or something breaks. Real plants fit a pressure switch that stops the pump in time.' },
    ],
  },

  'v-feed-suction': {
    purpose: 'Closes the short pipe between the mixing tank and the feed pump. The pipe leaves the tank near the floor, so an open pump would let nearly all the slurry (feed mixed with liquid) run out.',
    steps: [
      'On a normal day it is fully open, and slurry passes straight through.',
      'When the pump needs work, staff stop the pump and then close the valve by hand.',
      'A flat steel plate slides across the pipe. Its sharp edge cuts through fibre and seals off the tank.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The frame bolted into the pipe.' },
      { key: 'gate', name: 'Gate', does: 'The flat steel plate that slides across the opening.' },
      { key: 'handwheel', name: 'Handwheel', does: 'Turned by hand to move the gate up or down.' },
    ],
    failures: [
      { name: 'Left partly closed', sign: 'The pump runs, but the flow meter shows little or nothing.', cause: 'The valve was not opened fully after a repair.', action: 'Stop the pump before it runs dry. Open the valve fully, then start again.' },
      { name: 'Does not seal', sign: 'Slurry keeps running into the opened pump.', cause: 'A stone or a wad of fibre sits under the gate.', action: 'Open and close it again to wash the dirt away. If it still leaks, close up the pump and plan a proper repair.' },
    ],
    ifRemoved: 'Every repair of the feed pump would start with emptying the mixing tank. A short job would become a long break in feeding.',
    learnMore: [],
  },

  'nrv-feed': {
    purpose: `Lets slurry (feed mixed with liquid) flow towards the digester but not back again. The digester is filled to about ${n(d('digesterLiquidDepth'), 1)} metres and the mixing tank only to about ${n(d('mixingTankLiquidDepth'), 1)} metres. Each time the pump stops, slurry tries to run back.`,
    likeThis: 'A door that opens only outwards. Push from the wrong side and it shuts tighter.',
    steps: [
      'While the pump runs, the moving slurry swings a hinged flap open.',
      'When the pump stops, the flap falls shut by its own weight.',
      'The higher liquid in the digester then presses the flap onto its seat and keeps it closed.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The wide housing that gives the flap room to swing.' },
      { key: 'flap', name: 'Flap', does: 'The hinged disc that opens one way only.' },
      { key: 'seat', name: 'Seat', does: 'The ring that the flap closes against.' },
      { key: 'cleaning-cover', name: 'Cleaning cover', does: 'A bolted lid for removing trapped fibre when the line is shut off and drained.' },
    ],
    failures: [
      { name: 'Flap held open', sign: 'The mixing tank level rises while the pump is stopped.', cause: 'Fibre or a stone is caught between flap and seat.', action: 'Close the digester feed valve by hand to hold the slurry back. Then have the flap cleaned.' },
    ],
    ifRemoved: 'Only the pump itself would hold the digester back while it is stopped. Slurry would creep back through any worn part of it, and the mixing tank could overflow.',
    learnMore: [
      { title: 'It works without being told', text: 'No power, no signal and no person is needed. That is its strength in a power cut, when every pump stops at the same moment. It is not a perfect seal, though, so repairs still need the hand valve further along.' },
    ],
  },

  'ft-feed': {
    purpose: 'Measures how much slurry (feed mixed with liquid) goes into the primary digester. It shows whether the bacteria really get the meal that was planned.',
    steps: [
      'Coils around the pipe make a magnetic field inside it.',
      'Slurry carries electricity a little. As it moves through the field, a tiny voltage appears.',
      'Faster slurry gives a higher voltage. The meter turns that into cubic metres per hour.',
    ],
    parts: [
      { key: 'meter-tube', name: 'Meter tube', does: 'A lined piece of pipe with nothing inside for fibre to catch on.' },
      { key: 'coil-housing', name: 'Coil housing', does: 'Holds the coils that make the magnetic field.' },
      { key: 'electrodes', name: 'Electrodes', does: 'Two small metal buttons in the tube wall that pick up the voltage.' },
      { key: 'display', name: 'Display', does: 'Shows the flow and sends it to the control room.' },
    ],
    failures: [
      { name: 'Wrong reading', sign: 'The flow jumps about, or does not match how fast the mixing tank empties.', cause: 'Grease covers the electrodes, or gas bubbles pass through the pipe.', action: 'Compare it with the change in the mixing tank level. Then have the meter cleaned.' },
    ],
    ifRemoved: 'The operator would have to guess the feed from how long the pump ran. A worn pump or a half-blocked pipe could go unnoticed until gas production had already dropped.',
    learnMore: [
      { title: 'It measures soup, not food', text: `The meter counts volume, and most of that is water. Only about ${pct(BALANCE.slurryTS)}% of the slurry is dry matter on a normal day. To know the real meal, the operator also needs the dry matter measured in a sample.` },
    ],
  },

  'v-feed-digester': {
    purpose: 'The last valve before the primary digester. Closing it keeps the slurry (feed mixed with liquid) inside the digester while someone works on the feed line, the flow meter or the non-return valve.',
    steps: [
      'On a normal day it stays fully open.',
      'For work on the feed line, the pump is stopped first. Then this valve is closed by hand.',
      'The pipe behind it can now be drained and opened while the digester stays full.',
    ],
    parts: [
      { key: 'body', name: 'Valve body', does: 'The frame bolted into the feed line.' },
      { key: 'gate', name: 'Gate', does: 'The steel plate that holds back the digester slurry.' },
      { key: 'handwheel', name: 'Handwheel', does: 'Moves the gate by hand. It can be chained so that nobody opens it by mistake.' },
      { key: 'rising-stem', name: 'Rising stem', does: 'The screw rod that sticks out when the valve is open, so its position can be seen at a glance.' },
    ],
    failures: [
      { name: 'Closed while the pump runs', sign: 'The flow falls to zero, and the feed line shakes or leaks at a joint.', cause: 'The valve was closed before the pump was stopped, or not opened again after a repair.', action: 'Stop the pump at once. This type of pump keeps pushing and can burst a pipe.' },
    ],
    ifRemoved: `The non-return valve would be the only thing holding back about ${n(BALANCE.primaryVolume)} cubic metres of slurry. Nobody could safely open the feed line, because one piece of fibre under that flap would let the tank run out.`,
    learnMore: [],
  },
};
