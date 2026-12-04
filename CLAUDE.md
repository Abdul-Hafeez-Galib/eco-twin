# Al Dhafra Eco Twin

## Goal
Tatweer Hackathon Edition 2, Track 1 (Environment), Al Dhafra. Team of two, laptops only, no budget, no
in-person field work.

A real, usable app with all features, built in this order (finish and polish each before the next):
1. Farm salinity simulator (core, 3D): water EC + crop -> predicted root-zone salt over 5 years,
   current vs recommended irrigation.
2. Citizen reports: photo + location, map with heatmap. Backend: Google Form + Sheet (free).
3. Volunteer clean-up missions from report hotspots.
4. Coast and desert awareness layers (only with verified boundary data from an authority).
5. Extras: offline report queue, weekly summary, WhatsApp share card.
Authority data and contacts are being gathered during the build; plug them in as they arrive.

Deadlines (23:59 UAE): Check-in 1 on 5 Dec, Check-in 2 on 10 Dec, Milestone 3 on 15 Dec (pass/fail: working
core tested with 2+ real people), Final on 19 Dec (pass/fail). Finals in Liwa 25-27 Dec.
Scoring: Novelty 25, Proof 30, Impact 25, Sustainability 20, Partnership bonus up to 10.

## Stack
- Static site, no build step: `index.html`, ES modules in `js/`, three.js from jsDelivr via import map.
- Model logic in `js/model.js` (pure functions, no DOM) with tests in `test/` (`node --test test/*.test.mjs`).
- Crop data in `js/crops.js`. Every value needs a source in `docs/MODEL.md`.
- All UI text lives in `js/i18n.js` (English and Arabic; Arabic is right-to-left).

## Conventions
- Claims: say "predicts and informs". Never "live", "monitoring", "first", "only" or "solves salinity".
- No invented statistics. Any number shown to users must have a cited source.
- No combined "health score" across layers.
- No fake data: test reports and feedback must come from real people.
- No personal data stored.
- Keep it working on a phone with weak signal.
