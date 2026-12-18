# Eco Twin · Al Dhafra

A free web portal in Arabic and English that helps Al Dhafra's farmers and community protect the land.
It works on any phone, can be added to the home screen, and keeps working with weak or no signal.

**Live portal:** https://eco-twin-aldhafra.vercel.app (no sign-up)

Built for Tatweer Hackathon Edition 2, Track 1 (Environment), by team EcoWarriors.

## The problem
Farms in Liwa depend on groundwater that is often salty. Each watering leaves salt in the soil, and harvests
fall before the damage is visible. The Environment Agency - Abu Dhabi has reported about 8,000 farms abandoned
because of high salinity ([source](docs/CONTEXT.md)). A water test shows today's salt level, but not what that
water will do to the soil over the coming years.

## Who it is for
- **Farm owners and workers in Liwa** deciding how to water with salty groundwater.
- **Residents and visitors** who want to report pollution, join clean-ups and learn about Al Dhafra's nature.

## The solution
Eco Twin's core is a **farm salt forecast**. A farmer enters how salty their water is, the crop and how much
extra water they give. The portal predicts salt around the roots and the expected harvest over five years, in
a 3D soil view that compares today's watering with a better plan (more water to wash salt down, or mixing in
fresher water). It follows FAO's guides on water quality for farming, and every formula and source is public.
It **predicts and informs**; it does not replace a soil test.

## How to try it (2 minutes)
1. Open https://eco-twin-aldhafra.vercel.app on a phone or computer.
2. **Farm:** tap **Enter your own water and crop**, pick **Tomato**, then tap **Older well · about 7 dS/m**.
   Read **In short** at the top and press **Play** to watch five years of salt build-up.
3. Tap **Newer deep well · about 14 dS/m** and see how the forecast and advice change.
4. **Nature:** tap **Liwa farms**, then **2001** and **2026** to compare green cover from NASA satellite images.
5. **Report** and **Clean-ups:** see the map, heatmap and planned clean-ups.
6. Tap **العربية** at the top to switch the whole portal to Arabic.

## Tested by real people
Two people outside the team used the live portal on their own phones: a home gardener in Dubai who grows
tomatoes and a home gardener in Abu Dhabi who grows peppers and often travels to remote areas like Al Dhafra.
They liked the reports, clean-ups and Nature page, and asked for more farm features, more simulations and
links to sensors. Details: [docs/TESTING.md](docs/TESTING.md). No Liwa farmer has tested it yet; that is our next step.

## Who runs it and what it costs
- **Cost:** free hosting plans (Vercel, Supabase) and free map and satellite data, so no running cost today.
- **Who runs it:** a moderator page lets a partner, such as a farm association or the municipality, approve
  reports and plan clean-ups without technical skills.

## Changes since Milestone 3
- Recorded both testers' feedback in [docs/TESTING.md](docs/TESTING.md).
- Corrected the evidence notes: the model is optimistic for two date palm varieties (46-48% measured against
  64% predicted), and the team's own test report and test clean-up are marked as tests.
- Rewrote this README: problem, users, solution, how to try it, testing and running costs.

## Features
| Feature | What it does |
|---|---|
| **Farm salinity simulator** | Enter irrigation water salinity (EC) and crop. A 3D soil view shows predicted root-zone salt over 5 years, current vs recommended watering, with yield effect and extra water needed. Mix in a second water source (e.g. desalinated) and see the smallest share that keeps salt under the crop's limit. A "test it yourself" guide for a handheld EC meter converts µS/cm, mS/cm or TDS readings to EC, or start from example Liwa well values (cited). A one-line answer at the top in plain words, and "?" help on the hard words (EC, extra water, soil test). 14 crops with salt-tolerance values exactly as published by FAO (Paper 61, Annex 1). "What can I grow with this water?" ranks every crop. Extra water shown in litres from your own daily amount. "Your well over time" saves each water test on the phone and shows if the well is getting saltier, with a 5-year projection you can run through the simulator. Advice can be read aloud in Arabic or English. Shareable result image. Printable one-page report. 3-step welcome on the first visit. |
| **Citizen reports** | Report litter, dumping, spills, off-road damage and more, with a photo and map location (or "Use my location"). Only places inside Al Dhafra's real boundary are accepted. Map with pins and heatmap. Reports are moderated before they appear. Make a printable QR poster for any place or mangrove site: scanning it opens the report form already pinned there. After sending, "Let the right people know" shows the official number to call for that problem, the place to read out, and a share button. Categories include invasive plants (mesquite) and dead animals. |
| **Clean-ups** | Approved reports group into hotspots. Planned clean-up missions people can join, with directions, WhatsApp sharing and **Add to calendar** (a phone reminder the day before, no personal data). Weekly summary, shareable as an image. |
| **Tester feedback** | Anonymous in-app feedback (role, rating, most useful part, whether it changes what people do). Only the count and average are public; one response per phone, so the count stays honest. |
| **Moderation** | Team members sign in at `#/admin` to approve reports, mark areas cleaned, publish clean-ups and export feedback. The public never needs an account. |
| **Nature in Al Dhafra** | **Green cover from space**: real NASA satellite vegetation images (MODIS, GIBS, free, no key) of Al Dhafra for 2001, 2006, 2011, 2016, 2021 and 2026, the same 16-day window each year, with Play and a link to check each image in NASA Worldview. Guidance for the desert, coast, mangroves and camping, linked to reporting. **Who to contact**: tap-to-call emergency numbers, 800 555 (passed to the Environment Agency) and the Al Dhafra Municipality, shown again on urgent reports. Protected areas and sourced nature facts (Marawah, mangroves, turtles, Liwa water reserve). Heat safety: the midday work break and heat-illness first aid, from MoHRE and the Abu Dhabi Public Health Centre. |
| **Built for everyone** | Full Arabic and English (right-to-left layout, map labels in the chosen language), mobile-first, offline queue, installable (PWA) with an "Install" card in the app, dark mode, keyboard and screen-reader friendly. |

The farm simulator **predicts and informs**. It uses a simplified, published model, not measurements.
See [docs/MODEL.md](docs/MODEL.md) for formulas, assumptions and sources, also published in the app at
https://eco-twin-aldhafra.vercel.app/model.html.

## Tech
- React 18, TypeScript (strict), Vite, Tailwind CSS
- three.js (3D soil), MapLibre GL with OpenFreeMap vector tiles (bilingual map labels)
- Supabase (Postgres, Row Level Security, storage), optional: the app runs in demo mode without it
- Vitest unit tests, ESLint, GitHub Actions CI, vite-plugin-pwa (offline + install)

## Run locally
```bash
npm install
```
```bash
npm run dev
```
Then open the address it prints (usually http://localhost:5173).

## Checks
```bash
npm run check
```
Runs the type check, linter and unit tests. GitHub runs the same checks plus a production build on every push.

## Backend
See [docs/BACKEND.md](docs/BACKEND.md) to connect Supabase (free, about 10 minutes).

## Project layout
```
src/
  lib/          model, data, storage, hotspots (pure logic + tests)
  i18n/         all English and Arabic text
  components/   app shell and shared UI
  features/     farm, reports, cleanups, guide, about
supabase/       database schema and security rules
docs/           model notes and backend setup
```

## Team
- Abdul Hafeez
- Kadeejathul Kubra
