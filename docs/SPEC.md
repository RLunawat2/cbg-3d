Build a browser-based, explorable 3D model of one CBG (compressed biogas) plant that teaches a beginner how every machine, pipe, valve and instrument works.

# HOW TO WORK
- Run all stages to completion without waiting for me. This spec is approved: skip brainstorming and plan approval, make sensible choices, and log them in `docs/decisions.md`.
- First save this whole prompt to `docs/SPEC.md`. Create a `CLAUDE.md` under 40 lines with commands, folder map, core rules and a pointer to `docs/PROGRESS.md`.
- You are the coordinator. Give each stage, and each plant section in stage 5, to a fresh subagent, one at a time. Tell it to read SPEC, PROGRESS and the relevant code, and to return only a short summary.
- After each stage: run the tests, open the app in a browser, take screenshots, compare with the spec, fix problems, commit, update PROGRESS, then start the next stage immediately.
- If browser tools are missing, install Playwright in this project.
- If context is compacted or the session restarts, read PROGRESS and continue from there.
- If something fails three times, use the simplest working alternative, log it and move on. Stop only if you truly cannot continue without me.

# SPEC

## Plant
India, 5 t/day CBG. Feed: napier grass, cattle dung, press mud; optional cotton stalk with pretreatment. Wet mesophilic digestion (~37 °C). VPSA upgrading. Cylinder filling at ~250 bar.

## Equipment
- Feed: weighbridge, bunker, shredder, conveyor, stone/metal trap, mixing tank, feed pump
- Digestion: primary and secondary digesters, agitators, heating coils, boiler, gas holder, pressure/vacuum relief valve
- Cleaning: condensate trap, blower, H2S scrubber, chiller, carbon filter
- Upgrading: feed compressor, VPSA vessels and valves, vacuum pump, buffer tank, off-gas line
- Dispatch: dryer, gas analyser, multi-stage compressor with intercoolers, cascade, filling point
- Digestate: separator, solids store, liquid tank, recycle line
- Safety/utilities: flare, flame arrestors, gas detectors, emergency shutdown, fire water, electrical panel, control room

## Experience
- Orbit, walk mode, searchable equipment list with fly-to, and a guided tour following one tonne of feed.
- Click any item: purpose, working steps, parts, inputs/outputs, live values, failures, effect of removing it. Basics first; detail under "Learn more".
- Major machines: cutaway, exploded view and moving internals.
- Pipes: complete routes, with moving, labelled, colour-coded flow. Speed follows the simulation.

## Simulation
- One engine drives every reading and animation.
- Controls: feed rate/mix, temperature, retention time, agitator, H2S, VPSA pressure, compressor, time speed.
- Total mass and methane must balance. Overfeeding gradually acidifies the digester. VPSA vessels cycle. A full gas holder sends gas to the flare.
- Faults: digester cooling, acidification, foaming, agitator failure, saturated carbon, blocked pipe, stuck VPSA valve, compressor trip, gas leak. Show cause, knock-on effects, alarm and correct response.
- Check: 5 t/day CBG at 95% CH4 needs ~11,000–12,000 Nm³/day raw gas at 55% CH4 and 97% recovery.

## Rules
- Research typical values and IS 16087. Log value, unit, source and status (sourced/calculated/assumed) in `docs/assumptions.md`. Never invent sources.
- TypeScript, Vite, Three.js. Keep simulation, 3D and explanation text separate. One equipment data file holds IDs and connections.
- Build machines in code from shared pipe, valve, tank and motor parts. No paid assets.
- Realistic proportions; calm, matte, mid-tone colours. No glare, bloom or flashing. Text at least 16 px. Include pause-motion and low-quality modes.
- Label the app educational, not for design or safety use.

## Stages
1. Assumptions, equipment/connection data, 2D flow diagram
2. Simulation with tests and simple readouts
3. Whole plant in simple shapes, all pipes connected, navigation
4. Primary digester at final quality. Have a separate subagent critique its screenshots against the spec; improve it until it passes. This sets the standard.
5. Remaining machines, one plant section at a time, matching the digester
6. Faults, tour, performance, final audit

## Finished when
- All tests pass, and an automated check confirms every item opens, has an explanation and has valid connections.
- Every major machine has a working cutaway, and every control and fault visibly changes the plant.
- The app is left running. Give me the link, the command to reopen it, and an honest list of anything incomplete.

Start now and continue through stage 6.
