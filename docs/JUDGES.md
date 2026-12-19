# Guide for judges

**Live portal:** https://eco-twin-aldhafra.vercel.app · any phone or computer, Arabic and English, no sign-up.
**Repository:** https://github.com/Abdul-Hafeez-Galib/eco-twin

Everything the judges need is on this page: how to try it, what is real, how it works, how to run it, what is
new, and the evidence for each criterion.

## Try it in 2 minutes
1. **Farm (the core).** Tap **Enter your own water and crop**, pick **Tomato**, tap **Older well · about 7 dS/m**,
   read **In short** and press **Play**. The 3D soil shows 5 years of root-zone salt with today's watering
   (left) and our recommendation (right), with the expected harvest.
2. Tap **Newer deep well · about 14 dS/m**: the forecast turns red and the advice changes.
3. Turn on **Mix in a second water source** to see the smallest share of better water (for example
   desalinated) that keeps salt under the crop's limit.
4. **What can I grow with this water?** ranks 14 crops for that water. **Print** makes a one-page report.
5. **Nature → Green cover from space:** tap **Liwa farms**, then **2001** and **2026** (real NASA images).
6. **Report** (map, pins, heatmap) and **Clean-ups** (hotspots, planned clean-ups, add to calendar).
7. Tap **العربية** at the top: the whole portal, including map labels, switches to Arabic, right to left.

## What is real, simulated or sample
| Part | Status |
|---|---|
| The portal itself | **Live** and deployed; every push is tested and built by CI, then redeployed |
| Farm salt forecast | **Simulation.** A published FAO model, not measurements from a farm. It predicts and informs |
| Crop salt limits (14 crops) | **Published data**, exactly as printed in FAO Irrigation and Drainage Paper 61, Annex 1 |
| "Older well 7" and "Newer deep well 14" | **Example values** from one Liwa farm in a 2016 IWMI and ICBA report, labelled as examples |
| Yearly speed of salt change | **Our assumption**, stated in [MODEL.md](MODEL.md) |
| Green cover from space | **Real NASA satellite images** (MODIS vegetation index, 2001-2026), loaded live from NASA GIBS |
| Map and Al Dhafra boundary | **Real** OpenStreetMap data (OpenFreeMap tiles) |
| Reports and clean-ups | **Live database.** What is there now is one test report and one test clean-up made by the team to check the full flow, labelled as such in [TESTING.md](TESTING.md). We add no sample data |
| Tester feedback | **Real people**, two testers, recorded in [TESTING.md](TESTING.md) |
| Nature facts and phone numbers | **Real**, each with its official source in [CONTEXT.md](CONTEXT.md) |
| Sensors | **None.** Testers asked for sensor input; it is a next step, not built |

## How it works
```mermaid
flowchart LR
  U[Phone or computer<br/>Arabic or English] --> APP[Eco Twin web portal<br/>React, installable, offline]
  APP --> MODEL[Salt model<br/>src/lib/model.ts<br/>runs on the phone]
  CROPS[FAO crop limits<br/>src/lib/crops.ts] --> MODEL
  MODEL --> VIEW[3D soil view and advice<br/>three.js]
  APP --> MAP[Map: MapLibre + OpenFreeMap]
  NASA[NASA GIBS satellite tiles] --> MAP
  APP -- report, join, feedback --> DB[(Supabase database<br/>reports, missions, mission_joins,<br/>feedback, moderators)]
  APP -. offline .-> Q[Queue on the phone<br/>sends when back online]
  Q --> DB
  DB -- approved reports, clean-ups --> APP
  MOD[Moderator page #/admin] -- approve, plan clean-ups --> DB
```
- **The forecast runs entirely on the phone.** No data leaves the device for it, so it works offline.
- **Reports** go to the database as *pending*. A moderator approves them before they show on the public map.
  If there is no signal, reports wait in a queue on the phone and send later.
- **Security:** database rules (Row Level Security) let the public only add pending reports, join clean-ups
  and send feedback. Reports outside Al Dhafra's real boundary are refused by the app and by the database.
