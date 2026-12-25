# Assumptions

Educational model. Not for design or safety use.

**Status:** *sourced* = a page or search result listed below states this value, or a range the value sits in (the note says which). *calculated* = worked out here from other rows. *assumed* = our judgement; nobody has verified it. The constants live in `src/data/design.ts` with the same IDs; a unit test checks that every constant has a row here and that the values match.

**How each source was read:** *opened* = we read the document text. *search result* = we only saw the figure in a web search summary and did not open the page, so treat it as weaker.

## Sources
| Ref | Title | URL | Read |
|---|---|---|---|
| S1 | IS 16087:2013 Biogas (Biomethane) – Specification, Bureau of Indian Standards | https://law.resource.org/pub/in/bis/S11/is.16087.2013.pdf | opened |
| S2 | IndianOil white paper for the CBG expression of interest (repeats the IS 16087:2016 table) | https://www.iocl.com/Download/White_Paper_EOI.pdf | opened |
| S3 | PNGRB, Guidelines for Biogas (Biomethane) injection in natural gas pipelines and city networks, Feb 2026 | https://www.pngrb.gov.in/pdf/CBG/20260211_CBG_NGPL.pdf | opened |
| S4 | PNGRB, CBG: Fostering Domestic Energy Security with Clean and Circular Solutions, Aug 2025 | https://www.pngrb.gov.in/pdf/CBG/20250826_CBG.pdf | opened |
| S5 | FNR, Guide sur le biogaz – de la production à l'utilisation (French edition of the Guide to Biogas) | https://fnr.de/fileadmin/Projekte/2021/Mediathek/finalweb-leitfadenbiogas-fr-20130503.pdf | opened |
| S6 | V. K. Vijay, IIT Delhi, Technologies for Biogas Upgrading (slides) | https://web.iitd.ac.in/~vkvijay/files/CBG%20roadmap_VKV.pdf | opened; the comparison table came out jumbled |
| S7 | Int. J. Mol. Sci. 2015, 16, 20685: biogas from sugarcane waste | https://www.mdpi.com/1422-0067/16/9/20685 | opened |
| S8 | CSE, Compressed Biogas: A National Blueprint, July 2026 | https://cdn.cseindia.org/attachments/0.86053500_1785406558_national-bluepint.pdf | opened |
| S9 | Enhancement of methane production from cotton stalk using different pretreatment techniques, Sci. Rep. 2018 | https://pmc.ncbi.nlm.nih.gov/articles/PMC5823884/ | opened |
| S10 | Napier grass (Pakchong 1) study, ACSEE 2015 | https://papers.iafor.org/wp-content/uploads/papers/acsee2015/ACSEE2015_13584.pdf | search result; the summary did not name the page with certainty |
| S11 | Cow dung dilution study, J. Mater. Cycles Waste Manag. 2021 | https://link.springer.com/article/10.1007/s10163-021-01298-1 | search result |
| S12 | Pennisetum hybrid methane yield study | https://core.ac.uk/download/199373918.pdf | search result |
| S13 | Sida hermaphrodita and cattle manure co-digestion, Energies 2025, 18, 575 | https://www.mdpi.com/1996-1073/18/3/575/htm | search result |
| S14 | NC State Extension, Screw Press Separation of Manure | https://content.ces.ncsu.edu/screw-press-separation-of-manure | opened |
| S15 | Zorg, over- and under-pressure relief valve 300 mm | https://zorg-biogas.com/equipment/valve-en/over-and-under-pressure-valve-300-mm-en | search result |
| S16 | Fornovo Gas biogas and biomethane compression brochure 2018 | https://www.consorziobiogas.it/wp-content/uploads/2018/03/FG_biogas_2018_ft_ing_201803.pdf | search result |
| S17 | MSA Altair 5X factory alarm set points | https://docs.msasafety.com/altair5x5xir/Content/ALTAIR%205X5XiR%20OPM%2010114801/Factory_set_Alarm_Thresh.htm | search result |
| S18 | CSIR-IIP CBG technology sheet | https://www.iip.res.in/wp-content/uploads/2024/05/CSIR-IIP-CBG.pdf | search result; the page timed out |

