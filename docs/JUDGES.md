# Guide for judges

**Live app:** https://eco-twin-aldhafra.vercel.app · works on any phone, Arabic and English, no sign-up.

## Try it in 2 minutes
1. **Farm (main feature).** Set irrigation water salinity, pick a crop, press **Play**. The 3D soil shows
   5 years of root-zone salt with current watering (left) and our recommendation (right), with expected yield.
2. Turn on **Mix in a second water source** to see the smallest share of better water (for example
   desalinated) that keeps salt under the crop's limit.
3. **Print or save PDF** turns the result into a one-page report a farmer can take to an agriculture advisor.
4. **Report** a problem on the Al Dhafra map (pins or heatmap). Reports appear after a moderator approves them.
5. **Clean-ups** shows hotspots, planned clean-ups people can join (and add to their phone calendar), and a weekly summary to share as an image.
6. **Nature**: green cover from space (real NASA satellite images, 2001 to 2026, same season each year), who to call (tap-to-call), mangroves and turtles, protected areas in Al Dhafra, heat safety (MoHRE, ADPHC), each fact with its source.
   Choose **Oil or chemical spill** on the Report form to see the same numbers offered right away.
7. **Feedback** (top bar): the anonymous tester survey behind our proof numbers.

## How Eco Twin answers the Track 1 ideas
| Track idea | In Eco Twin |
|---|---|
| Help farms use water better or stop their soil turning salty | **Core.** Farm simulator: 5-year salt build-up, extra water needed, blending with better water, which of 14 FAO-listed crops suit this water, a one-line answer with plain-word help, extra water in litres, advice read aloud, printable advice |
| Spot pollution early (oil sheens, beach waste) and alert the right people | Reports with photo and map (oil, marine, dumping); tap-to-call 800 555 and Coast Guard 996 shown for urgent reports; after sending, a "Let the right people know" card with the right numbers, the exact place to read out, and a share button |
| Track and protect marine life or desert animals | Wildlife and **mangrove damage** reports; printable QR posters for a site that open the report form there; mangrove planting sites on the map (from EAD, Abu Dhabi Media Office and UNESCO); mangrove, turtle and desert guidance; how to report stranded turtles and nests |
| Help visitors and residents keep beaches and campsites clean | Hotspots, clean-up missions people join, weekly summary to share, coast, desert and camping tips |
| Make backup water available when supply is at risk | Partly: blending advice shows how far a better water source (for example desalinated) stretches; "Your well over time" tracks a farm's own water tests and warns if the well is getting saltier |
| Turn environmental data into action | Every screen ends in an action: change watering, mix water, report, join a clean-up, call the right number |

## Evidence by criterion

### Proof (30)
| Evidence | Where |
|---|---|
| Working, deployed product | Live link above; every push is checked (types, lint, tests, build) by CI and redeployed |
| Transparent, published science | Every formula, assumption and source, readable by anyone at https://eco-twin-aldhafra.vercel.app/model.html (also [MODEL.md](MODEL.md)) |
| Model checked against published data, automated as tests | [MODEL.md → Validation log](MODEL.md#validation-log): reproduces FAO 29's worked examples; predicts 64% relative yield for Lulu date palm on 15 vs 5 dS/m water at ICBA, where 68% was measured (two other date palm varieties measured 46-48%, so the model is optimistic for them) |
| Real people used it | Tester feedback (count, average rating and "will change what they do" share in the app's About panel; CSV export from the moderator page) |
| Real reports and clean-ups | Reports on the map and completed clean-ups on the Clean-ups page are entered by users; the team's own test report and test clean-up are also there, as noted in [TESTING.md](TESTING.md) |
| Automated tests of the logic | `src/lib/*.test.ts`, run on every push |

### Novelty (25)
- A farmer-facing **5-year what-if**: current vs recommended watering, in 3D, in Arabic, in under a minute.
- **Water blending advice**: the smallest share of better water that keeps a crop under its salt limit.
- Farm advice and community clean-ups for the same region in one free app.
- What already exists, and how we differ: [WHAT-EXISTS.md](WHAT-EXISTS.md).

### Impact on Al Dhafra (25)
- **The problem, with sources:** [CONTEXT.md](CONTEXT.md) (for example, EAD reports more than 80% of irrigated
  land in the emirate is affected by salinity, and about 8,000 farms were abandoned because of it).
- **Who benefits:** farm owners and workers deciding how to irrigate with salty groundwater; residents and
  visitors who report and clean up litter and damage.
- **What changes:** a farmer sees how much extra water, or how much better water, keeps yield up before
  salt builds up, and can take a printed report to an advisor.
- **How we measure it:** share of testers who say they will change what they do; number of reports approved;
  clean-ups completed and reports cleared. All are counted in the app, not estimated.
- We say the app **predicts and informs**. It does not measure soil, and it does not solve salinity alone.

### Sustainability (20)
- **Running cost: zero.** Static hosting (Vercel free plan), Supabase free plan, OpenFreeMap tiles (no key).
- **Runs without us:** a moderator page (`#/admin`) lets a partner (a farm association, municipality or school)
  review reports and plan clean-ups without technical skills. Setup: [BACKEND.md](BACKEND.md).
- **Safe by design:** no accounts or personal data for the public; photo metadata removed on the phone;
  database rules block everything except submitting pending reports, joining clean-ups and sending feedback.
- **Focused on Al Dhafra:** reports are accepted only inside the region's real boundary (OpenStreetMap), checked
  both in the app and by the database.
- **Easy to maintain:** typed, tested, documented code; crop values live in one file (`src/lib/crops.ts`).
- **Works where signal is weak:** installable, offline, reports queue and send later.

### Partnership (bonus)
Letters, emails or photos from local partners go in [`docs/partners/`](partners/).

## Honest limits
- The salt model is simplified: it ignores rainfall, soil texture, drainage limits and irrigation method,
  and the yearly rate of change is an assumption (see MODEL.md).
- Arabic text should be reviewed by a native speaker before wider release.
