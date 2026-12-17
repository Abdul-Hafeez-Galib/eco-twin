# Testing with real people (Milestone 3)

Milestone 3 asks for a working core, tested by at least two real people who tried it themselves, a short
recording of the core being used, and written feedback from each tester saying who they are and how they relate
to the problem.

Everything on this page comes from real testers, added with their permission. We do not add sample entries.

## What testers were asked to do
1. Open https://eco-twin-aldhafra.vercel.app on their own phone or computer.
2. Go to **Farm**, pick a crop, and enter the salinity of a water source (or use the starting values).
3. Look at the five-year prediction, the 3D soil view and the advice.
4. Try one change: more water, or blending in a fresher water source.
5. Send us written feedback using the questions in [TESTER-KIT.md](TESTER-KIT.md).

## Recording
Screen recordings from both testers are available on request.

## Testers

<!--
Copy this block for each tester. Fill it only with what the tester wrote and agreed to share.

### Tester N: <name or initials, as they agreed>
- **Who they are:** <for example: works on a family date farm in Liwa>
- **How they relate to the problem:** <their own words>
- **How they tested:** <in person or remotely, phone or computer, date>
- **Their feedback (as written):**
  > ...
- **What we changed because of it:** <or "nothing yet">
-->

Both testers gave their feedback in person. The team wrote it down and shares it with their permission.

### Tester 1: home gardener, Dubai
- **Who they are:** Dubai resident who grows tomatoes at home. A relative of a team member.
- **How they tested:** the live portal, with the example water values, December 2026.

### Tester 2: home gardener, Abu Dhabi
- **Who they are:** Abu Dhabi resident who grows peppers at home and often travels to remote areas similar to
  Al Dhafra. A friend of the team.
- **How they tested:** the live portal, with the example water values, December 2026.

### What both told us
- They liked the reports, the clean-ups and the Nature page.
- They would use the portal when travelling to Al Dhafra.
- They asked for more farm features, more simulations and links to sensors and other devices.
- They suggested covering other environmental problems and extending it to the whole UAE.

## What we changed after testing
No changes made yet. Their requests are our next steps: more farm features, more simulations and sensor input.

## Team self-test (before real testers)
Our own run-through of the live app on a phone-sized screen, done by the team (not counted as tester feedback,
and never entered in the app's feedback form). Each row: what we checked, what happened, and what we changed.

### Round 1: 12 Dec 2026, first-time user, English
| Step | What we checked | Result | Action |
|---|---|---|---|
| Welcome | Cleared the site's saved data and opened it fresh: the 3-step welcome appears | Works | - |
| Farm advice | "What to do" text after Play | Clear, but "heavy leaching" is a hard word | Fixed: plain-words pass on the whole farm page (e.g. "How salty is your water?", "Salt around the roots", "Expected harvest"), English and Arabic |
| Litres | Typed 100 litres a day | Shows "about 80 more litres a day, 180 in total" (EN and AR) | - |
| Welcome | Went through all 3 welcome screens, then "Try the simulator" | Clear; lands on the farm page with an example (date palm, water 6) | - |
| Play | Pressed Play on the 3D soil | 5 years of salt build-up; left soil fills with salt, palm turns brown | - |
| Example water | Tapped "Newer deep well · about 14" | "In short" changes to about 10% now, near 74% with more water | - |
| Crop list | "What can I grow with this water?" at 14 | Date palm, Bermuda grass and barley at the top; vegetables near 0% | - |
| Well over time | Saved 14 (Dec 2025) and 16 (Dec 2026) | "+2 dS/m per year", "about 26 in 5 years" | Text said 26 but the button said 20 (the simulator's limit): fixed with a short note |
| Forecast button | Tapped "See the forecast" | Jumps to the top with water 20; red "too salty for date palm" | - |
| Understanding | Asked "what problem is this solving?" | The page didn't make the problem obvious to a newcomer | Plainer intro text; the pitch line is in docs/HOW-TO-USE.md |
| Report | Sent a litter report near Ghayathi from the live site (team test, no photo) | "Thank you… after a quick review"; "Let the right people know" card with the place and share button | - |
| Moderation | Signed in at #/admin, approved the report | Appeared on the public map ("Reports: 1"); the sender's phone showed it as approved after reopening | Test report sent and approved by the team to check the full flow |
| Admin password | Reset link pointed to localhost:3000 (Supabase "Site URL" setting) | Password set directly in Supabase instead | Set Supabase Auth Site URL to the live site; no email alert to moderators yet (next step) |
| Clean-ups | Weekly summary and hotspots after the approved report | "New reports 1", "Hotspot near Ghayathi" | Fix "1 reports" → "1 report" |
| Plan a clean-up | Moderator planned "Ghayathi litter clean-up" from the hotspot | Shows on the public Clean-ups page with date, meeting point, Join, Directions, Share | Test clean-up created by the team to check the full flow |
| Join | Tapped "I'll join" | "1 joining", button shows "You're in"; one join per phone (no names collected) | Idea: "Add to my calendar" for reminders |
| Satellite map (new) | Nature → Green cover from space; tapped each year and Play | Real NASA images load for 2001–2026; Liwa farm crescent visible; Arabic labels and legend flip correctly | Needs internet (said on the card) |
| Water meter guide (new) | Farm → "Don't know your water EC?" | 5200 µS/cm → 5.2, 6.1 mS/cm → 6.1, TDS 3200 → 5.0 dS/m | - |
| Add to calendar (new) | Clean-ups → Add to calendar | Calendar file at 16:00 UAE with a reminder the day before | - |
