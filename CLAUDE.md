# CBG Plant Explorer
Browser 3D model of one 5 t/day compressed biogas plant, for beginners. Educational only.
Read `docs/PROGRESS.md` first (current state, next step), then `docs/SPEC.md` (approved, do not re-plan).

## Commands
- `npm run dev` → http://localhost:5180 (5173 belongs to another program; never touch it)
- `npm run typecheck` · `npm test` (Vitest) · `npm run e2e` (Playwright with installed Edge, on a fresh build at 5181; run it alone, timings suffer beside other work) · `npm run e2e:changes` (4 min: faults and controls visibly change the plant) · `npm run check` (all but that)

## Folder map
- `src/data/equipment.ts` the ONE file with equipment IDs, positions, sizes, connections
- `src/data/content/` explanation text only, by section; Hindi in `hi/`, looked up by the English text (see PROGRESS)
- `src/sim/` engine; pure TypeScript, no DOM, no Three.js
- `src/scene/parts/` shared pipe, valve, tank, motor builders; `src/scene/machines/` one builder per machine
- `src/ui/` DOM panels, controls, tour
- `tests/` unit · `e2e/` browser · `docs/shots/` screenshots (not in git)
- `docs/assumptions.md` values and sources · `docs/decisions.md` choices made

## Core rules
- One sim engine drives every reading and animation. Never animate from made-up numbers.
- Data, simulation, 3D and text stay separate. Look items up by ID, never duplicate IDs or connections.
- Every number shown needs a row in assumptions.md: sourced, calculated or assumed. Never invent a source.
- Build geometry in code from the shared parts. No downloaded or paid assets.
- Calm, matte, mid-tone colours. No glare, bloom, flashing. Text ≥ 16 px everywhere, 3D labels included.
- Plain English for a beginner; spell out a term the first time.
- Pause-motion must stop all motion. Low-quality mode must stay usable.
- Look at your own screenshots before calling visual work done.
- Keep commands quick: run typecheck, unit and e2e as parallel calls in one message; split e2e into independent spec files; aim for check scripts under a minute. Never skip or thin out checks to save time.
- Something fails three times: use the simplest working alternative and log it in decisions.md.
