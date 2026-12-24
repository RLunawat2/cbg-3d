# Stage 5 brief (same for every plant section)
Bring every item of your section to the standard of the primary digester. Read first: CLAUDE.md, docs/SPEC.md, docs/PROGRESS.md, `src/scene/README.md` (quality bar, how to add a machine), `machines/digester.ts` and `fitted.ts` as the example, your section's current builders, its items in `src/data/equipment.ts`, its text in `src/data/content/explain/`, and what the engine exposes (`src/sim/index.ts`, `types.ts`, `state.ts`, `readings.ts`).

The spec is approved: no brainstorming, no planning round. You are the only agent working. Stay on the current branch. Do not commit, do not switch branches, no git stash/checkout/reset/clean, no subagents. The dev server on 5180 is running; leave it running and stop only what you started.

## Every major machine (`major: true`)
1. Outside: true size, right proportions, recognisable to someone who knows the real machine; supports, flanges, access, motor, guards, tag.
2. Cutaway: the inside a learner needs to understand how it works, layers in distinct calm colours, nothing hanging in the air.
3. Moving internals driven by the engine: shafts, screws, belts, pistons, liquid levels, gas or material passing through in the true direction. The material changes where the machine changes it (long grass in, short pieces out).
4. Exploded view: pieces part in a sensible order and direction, no intersections, names readable.
5. Every `parts[].key` in the text has a real piece; names attached to moving pieces move with them (`k.label(key, at, mesh)`).
6. Its faults show by themselves, whenever the engine knows them (stopped, tripped, blocked, full, hot, leaking, off-spec).

## Smaller items (valves, meters, pumps that are not major, posts, vehicles)
Right shape for their type, every part key has a piece, moving pieces follow the engine (valve position, gauge needle, lamp), good when flown to. Share one builder per type; a difference that the text explains must be visible.

## Rules
- Add your items to `finished` in `tests/scene.test.ts` and lower the count below it.
- If text and 3D disagree, find out which is physically right and fix the other. Layout errors in `equipment.ts` may be fixed when `validate.ts` still passes. Tell the coordinator about both.
- Calm, matte, mid-tone; no glare or flashing; nothing strobes at high time speed; pause stops everything; low quality still teaches.
- Budget: README. About 15,000 triangles closed per major machine in high, less for small ones.
- Ponytail full: the least new code that fully does the above. Reuse Kit, parts and palette; extend a shared part only when two machines need it; no abstraction, option or "for later" code; delete what you replace; comment only a why; one small test for non-trivial logic. Never cut anything in this brief, accessibility or error handling.
- Economical: while working run only relevant tests; per round look at a few well-chosen screenshots, several machines per round. Save files often, a pause may come at any time.

## Before you finish
Be your own critic with the list of what the digester's critic found: labels over or through things, pipes that seem to end in the wrong place, two faults that look alike, names that stay behind when a part moves, clutter at 1280x720, trouble that shows only in the real app at `/` and not on the test page. Look at each major machine closed, open, apart and in its faults, in the real app for at least three of them.
Then: typecheck and unit tests in parallel, and after that the full `npm run e2e` alone (about a minute). Save 8 to 15 screenshots as `docs/shots/stage5<letter>-*.png`. Update the known gaps in docs/PROGRESS.md.

Return under 250 words: what is finished, triangles/draw calls/fps, test results, changes to text or layout, honest gaps, screenshots saved.
