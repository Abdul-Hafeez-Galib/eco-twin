# Eco Twin

## Goal
Tatweer Hackathon Edition 2, Track 1 (Environment), Al Dhafra. Team of two, laptops only, no budget, no
in-person field work. The user wants startup-grade quality: proper standards, polished UI, good UX, mobile-first.

Features: farm salinity simulator (core, 3D), citizen reports (map + heatmap), clean-up hotspots and missions,
weekly summary, coast & desert guidance, About panel. Offline + installable (PWA).

Deadlines (23:59 UAE): Check-in 1 on 5 Dec, Check-in 2 on 10 Dec, Milestone 3 on 15 Dec (pass/fail: working
core tested with 2+ real people), Final on 19 Dec (pass/fail). Finals in Liwa 25-27 Dec.
Scoring: Novelty 25, Proof 30, Impact 25, Sustainability 20, Partnership bonus up to 10.

## Stack
- React 18 + TypeScript (strict) + Vite + Tailwind. Hash routing in `src/lib/route.ts`.
- three.js for the soil scene, MapLibre GL + OpenFreeMap vector tiles for maps (label language set per UI language,
  RTL text plugin bundled).
- Supabase backend (`supabase/migrations`), optional: without env vars the app runs in on-device demo mode.
- `npm run check` = typecheck + lint + tests. CI runs it plus build on every push.

## Conventions
- Every UI string lives in `src/i18n/strings.ts`, in both languages. Never hard-code text in components.
- Use logical CSS (`ms-`, `me-`, `ps-`, `start-`, `end-`) so RTL works. Map labels follow the UI language.
- Pure logic goes in `src/lib` with Vitest tests.
- Claims: say "predicts and informs". Never "live", "monitoring", "first", "only" or "solves salinity".
- No invented statistics. Any number shown to users must have a cited source.
- No fake data: reports, missions and feedback must come from real people.
- No personal data stored.