## Key check: raw gas needed for 5 t/day
| Step | Working | Result |
|---|---|---|
| Product density | 0.95×0.7175 + 0.035×1.977 + 0.013×1.2504 + 0.002×1.429 | 0.770 kg/Nm³ |
| Product volume | 5,000 kg/day ÷ 0.770 | 6,494 Nm³/day |
| Methane in product | 6,494 × 0.95 | 6,169 Nm³/day |
| Methane needed before upgrading | 6,169 ÷ 0.97 recovery | 6,360 Nm³/day |
| **Raw gas to upgrading** | 6,360 ÷ 0.55 | **11,564 Nm³/day (482 Nm³/h)** |

This is inside the 11,000–12,000 Nm³/day the spec asks for. Nm³ means cubic metres at 0 °C and 1.01325 bar, dry.

## Feed
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| F-01 | Napier grass feed | 95 | t/day | – | assumed | Chosen so methane from feed meets the product and boiler need |
| F-02 | Napier grass total solids (TS) | 0.17 | fraction | S10 | sourced | S10 reports 16.93% at about 45 days old; older grass is drier |
| F-03 | Napier grass volatile solids (VS) | 0.88 | fraction of TS | S10 | sourced | 14.83 ÷ 16.93 = 0.876 |
| F-04 | Napier grass methane yield | 0.28 | Nm3/kg VS | S5, S12 | assumed | Below S5 grass silage and S12 Pennisetum hybrid (316–361 mL/g VS); older grass yields far less |
| F-05 | Cattle dung feed | 35 | t/day | – | assumed | Brings steady bacteria and buffering |
| F-06 | Cattle dung TS | 0.19 | fraction | S11 | sourced | S11 range 17–21% for fresh dung |
| F-07 | Cattle dung VS | 0.8 | fraction of TS | S5 | sourced | Table 4.9, cattle manure: 80% |
| F-08 | Cattle dung methane yield | 0.2 | Nm3/kg VS | S5 | assumed | Set a little below S5 cattle values (about 0.21–0.25) |
| F-09 | Press mud feed | 45 | t/day | – | assumed | Seasonal in practice; assumed stored for steady use |
| F-10 | Press mud TS | 0.29 | fraction | S7 | sourced | 28.9 ± 3.77%, nine samples of filter cake |
| F-11 | Press mud VS | 0.74 | fraction of TS | S7 | sourced | 74.2 ± 10.8% |
| F-12 | Press mud methane yield | 0.26 | Nm3/kg VS | S7 | sourced | Three samples: 281, 245, 254 NmL/g VS; mean 260 |
| F-13 | Cotton stalk feed, normal day | 0 | t/day | spec | assumed | Optional feed, off in the base case |
| F-14 | Cotton stalk TS | 0.91 | fraction | S9 | sourced | 91.08% |
| F-15 | Cotton stalk VS | 0.97 | fraction of TS | S9 | sourced | 88.12 ÷ 91.08 = 0.967 |
| F-16 | Cotton stalk methane yield, untreated | 0.054 | Nm3/kg VS | S9 | sourced | 54.3 mL/g VS |
| F-17 | Cotton stalk methane yield, pretreated | 0.19 | Nm3/kg VS | S9 | sourced | 192.4 mL/g VS after 3% alkaline hydrogen peroxide |
| F-18 | Full-scale yield compared with laboratory yield | 0.9 | fraction | – | assumed | Real tanks do not mix or hold feed as perfectly as a test bottle |
| F-19 | Stones and metal removed | 0.5 | t/day | – | assumed | Treated as dry, inert material |
| F-20 | Fresh water | 30 | t/day | – | assumed | Keeps the slurry pumpable and limits salt build-up |
| F-21 | Recycled liquid | 150 | t/day | – | assumed | Replaces most of the fresh water |
| F-22 | Mixing tank diameter | 7 | m | – | assumed | Gives about 12 hours of slurry |
| F-23 | Mixing tank liquid depth | 4.5 | m | – | assumed | |
| F-24 | Slurry density | 1.02 | t/m3 | – | assumed | Slightly heavier than water |
| F-25 | Feed pump flow while running | 30 | m3/h | – | assumed | Runs about half the time |
| F-26 | Feed in one trailer load | 8 | t | – | assumed | About 22 loads on a normal day |
| F-27 | Tractor and trailer, empty | 7 | t | – | assumed | Shown on the weighbridge display together with F-26 |