- **No personal data:** no accounts for the public, no names or phone numbers, photo location data removed on
  the phone.

## Technical notes
| Folder | What is in it |
|---|---|
| `src/lib/` | Pure logic with tests: salt model (`model.ts`), crops, unit conversion, hotspots, calendar files, read-aloud, offline queue (`data.ts`) |
| `src/features/` | Pages: farm, reports, clean-ups, nature (guide), feedback, admin, about |
| `src/i18n/strings.ts` | Every word of the interface, in English and Arabic |
| `supabase/migrations/` | Database tables and security rules, in order |
| `docs/` | Model, sources, testing, backend setup |

Stack: React 18, TypeScript (strict), Vite, Tailwind CSS, three.js, MapLibre GL, Supabase, Vitest, GitHub Actions.

**Run it yourself** (needs Node.js 22, the version CI uses):
```bash
npm install
```
```bash
npm run dev
```
Then open the address it prints. Without database keys it runs in on-device demo mode: the farm forecast and
maps work, and reports stay on that device. To connect a database, see [BACKEND.md](BACKEND.md).

**Run the checks** (type check, lint and 59 unit tests, the same as CI):
```bash
npm run check
```

## Novelty: what is new and where to see it
- **A farmer-facing five-year what-if.** Today's watering against a better plan, in 3D, in Arabic, on a phone,
  from just a water test. See it on the Farm page; code in `src/lib/model.ts` and `src/features/farm/`.
- **Blending advice.** The smallest share of better water that keeps a crop under its salt limit
  (`minBlendShare` in `src/lib/model.ts`).
- **"What can I grow with this water?"** ranks all 14 FAO crops for the farmer's own water (`rankCrops`).
- **Model checked in code:** `src/lib/model.test.ts` reproduces FAO 29's worked examples and a published date
  palm trial.
- **Farm advice and community clean-ups for one region in one free, offline-ready portal.**
- What already exists and how we differ, including where we overlap: [WHAT-EXISTS.md](WHAT-EXISTS.md).
  We do not claim to be first or only.

## Evidence by criterion

### Working MVP (30)
- Live portal, no sign-up, Arabic and English, works offline once opened.
- Every claim in our submission can be tried at the link above with the steps at the top of this page.
- CI runs type checks, lint, 59 tests and a production build on every push.

### Problem and fit (20)
- Liwa's farms water with salty groundwater; the Environment Agency - Abu Dhabi reported about 8,000 farms
  abandoned because of high salinity. All figures and sources: [CONTEXT.md](CONTEXT.md).
- Users: farm owners and workers in Liwa first, then residents and visitors who report and clean up.
- Track 1 (Environment): helps farms use water better and keep soil from turning salty, and turns
  environmental reports into clean-ups.

### Evidence from real users (20)
- Two people outside the team used the live portal on their own phones: a home gardener in Dubai (tomatoes)
  and a home gardener in Abu Dhabi (peppers) who often travels to remote areas like Al Dhafra.
- What they told us and what we plan because of it: [TESTING.md](TESTING.md). No Liwa farmer has tested it
  yet; that is our next step.

### Feasibility and impact (15)
- **Cost:** free hosting plans (Vercel, Supabase), free map and satellite data. No running cost today.
- **Who runs it:** the moderator page (`#/admin`) lets a partner, such as a farm association or the
  municipality, approve reports and plan clean-ups without technical skills.
- **Who benefits:** farmers see how much extra or better water keeps harvests up before salt builds up, and
  can print the advice for an agriculture advisor.

### Partnership (bonus)
None yet. Proof of any future partnership will go in [`docs/partners/`](partners/).

## Honest limits
- The salt model is simplified: it ignores rainfall, soil texture, drainage limits and irrigation method, and
  the yearly rate of change is an assumption. It is optimistic for two date palm varieties (46-48% measured
  against 64% predicted). Details: [MODEL.md](MODEL.md).
- It has not yet been compared with real soil readings from Liwa farms.
- Arabic text should be reviewed by a native speaker before wider release.
