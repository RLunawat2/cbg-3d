# 3D view: how it works and how to add a machine

`createPlantView(container, options)` in `index.ts` is the only thing the app uses; its types are in `api.ts`. The view reads the simulation and never steps or changes it: do `sim.step()` in `onFrame`. Try things on `/dev-scene.html` (`?view=cleaning ?select=boiler ?cut=boiler&apart ?quality=low ?paused ?reduced`).

| Folder / file | What |
|---|---|
| `core/` | pure numbers, unit-tested: routes, picking shapes, camera side, walking, labels, pipe posts |
| `core/callouts.ts` | where part names go |
| `parts/` | shared pieces: every function returns one painted geometry (or a few, when something turns) |
| `machines/` | one builder per machine, `index.ts` is the registry, `kit.ts` the helper, `types.ts` the contract |
| `pipes.ts` `flow.ts` | all connections, and the moving markers |
| `batch.ts` | merges still pieces so the whole plant costs about 20 draw calls |
| `site.ts` `nav.ts` `labels.ts` `highlight.ts` | surroundings, camera, names, outlines |

## Units and axes
Metres. x = east, y = up, z = south. A builder works in the item's own frame: origin at the centre of its base. Never position or turn `group`: the view does that. Items on a pipe use `onPipe()` in `inline.ts`: there x runs along the flow and the origin is on the pipe axis.

## Adding or replacing a machine
1. Write `export const myMachine: MachineBuilder = (ctx) => { const k = new Kit(ctx); ...; return k.finish({...}); }` in the section file, and change its line in `machines/index.ts` (an id wins over a type).
2. `k.add('part-key', geometry, options)`. Keys must be the `parts[].key` of `src/data/content/explain`; the panel uses them for `highlightPart`. `k.alias(have, ...names)` gives a piece more names.
3. `k.lead(part, port, points)` makes a flange exactly at the port with pipework into the body. **Every pipe port needs one**; a test checks it.
4. Read sizes and ports from `ctx.item`, pipe sizes from `ctx.lines[port].dn`, never type them again.

Options of `k.add`:
- `role`: *(none)* = never moves by itself, merged. `'moving'` = turns; own draw call when near, merged at rest when far. `'always'` = own draw call at any distance (levels, flames): use sparingly. `'inside'` = only drawn while the machine is open, exploded, or its parent is open; free otherwise.
- `shell: true`: outer piece that the cutaway slices. Set `cutFacing` (0 = east, PI/2 = south), `cutAngle`, `cutCentre` in `finish`. Children of an open machine (agitators, coils) show by themselves; the view can turn the cut toward a child.
- `explode: [x, y, z]`: travel when taken apart. `k.explode(key, by)` moves a whole part; use this for pieces that `update` also positions. A major machine with no travel at all gets a rough default.
- `k.explode(key, by, after)`: `after` (0..1) lets a part leave later than the others.
- `k.liquid(key, R, paint)` returns `setLevel(y, frame)`: surface plus cut faces for a round tank; pass the frame and the surface moves.
- `k.section(key, sheet([[r, y], ...], paint))`: a flat piece on both cut faces, to show wall layers or thickness. `k.edges(key)` gives the two frames themselves (x outward, y up), for anything that moves on a cut face.
- `count`: many copies in one draw call. Set them each frame with `place()` (or `lay()` for flat pieces), then `instanceMatrix.needsUpdate = true`.
- `k.swarm(key, geo, count, size, path)`: drops or lumps along a path; call what it returns in `update` with a step taken from the engine.
- `k.label(key, at, on)`: where the name of the part points. Put it on the side that faces the opening: a name only shows while the camera can really see its point. Give several points and the first one in sight is used. Names come from the explanation, and stand by themselves in a column on each side of the open machine.

`finish({ through: true })`: for sensors and pipes that go through the wall or roof of their parent. Selecting them opens the parent with a cut face right beside them. Items mounted on a sector that is cut away disappear with it.

`finish({ shapes })`: rough boxes and cylinders for picking, label hiding and camera choice. The default is the item's full box, which is wrong for open frames.

`finish({ focus })`: the box that fly-to frames once the machine is open, for a small press on a tall frame. Hollow items on a pipe (`HOLLOW` in `pipes.ts`) get a gap in the pipe, so their inside shows.

