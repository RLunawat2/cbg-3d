# Decisions
| # | Stage | Decision | Why |
|---|---|---|---|
| 1 | 0 | Dev server on port 5180, strict | 5173 is in use by another program on this computer |
| 2 | 0 | Playwright drives the installed Edge (`channel: msedge`) | Needed for the repeatable "every item opens" check; avoids a browser download |
| 3 | 0 | Plain TypeScript + DOM, no UI framework | Few panels; keeps the app small and the 3D loop simple |
| 4 | 0 | WebGLRenderer, not WebGPU | Works on the widest range of ordinary computers |
| 5 | 1 | Feed 95 t napier, 45 t press mud, 35 t dung per day; cotton stalk off by default | Closes the methane balance; the spec calls cotton stalk optional |
| 6 | 1 | One primary (32 m) and one secondary (28 m) digester, 39 days total | Matches the spec wording; keeps loading below 4 kg VS/m³/day |
| 7 | 1 | Recycle 150 t/day of separated liquid | Brings slurry to about 11.7% solids with little fresh water |
| 8 | 1 | Boiler burns scrubbed biogas (about 6% of gas made) | Off-gas is too weak to burn; upgrading still gets the full 11,564 Nm³/day |
| 9 | 1 | Four VPSA vessels, 5 bar(g) and 0.2 bar(a), 12-minute cycle | Assumed; easy to follow and inside the 4–8 bar range found |
| 10 | 1 | Gas cooler and chiller are separate items | Shows a beginner that cold water, not magic, dries the gas |
| 11 | 1 | Routes written as axis moves between ports | Makes every route complete and square by construction |
| 12 | 1 | 127 items, slightly over the 80–120 guide | Every valve, meter and safety device stays clickable |
| 13 | 1 | Gas detectors and emergency stops sit on two buried cable loops | Gives each one a real connection without dozens of cables |
| 14 | 1 | Overview diagram hides cables, fire main, drains and instrument air | Readability first; a test lists exactly what is hidden |
| 15 | 1 | Used the 2013 text of IS 16087 and IndianOil's 2016 table | The only versions we could actually read |
| 16 | 1 | Flare 20 m clear of everything that holds gas | Assumed; no Indian figure found |
| 17 | 2 | Digestion as two steps: solids to acids, acids to methane, with bacteria that grow and wash out | Shortest model in which overfeeding turns sour by itself, slowly, and can recover |
| 18 | 2 | Constants in rows M-01 to M-51 tuned to the design balance | No plant data; marked assumed. The primary digester then makes 75% of the gas, as Stage 1 guessed |
| 19 | 2 | Retention time is changed by recycling less or more liquid | The tanks cannot change size; it keeps mass balanced and shows the link with thickness |
| 20 | 2 | Steps end on fixed one-minute marks of simulated time | Same result at any frame rate, bounded cost |
| 21 | 2 | Feed pump, trap and conveyor run at the average rate | On/off cycles would flicker at high time speeds |
| 22 | 2 | Faults set only a physical cause; wrong actions act on the same physics | Knock-on effects come from the model, not a script |
| 23 | 2 | Compressor trip starts from a failed cooler fan; blocked pipe is the overflow between digesters; the leak is after the blower | Each gives a clear chain that a beginner can follow |
| 24 | 2 | Acidification fault is a feed scale that reads low | The slider still looks normal, so the reader must find the cause in the readings |
| 25 | 2 | Saturated carbon fault lowers the carbon's capacity instead of adding hydrogen sulphide | Keeps the mass balance true |
| 26 | 2 | Off-spec limits are the 2016 table; gas must be clearly good again before it is accepted | Real limits, without flickering between good and bad |
| 27 | 2 | Added controls for dosing air and delivery trucks | Needed to show a full cascade and the price of extra air |
| 28 | 2 | Cooler duty (C-22) now counts only the water left after the trap: 2.8 instead of 3.5 m³/h | The trap already removes part of it; diagram, balance and engine agree |
| 29 | 2 | From stage 2 on, subagents run in parallel where their files do not overlap | The user asked for ultracode (many agents at once); each agent owns named folders and only the coordinator commits |
| 30 | 2 | Explanation part keys (`parts[].key`) are the contract between text and 3D pieces | Lets a panel highlight the piece it describes without mixing text and 3D code |
| 31 | 2 | Row 29 ended on 24 Dec 2026: back to one subagent at a time | The user turned ultracode off. The app shell agent was paused partway; resume it after the 3D plant is finished |
| 32 | 2 | Browser tests run on a fresh build (port 5181), not the dev server | One test failed because its page restarted mid-test; the dev server's reload script is the likely cause, not proven |
| 33 | 4 | Primary digester roof is one gas-tight membrane without a support blower | The explanation says the gas itself holds it up; a double skin with a blower would contradict it |
| 34 | 4 | Relief valve, level sensor and pressure meter moved from the middle of the roof to a steel box on the wall top, beside the platform | A soft roof cannot carry them and nobody could reach them; positions only, no connection changed |
| 35 | 4 | Insulation, heating pipes, bubbles and fibres are drawn larger than real | At true size they are thinner than a pixel from where the whole tank is visible |
| 36 | 4 | Slurry motion is shown on the two cut faces, and only a short stream behind the open agitator | Real slurry is not see-through; a clear liquid would teach something wrong |
| 37 | 4 | Gas outlet of the primary digester moved round the wall to stand above the feed pipe, 0.35 m below the rim; its line runs 3.5 m further south | The cut then passes through the outlet, so it reads as "top of the wall, above the slurry", and the line no longer crosses the opening |
| 38 | 4 | Part names stand in two columns beside the open machine and hide when their part is out of sight | Names over the machine covered the parts, and pointed through walls from behind |
| 39 | 4 | Agitator 3 works near the surface, the other two near the floor | Its text says it draws floating fibre down |
| 40 | 4 | An alarm can name more items than one (`also`) | All three primary agitators stop together |
| 41 | 4 | The critic's last must-fix (names of moving valve discs) was fixed and checked by the coordinator without a third round | One small fix, checked in the real app and by a unit test; saves the user's limit |
| 42 | 5a | Cotton pretreatment moved from in front of the bunker to its east side (-44.6, 30) | It blocked two of the three bays, so trailers could not back up to them |
| 43 | 5a | Inlets of the mixing tank raised to 5.1 m, tank to 5.5 m; conveyor and stone trap 0.5 m higher | The tank pauses at 4.9 m, above the old inlets (4.6 m and 3.6 m); the text says slurry cannot run back up a pipe |
| 44 | 5a | Feed pump longer (3.2 m), 1 m further south, with its inlet on the side; level meter of the mixing tank moved to the north side | A straight shaft from motor to rotor needs the end of the pump free; the meter would have stood in the opening of the cutaway |
| 45 | 5a | Tractor and wheel loader follow one timetable in real seconds; more feed shortens the pause between loads, not the pace | Calm at every time speed, and the two never meet; checked by a unit test |
| 46 | 5a | One load is 8 t and the empty tractor with trailer 7 t (F-26, F-27) | Needed for the weighbridge display; assumed |
| 47 | 5a | Rotor offset in the feed pump is drawn larger than real; every second pocket is darker | The travelling pockets can then be followed by eye |
| 48 | 5a | The cutaway button shows for every item that can be opened, not only major ones | Valves and flow meters now have an inside to show |
| 49 | Hindi | Looked up by the English sentence at display time, instead of keys in the code or a second set of content files | The code and content stay as they are, numbers stay tied to the plant data, and a test finds every gap |
| 50 | Hindi | Advice for a gas leak now says to walk away across the wind and wait upwind, in both languages | "Against the wind" could lead someone downwind straight into the leak |