Cross-check with S8, which gives the feed needed per tonne of CBG when only one feed is used: press mud 25 t, animal dung 50 t. The yields above work out to 25.3 t and 46.5 t, so they agree well.

## Digestion
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| D-01 | Digester temperature | 37 | °C | spec, S5 | sourced | S5 gives 37–42 °C as the best mesophilic range |
| D-02 | Primary digester inside diameter | 32 | m | – | assumed | Set from retention time and loading |
| D-03 | Secondary digester inside diameter | 28 | m | – | assumed | |
| D-04 | Liquid depth, both digesters | 9.5 | m | – | assumed | |
| D-05 | Digester wall height | 11 | m | – | assumed | Leaves 1.5 m for foam and gas |
| D-06 | Healthy pH | 7.3 | pH | S5 | sourced | S5: best range about 7 to 7.5 |
| D-07 | Healthy acid to alkalinity ratio (VFA/alkalinity) | 0.27 | ratio | S13 | sourced | S13 stable stage 0.272 |
| D-08 | Acid to alkalinity alarm | 0.4 | ratio | S13, S5 | assumed | S13 saw trouble by 0.35; S5 says stay below 0.8. Methods differ between plants |
| D-09 | Upper safe organic loading rate | 4 | kg VS/m3/day | S13 | sourced | S13 tested 2, 3 and 4 and saw methane fall at the top rate |
| D-10 | Average outdoor and feed temperature | 27 | °C | – | assumed | Typical warm Indian site, annual average |
| D-11 | Recycled liquid temperature | 33 | °C | – | assumed | Cools a little in the tank |
| D-12 | Insulated tank heat loss coefficient | 0.5 | W/m2/K | – | assumed | |
| D-13 | Boiler efficiency | 0.88 | fraction | – | assumed | |
| D-14 | Boiler rating | 250 | kW | – | assumed | Margin over the calculated 173 kW of fuel |
| D-15 | Hot water supply | 70 | °C | – | assumed | |
| D-16 | Hot water return | 55 | °C | – | assumed | |
| D-17 | Gas holder diameter | 18 | m | – | assumed | Three-quarter ball shape, about 4.5 hours of gas |
| D-18 | Gas holder pressure | 15 | mbar(g) | S5 | sourced | S5: low-pressure holders run at 0.5–30 mbar |
| D-19 | Relief valve opens on pressure | 25 | mbar(g) | S15 | assumed | S15 valve can be set from 2 to 60 mbar |
| D-20 | Relief valve opens on vacuum | -3 | mbar(g) | S15 | assumed | S15 valve can be set from -2 to -60 mbar |
| D-21 | Motor power per digester agitator | 15 | kW | – | assumed | |
| D-22 | Share of gas made in the primary digester | 0.75 | fraction | – | assumed | The live model gives about 0.75 by itself |

## Gas make-up and cleaning
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| G-01 | Raw gas methane | 0.55 | mole fraction | spec, S5 | sourced | S5: 50–75%; S6: 50–65% |
| G-02 | Raw gas carbon dioxide | 0.438 | mole fraction | S5 | sourced | S5: 25–45% |
| G-03 | Raw gas nitrogen | 0.009 | mole fraction | S5 | sourced | S5: below 2%; here it comes from dosing air |
| G-04 | Raw gas oxygen | 0.002 | mole fraction | S5 | sourced | S5: below 2% |
| G-05 | Raw gas hydrogen sulphide (H2S) | 0.001 | mole fraction | S5, S6 | assumed | 1,000 ppm, inside S5 (20–20,000) and S6 (10–3,000) |
| G-06 | Dosing air | 140 | Nm3/day | – | assumed | About 1.1% of the gas; helps bacteria remove some H2S |
| G-07 | H2S after scrubber | 50 | ppm | S5 | sourced | S5: external biological units reach below 50 ppm |
| G-08 | H2S after carbon filter | 4 | ppm | S5 | sourced | S5: activated carbon reaches below 4 ppm |
| G-09 | Gas temperature after cooler | 7 | °C | – | assumed | Cold enough to drop out most water |
| G-10 | Blower outlet pressure | 200 | mbar(g) | – | assumed | Enough for scrubber, cooler and carbon |
| G-11 | H2S alarm after carbon | 10 | ppm | – | assumed | Warns that the carbon is nearly full |
| G-12 | Chilled water supply | 5 | °C | – | assumed | |
| G-13 | Chilled water return | 10 | °C | – | assumed | |

