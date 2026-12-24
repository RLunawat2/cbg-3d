# Progress
**Now:** Stage 2. **Next:** Stage 3.

| Stage | Status | Commit / notes |
|---|---|---|
| 0 Setup | done | tooling, spec, rules |
| 1 Assumptions, data, flow diagram | done | 127 items, 73 connections, balance closes; shots in `docs/shots/stage1-*.png` |
| 2 Simulation | in progress | |
| 3 Whole plant, pipes, navigation | – | |
| 4 Primary digester (quality standard) | – | |
| 5a Feed | – | |
| 5b Digestion rest + cleaning | – | |
| 5c Upgrading + dispatch | – | |
| 5d Digestate + safety | – | |
| 6 Faults, tour, performance, audit | – | |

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
- Screenshots: `node tools/shots-stage1.mjs`.

## Known gaps
- No published figure was found for VPSA vacuum level, VPSA cycle time, relief valve set points or flare distance in India. They are marked assumed.
- IS 16087:2025 exists but was not read. Limits come from the 2013 text and IndianOil's copy of the 2016 table.
- Some sources (S10–S13, S15–S18) were seen only in search results, not opened.
- One source (S18) gives a much higher raw gas flow for 5 t/day; see the end of `assumptions.md`.
- Equipment sizes not listed in `assumptions.md` are assumed typical sizes.
- The diagram leaves out drains, instrument air, cables, the fire main, and most instruments; a note on it says so in general terms.
- Pipe supports and the pipe rack structure are not in the data; Stage 3 should add them along routes at about 5 m.
