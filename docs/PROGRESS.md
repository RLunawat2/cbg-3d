# Progress
**All six stages and the Hindi version are finished (26 Dec 2026).** Nothing is in progress. What is known to be incomplete is under Known gaps.

Audit: `npm test` (units), `npm run e2e` (browser: every item opens with text, every major cutaway visibly opens, tour, faults, layouts), `npm run e2e:changes` (about 4 minutes: every fault and control visibly changes the plant). Speed at 1440x900 on an Intel Arc 140V: 98 to 118 fps high, 120 low.

| Stage | Status | Commit / notes |
|---|---|---|
| 0 Setup | done | tooling, spec, rules |
| 1 Assumptions, data, flow diagram | done | 127 items, 73 connections, balance closes; shots in `docs/shots/stage1-*.png` |
| 2 Simulation, app shell and readouts | done | `src/sim/`, `src/ui/`; shots in `docs/shots/stage2-*.png` |
| 3 Whole plant, pipes, navigation | done | `src/scene/` (read its README.md); shots in `docs/shots/stage3-*.png`; 12-52 draw calls |
| 4 Primary digester (quality standard) | done | passed an independent critic after two rounds; `machines/digester.ts`, `fitted.ts`; shots `stage4-*.png`; the bar is in `src/scene/README.md` |
| 5a Feed | done | `yard.ts`, `haulage.ts`, `feed.ts`, `feedPump.ts`, `lineValves.ts` (all hand and non-return valves, liquid flow meters); shots `stage5a-*.png` |
| 5b Digestion rest + cleaning | done | |
| 5c Upgrading + dispatch | done | |
| 5d Digestate + safety | done | |
| 6 Faults, tour, performance, audit | done | |

## Hindi (`src/data/i18n.ts`)
- English is the only place where text is written. Hindi is looked up by the English text when something is shown, with numbers as slots: "About 37 °C" is the key "About {1}". So numbers can never differ between the languages.
- **After changing or adding an English text**: `npx vitest run hindi` names every missing and every outdated entry; put the Hindi into `src/data/content/hi/*.json` (`ui.json` holds the words of the interface). Words and style: `docs/hindi-glossary.md`.
- Panels get it for free through `h`, `setText`, `setAttr`. Text that skips these (canvas, `replaceChildren`, joined sentences) needs `tr` or `fill`. `HINDI_LIST=1 npx playwright test hindi` lists English left on screen.
- `tools/hindi-join.py` turns numbered translation lists into the JSON files.

## How the data is shaped (read before using it)
- **`src/data/design.ts`**: `DESIGN.key = { value, unit, id }`, shorthand `d('key')`. A test compares every value with its row in `assumptions.md`, so change both.
- **`src/data/balance.ts`**: `BALANCE` is the normal-day result (per day). `DESIGN_FLOWS[flowKey]` is the normal flow per hour. The Stage 2 engine must settle to these.
- **`src/data/equipment.ts`**: `EQUIPMENT`, `CONNECTIONS`, `getItem`, `getConnection`, `connectionsOf`, `worldPort`, `pointAlong`, `SITE`. Metres; x east, y up, z south; `position` is the centre of the base in site coordinates, for children too. Ports are local offsets with an outward direction.
- **Lines** are declared with `line(...)`; the path `'z5 y5 x34'` is a list of axis moves between the two ports. `route` is the finished list of points. `flowKey` names the simulation value that drives it.
- **Items on a line** (valves, meters, flame arrestors, gas detectors, emergency stops) are declared with `onLine(...)`, placed by `on: [[id, metres]]`, and get their position from the route.
- **`parentId`** marks parts in or on a bigger item (agitators, coils, relief valves, sensors). `major` marks items that need a cutaway and exploded view.
- **`src/data/media.ts`** holds the shared colours; **`src/data/content/roles.ts`** has one sentence per item.
- **`src/data/validate.ts`** checks everything, including pipes against equipment and pipes against pipes. Run it after any layout change.
- **`src/ui/flowDiagram.ts`**: `mountFlowDiagram(container, { onSelect })` returns `{ select, dispose }`. Box positions are in `flowLayout.ts`. New connections must be drawn or added to `LEFT_OUT` in `tests/flowLayout.test.ts`.
- Screenshots of the app: `node tools/shots-app.mjs [folder] [names]`.

