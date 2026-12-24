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