## Upgrading
VPSA means vacuum pressure swing adsorption: a solid bed grips carbon dioxide under pressure and lets go under vacuum.

| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| U-01 | Methane recovery | 0.97 | fraction | spec, S5 | sourced | S5: 1–5% methane lost. S18 states at least 93% |
| U-02 | Adsorption pressure | 5 | bar(g) | S6, S5 | assumed | S6 slides: 4–8 bar; S5: about 6–10 bar for plain PSA |
| U-03 | Vacuum during regeneration | 0.2 | bar(a) | – | assumed | No page we read states a plant value. The app shows it as on a gauge: 0.2 − 1.013 = −0.8 bar(g) |
| U-04 | Full cycle time per vessel | 12 | min | – | assumed | Four 3-minute steps; no source found |
| U-05 | Number of vessels | 4 | vessels | S5 | sourced | S5: usually four to six in parallel |
| U-06 | VPSA electricity | 0.26 | kWh/Nm3 raw gas | S6 | sourced | From the PSA row of the jumbled S6 table |
| U-07 | Vessel diameter | 1 | m | – | assumed | |
| U-08 | Adsorbent bed depth | 2 | m | – | assumed | |
| U-09 | Adsorbent bulk density | 650 | kg/m3 | – | assumed | |
| U-10 | Instrument air to VPSA valves | 10 | Nm3/h | – | assumed | |
| U-11 | Part of the off-gas that leaves by its own pressure during let-down | 0.3 | fraction | – | assumed | The vacuum pump pulls out the rest. By M-34 the beads would free about half at the pressure of the outside air if they had longer than 3 minutes |

## Product and dispatch
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| P-01 | CBG output | 5000 | kg/day | spec | sourced | |
| P-02 | Product methane | 0.95 | mole fraction | spec | sourced | Standard needs at least 90% (see below) |
| P-03 | Product carbon dioxide | 0.035 | mole fraction | S1, S2 | assumed | Kept below the 4% limit |
| P-04 | Product nitrogen | 0.013 | mole fraction | – | assumed | |
| P-05 | Product oxygen | 0.002 | mole fraction | S1, S2 | assumed | Kept below the 0.5% limit |
| P-06 | Storage and filling pressure | 250 | bar(g) | S2, S3 | sourced | S2: compress to 250 bar; S3: 200–250 bar in mobile cascades |
| P-07 | Compressor stages | 4 | stages | – | assumed | Pressure ratio about 2.5 per stage |
| P-08 | High-pressure compression electricity | 0.2 | kWh/Nm3 | S16 | sourced | S16: 30 kW for 155 Nm³/h from 15 to 250 bar = 0.19. S5 gives up to 0.31 for 200–300 bar |
| P-09 | Cascade water volume | 3000 | litres | – | assumed | 40 cylinders of 75 litres |
| P-10 | CBG density at 250 bar and 30 °C | 0.195 | kg/litre | – | assumed | Real-gas estimate with compressibility about 0.85 |
| P-11 | Product moisture | 5 | mg/m3 | S2 | sourced | The 2016 limit is used as the target |
| P-12 | Gas dryer: time before the towers change over | 8 | h | – | assumed | Not in the engine: only the 3D view uses it, to show the towers taking turns |

### IS 16087: what each edition says
| Requirement | 2013 edition (S1, read directly) | 2016 edition (S2, as repeated by IndianOil) |
|---|---|---|
| Methane, minimum | 90% | 90% |
| Carbon dioxide, maximum | 4% (when filled in cylinders) | 4% |
| CO₂ + N₂ + O₂, maximum | 10% | 10% |
| Oxygen, maximum | 0.5% | 0.5% |
| Hydrogen sulphide, maximum | 30.3 mg/m³ | 20 mg/m³, as total sulphur including H₂S |
| Moisture, maximum | 16 mg/m³ | 5 mg/m³ |

S3 (February 2026) already refers to **IS 16087:2025**. We have not read the 2025 edition, so its limits are not used here. S4 describes SATAT, the Government of India scheme that supports CBG sales, and a blending duty that starts at 1% in 2025-26 and rises to 5% by 2028-29.

