# Al Dhafra Eco Twin

A free, bilingual (Arabic / English) web app that shows Al Dhafra farmers, in 3D, how salt is likely to build
up in their soil over 5 years, and how changing irrigation can slow it.

Built for Tatweer Hackathon Edition 2, Track 1 (Environment).

## Features
| # | Feature | Status |
|---|---|---|
| 1 | **Farm salinity simulator:** enter water salinity (EC, dS/m) and crop; a 3D soil view shows predicted root-zone salt over 5 years for **current** vs **recommended** irrigation, with yield effect and extra water needed | Built |
| 2 | **Citizen reports:** report an environmental problem with a photo and location; map with heatmap; moderated in a Google Sheet ([setup](docs/BACKEND.md)) | Built (backend setup needed) |
| 3 | **Volunteer clean-ups:** turn report hotspots into clean-up missions people can join | Planned |
| 4 | **Coast and desert layers:** awareness guidance for protected areas and sensitive habitats | Planned |
| 5 | **Extras:** offline report queue (built), weekly summary page, WhatsApp share card | Partly built |

The app **predicts and informs**. It is an estimate from a simplified, published model, not a measurement,
not monitoring and not live data. See [docs/MODEL.md](docs/MODEL.md) for the formulas, assumptions and sources.

## Team
- Abdul Hafeez Galib
- _Sister: name and role TBD_

## Stack
- Plain HTML, CSS and JavaScript (no build step), hosted on GitHub Pages
- three.js (loaded from a CDN) for the 3D view
- Crop data in [js/crops.js](js/crops.js), easy to review and update

## How to run
The page uses JavaScript modules, which browsers only load from a web server (not by double-clicking the file).

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How to test the model
```bash
node --test test/*.test.mjs
```

## Proof plan
1. **Model check:** compare predictions against measured values from published field studies.
2. **User testing:** 2 or more real people test it remotely (video call / WhatsApp); feedback recorded in `docs/`.
3. **Partner:** outreach by email; any reply stored in `docs/partnership/`.

## Sources
_TBD: cite the official source for any Al Dhafra salinity statistics before using them._
