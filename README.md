# Eco Twin · Al Dhafra

A free, bilingual (Arabic / English) web app that helps Al Dhafra's farmers and community protect the land.
It installs on a phone like an app and works with weak or no signal.

**Live app:** https://eco-twin-aldhafra.vercel.app (open on a phone and choose "Add to Home Screen" to install)

**Judges:** start with [docs/JUDGES.md](docs/JUDGES.md), a 2-minute tour and the evidence for each criterion.

Built for Tatweer Hackathon Edition 2, Track 1 (Environment).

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