## Digestate
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| S-01 | Dry solids caught by the separator | 0.55 | fraction of TS | S14 | assumed | S14 measured 0.40 on dairy manure; grass fibre is taken to separate better |
| S-02 | Dryness of separated solids | 0.28 | fraction | S14 | sourced | S14: around 30% |
| S-03 | Liquid tank diameter | 16 | m | – | assumed | About 8 days of surplus liquid |
| S-04 | Liquid tank depth | 5.5 | m | – | assumed | |

## Safety
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| X-01 | Gas detector first alarm | 20 | % LEL | S3 | sourced | S3: alarm above 20% LEL |
| X-02 | Gas detector shutdown | 40 | % LEL | S3 | sourced | S3: isolate gas automatically above 40% LEL |
| X-03 | Lower explosive limit (LEL) of methane | 4.4 | vol % | S5 | sourced | S5 table 5.8: 4.4–16.5% |
| X-04 | Personal H2S alarm | 10 | ppm | S17 | sourced | Factory setting of one common detector |
| X-05 | Flare capacity | 650 | Nm3/h | – | assumed | About 125% of all gas made |
| X-06 | Clear distance around the flare | 20 | m | – | assumed | We found no Indian figure; real distances come from the regulator |
| X-07 | Gas holder level that starts the flare | 0.9 | fraction of gas holder | – | assumed | |
| X-08 | Fire water stored | 200 | m3 | – | assumed | |

## Physical constants
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| E-01 | Density of methane | 0.7175 | kg/Nm3 | S5 | sourced | S5 rounds to 0.72; molar mass ÷ 22.4 |
| E-02 | Density of carbon dioxide | 1.977 | kg/Nm3 | S5 | sourced | S5: 1.98 |
| E-03 | Density of nitrogen | 1.2504 | kg/Nm3 | – | calculated | Molar mass ÷ molar volume |
| E-04 | Density of oxygen | 1.429 | kg/Nm3 | – | calculated | Molar mass ÷ molar volume |
| E-05 | Density of hydrogen sulphide | 1.5392 | kg/Nm3 | S5 | sourced | S5: 1.54 |
| E-06 | Density of water vapour | 0.8038 | kg/Nm3 | – | calculated | Molar mass ÷ molar volume |
| E-07 | Energy in methane (lower heating value) | 35.8 | MJ/Nm3 | S5 | sourced | S5: 10 kWh/m³ = 36 MJ/m³ |
| E-08 | Heat capacity of water and slurry | 4.18 | kJ/kg/K | – | assumed | Slurry treated as water |

## Simulation behaviour
These make the live model in `src/sim/` behave sensibly. Almost all are assumed: they were chosen so that a normal day settles at the balance below and upsets develop at a believable pace. They are not measurements from a plant.

| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| M-01 | Speed at which feed breaks down | 0.0945 | 1/day | – | assumed | First-order rate at 37 °C. Set so the two tanks together reach the 90% of laboratory yield in F-18 |
| M-02 | Share of broken-down feed that turns straight into carbon dioxide | 0.2 | fraction | – | assumed | The rest becomes acids first |
| M-03 | New methane bacteria grown from acids eaten | 0.05 | kg/kg acids | – | assumed |  |
| M-04 | Fastest growth of methane bacteria | 0.1257 | 1/day | – | assumed | Set with rows M-05 to M-07 so a normal day settles at the ratio in D-07 and a tank fed twice as much turns sour in about two weeks |
| M-05 | Acid level at which methane bacteria work at half speed | 3 | g/L | – | assumed |  |
| M-06 | Acid level at which acids themselves slow methane bacteria to half | 6.5 | g/L | – | assumed |  |
| M-07 | Natural death of methane bacteria | 0.01 | 1/day | – | assumed |  |
| M-08 | pH at which methane bacteria work at half speed | 6.6 | pH | – | assumed |  |
| M-09 | Buffering released by cattle dung | 250 | mol/t | – | assumed | Dung brings the most buffer against acid |
| M-10 | Buffering released by press mud | 180 | mol/t | – | assumed |  |
| M-11 | Buffering released by napier grass | 80 | mol/t | – | assumed | Together with the two rows above, sets the healthy pH in D-06 |
| M-12 | Buffering released by cotton stalk | 40 | mol/t | – | assumed |  |
| M-13 | Methane bacteria carried in by dung | 1 | kg/t | – | assumed |  |
| M-14 | Loss of methane bacteria speed per degree below 37 °C | 0.1 | 1/K | – | assumed | About 10% per degree. Above 40 °C the loss is faster |
| M-15 | Loss of feed breakdown speed per degree below 37 °C | 0.05 | 1/K | – | assumed |  |
| M-16 | Thickest slurry the pump can move | 0.14 | fraction | – | assumed | More liquid is recycled when the feed would be thicker than this |
| M-17 | Most recycled liquid per tonne of feed | 2 | t/t feed | – | assumed |  |
| M-18 | Overflow between tanks per metre of extra level | 300 | m3/h per m | – | assumed |  |
| M-19 | Digestion speed left when nothing is stirred | 0.55 | fraction | – | assumed | Bacteria and food meet less, and part of the tank goes dead |
| M-20 | Time for a floating crust to form without stirring | 7 | days | – | assumed |  |
| M-21 | Foam layer on a normal day | 0.15 | m | – | assumed |  |
| M-22 | Primary digester high level alarm | 9.9 | m | – | assumed | Normal level is 9.5 m |
| M-23 | Primary digester level that stops the feed pump | 10.3 | m | – | assumed | Wall height is 11 m |
| M-24 | Holder level at which upgrading restarts | 0.25 | fraction of gas holder | – | assumed |  |
| M-25 | Holder level at which upgrading stops | 0.12 | fraction of gas holder | – | assumed | Avoids sucking the holder flat |
| M-26 | Holder level at which the blower stops | 0.04 | fraction of gas holder | – | assumed | The boiler keeps its gas until this point |
| M-27 | Largest gas flow the upgrading unit can take | 1.15 | fraction of normal | – | assumed |  |
| M-28 | Gas used by the flare pilot flame | 1.54 | Nm3/h | – | calculated | Equal to the small surplus in C-12 |
| M-29 | Gas temperature at the condensate trap | 33 | °C | – | assumed | The gas cools a little in the pipe |
| M-30 | Largest cooling duty of the chiller | 1.35 | times normal duty | – | assumed |  |
| M-31 | Hydrogen sulphide the carbon can hold | 160 | kg H2S | – | assumed | About 6 months on a normal day |
| M-32 | How full the carbon is at the start | 0.35 | fraction | – | assumed |  |
| M-33 | Share of VPSA capacity used on a normal day | 0.8 | fraction | – | assumed |  |
| M-34 | How strongly the beads grip carbon dioxide (Langmuir constant) | 0.3 | 1/bar | – | assumed | Set so that a pressure of about 3 bar(g) is too low for good product |
| M-35 | Hydrogen sulphide that slips through the VPSA into the product | 0.3 | fraction | – | assumed | The rest leaves in the off-gas |
| M-36 | Hydrogen sulphide limit for the product | 20 | mg/m3 | S2 | sourced | From the 2016 table quoted above |
| M-37 | Lowest methane allowed in the product | 0.9 | mole fraction | S1, S2 | sourced | From the table above |
| M-38 | Highest carbon dioxide allowed in the product | 0.04 | mole fraction | S1, S2 | sourced | From the table above |
| M-39 | Compressor gas temperature alarm | 155 | °C | – | assumed |  |
| M-40 | Compressor gas temperature trip | 170 | °C | – | assumed |  |
| M-41 | CBG taken by one delivery truck | 550 | kg | – | assumed |  |
| M-42 | Filling rate | 500 | kg/h | – | assumed |  |
| M-43 | Time to change trucks | 0.5 | h | – | assumed |  |
| M-44 | Liquid manure loading rate | 30 | t/h | – | assumed | Tankers load when the liquid tank passes 70% and stop at 60% |
| M-45 | Digestate solids store | 300 | t | – | assumed | About 6 days |
| M-46 | Solids loading rate | 25 | t/h | – | assumed | Lorries load when the store passes 70% and stop at 50% |
| M-47 | Feed added in the acidification fault | 1.9 | times | – | assumed | A faulty loader scale adds nearly double |
| M-48 | Full size of the gas leak fault | 25 | Nm3/h | – | assumed | Grows to this size in about an hour |
| M-49 | Detector reading for each unit of leak | 4.4 | % LEL per Nm3/h methane | – | assumed | Depends on wind and distance in reality |
| M-50 | Antifoam added in one treatment | 50 | kg | – | assumed |  |
| M-51 | Sodium bicarbonate added in one treatment | 12000 | kg | – | assumed | Given every day until the pH is back above 7.15, for at most 8 days |