## Parts
Shapes stand on y = 0 (`box casing cyl revolve dome`), move with `put`, point with `aim`, merge with `join` (which uses up its inputs). Pipe pieces and valves lie along x. `revolve` takes a profile listed bottom to top. Detail follows quality by itself through `around(r)` and `isHigh()`.

## Gas and displays
`machines/gas.ts` shows gas the same way everywhere: `METHANE` and `CARBON_DIOXIDE` are the only two dot colours, `streams()` runs collars along pipes inside a machine (none where nothing flows), `beadFace()` draws beads on a cut face. `screen(w, h)` in `parts/` is a display with live text; give it a mesh with `role: 'moving'` and dispose it. An item that drives about gives `finish({ carrier })`: its name and outline follow that group.

## Materials and colour
One matte Lambert material for everything; the colour is in the geometry, chosen from `PALETTE` or from `MEDIA[...].colour` for anything that carries a medium. `MAT.glass` for see-through pieces. A private material costs a draw call and must be freed in `dispose`. `fading(to)` gives a material whose `amount.value` slides every colour towards `to` (cooling pipes, sour slurry). No shiny, glowing or pure white/black surfaces.

## Animation
`update({ dt, time, sim, speed, open })` runs every frame that is not paused; `dt` is 0 when paused, so multiply everything by it. Turn shafts at `speed * SPIN.slow|medium|fast`, never at true rpm. Ease towards new values with `follower()`, never jump or flash. Skip work on inside pieces while `f.inside` is false. Do not create objects in `update`.

`stream(k, key, points, { count, size, from, to })` in `machines/stream.ts` sends drops of gas, water or smoke along a path through an open machine; `puffs()` shows escaping gas. Shutdown and control valves have a clear body: `hasClearBody` in `equipment.ts` makes the pipe leave a gap there.

## Quality bar (the primary digester, `digester.ts` and `fitted.ts`)
Match this for every major machine:
- Outside: true size, real access (ladder, platform, door), flanges, supports, cables, and the tag in raised letters with `sign()`.
- Cutaway: every layer has its own calm colour on the cut face; the cut runs through a pipe or sensor where that explains something; nothing hangs in the air: put the cut through pipes that enter the wall, and keep supports with what they hold. Things still hidden behind a cut face are hinted by themselves as pale shapes.
- Every moving thing reads the simulation, stops on pause, and has a speed limit so that nothing strobes at high time speeds.
- Every `parts[].key` has a piece; add the item to `finished` in `tests/scene.test.ts` (and lower the count below it).
- Faults show by themselves: things stop, turn grey, change colour, fill up or vent. Labels of items with an alarm, and of the item where a running fault sits, turn amber; that is built in.
- Look at it closed, open, apart, from close by, in low quality and in each fault: `node tools/shots-scene.mjs <folder> dg` is the list to copy.

## Things that drive, belts and valves
- `roams: true` on a machine (the tractor): `update()` changes its `shapes` and `labelAnchor`; name, picking and the camera (when selected) follow. Its pieces have the role `always`. `haulage.ts` is the one timetable for tractor and loader.
- `pieces.ts`: loose feed as one swarm that follows the recipe, and `runLamp()` for a switch box.
- `lineValves.ts`: hand valves, non-return valves and magnetic meters. They hold their own piece of pipe (`holdsPipe`), so the line is drawn with a gap there and the inside can be seen.

## Looking into an open machine (shared, nothing to do per machine)
- `see.ts`: whatever stands between the camera and the box of the open machine is drawn see-through, for every Lambert material marked with `mayGiveWay()`. `flyTo` first looks for a free side within 45 degrees of the opening.
- Names of other items and pipes never lie over the open machine or the selected item (`kept` in `labels.ts`); alarms do. Lines of part names pass behind every `screen()`.
- An open machine has no outline; a closed one has it only round its silhouette (stencil).
- Falling feed fades away when the machine stops: multiply its size by a `follower` of the running state.

## Budget
Under 250 draw calls high, 150 low, at any named view (now about 20 to 60). Aim for about 15,000 triangles per major machine closed in high (the digester has 15,000 closed; opening it adds 19,000, half of it small instanced pieces) and a third of that in low: high quality also builds the low version for far away. `view.stats()` shows both.

## Checks
`npx vitest run tests/scene.test.ts` and `npx playwright test scene`. Pictures: `node tools/shots-scene.mjs <folder> item boiler cut:boiler apart:boiler`, then look at them.