## How to use the engine (`src/sim/index.ts`)
```ts
const sim = createSim();                              // starts as a settled normal day
sim.step(realSeconds * sim.controls.timeSpeed);       // every frame; cap realSeconds at about 0.05
sim.setControl('feedRate', 250); sim.injectFault('foaming'); sim.respond('foaming', 'add-antifoam');
```
Never write to `sim.state`. `readings`, `flows`, `machines`, `valves` and `vessels` are the same objects all the time, updated by `step`. A control, fault or stop button shows after the next `step`, so a paused view must not expect a change.
- **`sim.readings.key`**: plain numbers; units in `READING_UNITS`. **`sim.itemReadings(id)`**: rows `{ label, value, unit, status }` for any of the 127 items.
- **`sim.flows[flowKey]`**: `value` is averaged over about 1.5 real seconds; `fraction` (0 to 1.5) is the animation speed. 1 means a normal day, or full flow for lines that normally idle (`FLOW_SCALE`).
- **`sim.machines[id]`**: `running` and `speed` (1 = normal). Pick a calm visual speed and multiply; never spin at true rpm times time speed.
- **`sim.valves[id]`**: 0 closed to 1 open.
- **`sim.vessels`**: VPSA step, pressure, loading and valves at the *displayed* cycle position, which never runs faster than one cycle per 8 real seconds. Vessel pipe `fraction` follows it. `sim.cyclePhase()` is the true position. `vesselAt()` in `vpsaCycle.ts` gives any vessel at any position.
- **Useful state to draw** (read only): `state.foam` (m), `d1.crust`, `d1.mixing`, `holderLevel`, `cascadeLevel`, `truckHere`, `truckKg`, `filling`, `stageTemp`, `stagePressure`, `bedResidual`, `lel`, `esd`.
- **Faults**: `FAULTS[id]` has the item and line to mark, the action ids and `speed`, a good viewing speed that the app should set. `state.faults[id].stage` goes running, recovering, over. `respond` returns fix, helps, wrong or refused. Words are in `src/data/content/faults.ts`; show an action's `why` afterwards, or `REFUSED_TEXT`.
- **Responses move the real controls** (for example "cut the feed" moves the feed slider), so sliders must follow `sim.controls`. The user brings them back, or `resetControls()` does.
- **Alarms**: `state.activeAlarms` and `state.alarmLog` (newest first, `count` for repeats). At high speed an alarm can come and go within a frame: keep a cleared alarm on screen for a few seconds.
- **`pressEsd()`, `resetEsd()`, `reset()`, `balanceCheck()`, `snapshot()`** do what they say.
- **Text**: `content/controls.ts`, `content/faults.ts`, `content/alarms.ts`. Ranges: `CONTROL_SPECS`, normal values: `NORMAL_CONTROLS`, speeds: `TIME_SPEEDS`.
- **What to expect**: twice the feed raises the acid alarm on day 4, pH falls below 6.9 on day 13, and gas is below normal on day 15. 1.5 times the feed stays alive but in alarm.

## Known gaps
- Engine: feeding is an average, and trucks and tankers are simple on/off visits; the feed pump runs steadily instead of half the time.
- Engine: VPSA flows are cycle averages; pressure and loading inside a vessel are shapes drawn from the cycle position, not solved gas flow. The controller holds product carbon dioxide at 3.5% while there is spare capacity.
- Engine: the boiler cannot hold the digester above about 41 °C, so the "too hot" alarm (42 °C) cannot be reached.
- Engine: safety valves (PSV) never open, and the fire pump, hydrants and dryer have no fault or control. Only the gas cleaning detector sees a leak; the one at the gas holder reacts to venting.
- Engine: a digester left sour for about six weeks cannot be saved by the offered actions; use `reset()`.
- Engine: gas composition reaching the product depends on simple shares; carbon dioxide dissolving in slurry is only a rough estimate.
- No published figure was found for VPSA vacuum level, VPSA cycle time, relief valve set points or flare distance in India. They are marked assumed.
- IS 16087:2025 exists but was not read. Limits come from the 2013 text and IndianOil's copy of the 2016 table.
- Some sources (S10–S13, S15–S18) were seen only in search results, not opened.
- One source (S18) gives a much higher raw gas flow for 5 t/day; see the end of `assumptions.md`.
- Equipment sizes not listed in `assumptions.md` are assumed typical sizes.
- The diagram leaves out drains, instrument air, cables, the fire main, and most instruments; a note on it says so in general terms.
- Layout: the CBG cascade has a hand shut-off valve but no automatic shutdown valve on its outlet, and it fills trucks as if by a single bank. The explanation text says so.
- Layout: the scrubber's fresh water and used liquid pipes are left out; the text says so.
- 3D: the bunker heaps show the recipe, not a stock: the engine has none. Water tank and soaking tank levels are fixed for the same reason.
- 3D: measured on an Intel Arc 140V only; no touch walking.
- App: power cables only say "Power on"; the engine has one total for the gas machines.
- App: below about 1,410 px wide, or with a side panel open, the flow diagram must be dragged to see all of it.
- Digester: the roof is a single membrane without a support blower, to match the text. In a very crowded view an alarm label can push a part name aside.
- 3D: the VPSA valve skid stays small on screen with both side panels open; cabinet names in the electrical room show only when close; the gas truck drives only at 1 minute per second or slower; the fibre lorry and tanker fade in and out.
- Hindi: changing the language reloads the page, so the plant starts again at day 1. Units and tags stay in Latin letters, and signs painted on machines stay English. No Hindi-speaking plant engineer has read the texts.
- The critics' fixes were checked by the coordinator in pictures and tests, not by a second critic round. Not tested with a screen reader.