## Guided tour
| ID | Parameter | Value | Unit | Source | Status | Note |
|---|---|---|---|---|---|---|
| T-01 | Time a loaded trailer stands on the weighbridge | 5 | min | – | assumed | Only shown in the tour; not used in the simulation |
| T-02 | Time feed waits in the bunker | 1 | day | – | assumed | Only shown in the tour. The engine keeps no feed stock |

The amounts in the tour are the results below divided by the 175 t/day of fresh feed (C-01), worked out in `src/data/tonne.ts`. Other stays come from the results below or from volume ÷ flow. The stay in the scrubber (about 3 minutes) takes the tower from `equipment.ts` as empty, with gas at 37 °C and blower pressure.

## Calculated results (`src/data/balance.ts`)
| ID | Result | Value | Unit | How |
|---|---|---|---|---|
| C-01 | Total fresh feed | 175 | t/day | F-01 + F-05 + F-09 |
| C-02 | Slurry to the digester | 354.5 | t/day | feed − rejects + water + recycle |
| C-03 | Slurry total solids | 11.7 | % | includes fine solids that come back in recycle |
| C-04 | Volatile solids fed | 29.2 | t/day | sum of feed × TS × VS |
| C-05 | Primary and secondary liquid volume | 7,640 and 5,850 | m³ | π/4 × D² × depth |
| C-06 | Retention time, primary and total | 22.0 and 38.8 | days | volume ÷ 347.5 m³/day |
| C-07 | Organic loading, primary and overall | 3.8 and 2.2 | kg VS/m³/day | fresh VS ÷ volume |
| C-08 | Methane made | 6,799 | Nm³/day | sum of VS × yield × 0.9 |
| C-09 | Raw biogas made | 12,361 | Nm³/day | C-08 ÷ 0.55 = 515 Nm³/h |
| C-10 | Biogas to the boiler | 761 | Nm³/day | 153 kW of heat ÷ 0.88 |
| C-11 | Biogas to upgrading | 11,564 | Nm³/day | key check above |
| C-12 | Biogas left for the flare | 37 | Nm³/day | closing difference, 0.3% |
| C-13 | Product | 6,494 | Nm³/day | 271 Nm³/h, 5,000 kg/day |
| C-14 | Off-gas | 5,070 | Nm³/day | 3.8% methane |
| C-15 | Digestate | 338 | t/day | 7.6% TS |
| C-16 | Separated solids and liquid | 51 and 288 | t/day | liquid has 4.0% TS |
| C-17 | Surplus liquid | 138 | t/day | liquid − recycle |
| C-18 | Gas holder volume and hours of storage | 2,576 and 4.5 | m³ and h | three-quarter sphere |
| C-19 | CBG in the full cascade | 585 | kg | 2.8 hours of output |
| C-20 | VPSA and compressor power | 125 and 54 | kW | specific power × flow |
| C-21 | Hot water, primary and secondary | 8.1 and 0.6 | m³/h | heat ÷ (4.18 × 15 °C); the secondary only makes up its own heat loss |
| C-22 | Chilled water | 2.8 | m³/h | water condensed in the cooler × 2,450 kJ/kg + dry gas × 1.35 kJ/Nm³/K × 26 °C (both textbook values, assumed). The gas reaches the cooler at 33 °C (M-29), after some water has already dropped out in the trap |

**Balance check:** total mass in 205.18 t/day, out 205.13 t/day (0.02% apart). Methane made 6,799, used 6,778 Nm³/day (0.3% apart; the difference is the small flare flow). Both are inside the 0.5% limit.

## Simplifications and disagreements to know about
- Equipment sizes in `equipment.ts` that are not listed here are **assumed** typical sizes for this capacity.
- All biogas mass is taken from the dry solids. In reality some water also reacts.
- The oxygen in dosing air that reacts with H₂S is counted as leaving in the digestate.
- S18 (search result only) gives 875 Nm³/h of raw gas for a 5 t/day unit; this model needs 482 Nm³/h. At 55% methane, 875 Nm³/h would make about 9 t/day, so the two do not match. We follow the methane balance.
- **Shading on the trend charts** is assumed: 10% either side of a normal day for methane and CBG, and pH 7 to 7.5 (S5's best range, see D-06). It helps reading and is not a plant limit.
