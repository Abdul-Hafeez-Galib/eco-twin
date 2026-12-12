# Backend setup (Supabase, free, about 10 minutes)

Without a backend the app runs in **demo mode**: reports are saved on the device only.
With Supabase connected, reports, photos and clean-up missions are shared between everyone.

## 1. Create the project
1. Sign up at https://supabase.com (free plan).
2. **New project** → name it `eco-twin`, pick a strong database password (save it in a password manager),
   region close to the UAE (Mumbai or Frankfurt are nearest). Our project uses Sydney, which works fine for this scale.

## 2. Create the tables and security rules
1. In the project: **SQL Editor → New query**.
2. Paste everything from [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) and click **Run**.
   It creates the `reports`, `missions` and `mission_joins` tables, the photo bucket and all security rules.

## 3. Connect the app
1. **Project Settings → API**: copy the **Project URL** and the **publishable** key (starts with `sb_publishable_`). Never use the secret key in the app.
2. Locally: copy `.env.example` to `.env.local` and paste both values.
3. For the deployed site: GitHub repo → **Settings → Secrets and variables → Actions → Variables**, add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. (Older projects can use the legacy `VITE_SUPABASE_ANON_KEY` instead; the app accepts both.)

The publishable key is designed to be public. Security comes from the database rules (Row Level Security):
the public can only submit pending reports and read approved ones.

## 4. Moderate reports (daily during testing)
**Table Editor → reports**, filter `status = pending`:
- Set `status` to **approved** to show it on the public map, or **hidden** to keep it off.
- Never approve a report that names a person, shows faces or car plates, or looks like spam.
- When an area is cleaned, set `cleanup_status` to **done** so it leaves the hotspot list.

## 5. Plan a clean-up mission
**Table Editor → missions → Insert row**: fill `title_en`, `title_ar`, `starts_at` (UAE time),
`lat`, `lng` and the meeting point in both languages. It appears in the app at once, with a join button.
After the clean-up: set `status` to **done**, fill `reports_cleared` and an `after_photo_url`.

## 6. Tester feedback (proof for the judges)
Run [`supabase/migrations/0002_feedback.sql`](../supabase/migrations/0002_feedback.sql) once in the SQL Editor.
Testers open **Feedback** in the app header: role, a 1-5 rating, the most useful part, whether they will change
what they do, and an optional comment. No names or contact details.
- Read answers in **Table Editor → feedback** (only moderators can; the public API cannot).
- The app shows only the total count and average rating, from `feedback_summary()`.
- Export the table as CSV for the final submission's proof section.

## 7. Moderators (review in the app instead of the dashboard)
Run [`supabase/migrations/0003_moderators.sql`](../supabase/migrations/0003_moderators.sql) once. Then, for each team member:
1. **Authentication → Users → Add user → Create new user**: their email and a strong password (they keep it
   in a password manager). Tick "Auto confirm user".
2. **SQL Editor**, with their email:
   ```sql
   insert into public.moderators (user_id) select id from auth.users where email = 'name@example.com';
   ```
3. They open the app at `#/admin` (for example https://eco-twin-aldhafra.vercel.app/#/admin) and sign in.

The moderator page has four views: reports to review (approve or hide), reports on the map (mark cleaned),
clean-ups (publish, mark done with the number of reports cleared, or cancel) and tester feedback (with a CSV
download for the submission). Moderators cannot delete anything from the app.

Recommended: **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**. Signing up never
gives moderator rights (only the owner adds rows to `moderators`), but there is no reason to allow it.

## 8. Reporting area (Al Dhafra's real boundary)
Run [`supabase/migrations/0004_al_dhafra_boundary.sql`](../supabase/migrations/0004_al_dhafra_boundary.sql) once.
It replaces the old rectangle with Al Dhafra's real outline from OpenStreetMap (relation 13249274, ODbL), so the
database itself refuses public reports from outside the region (for example Abu Dhabi city, Saudi Arabia or Qatar).
The same outline is in `src/lib/area.ts`; if you change one, change the other.

Then run [`supabase/migrations/0005_report_dates.sql`](../supabase/migrations/0005_report_dates.sql): a report's date must be
within the last 30 days (offline reports) and not in the future, so nobody can pin a report to the top of the lists.

## 9. Honest tester count
Run [`supabase/migrations/0006_feedback_limits.sql`](../supabase/migrations/0006_feedback_limits.sql) once. The public
"tested by" number can't be inflated easily: one response per phone (random device id), at most 60 responses per
hour from everyone, and moderators can **Hide** junk on the moderator page (hidden responses aren't counted).
A determined attacker could still get around this; a CAPTCHA would be the next step if that happens.

## 10. Mangrove damage category
Run [`supabase/migrations/0007_mangrove_category.sql`](../supabase/migrations/0007_mangrove_category.sql) once, **before**
deploying the app version that offers "Mangrove damage". It adds `mangrove` to the allowed report categories.

## 11. Invasive plants and dead animal categories
Run [`supabase/migrations/0008_more_categories.sql`](../supabase/migrations/0008_more_categories.sql) once, **before**
deploying the app version that offers them. It adds `invasive` and `carcass` to the allowed report categories.

## Privacy
- No accounts, names, emails or phone numbers are collected.
- Photos are resized and re-encoded on the phone before upload, which removes hidden metadata (EXIF and GPS).
- Joining a mission and sending feedback store only a random device id, to avoid double counting. It is made
  on the phone and is not linked to a person.
