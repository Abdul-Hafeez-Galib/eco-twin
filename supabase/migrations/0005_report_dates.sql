-- Eco Twin · public reports must carry a believable date.
--
-- The app sets created_at on the phone (so a report written offline keeps the time it was made). Without a
-- limit, anyone could send a date far in the future to pin a report to the top of the lists, or far in the
-- past to hide it from the weekly summary. Offline reports are kept up to 30 days; 10 minutes covers clock drift.
--
-- Run once in Supabase: SQL editor → paste → Run. Safe to run again.

drop policy if exists "public can submit pending reports" on public.reports;
create policy "public can submit pending reports"
  on public.reports for insert to anon, authenticated
  with check (
    status = 'pending' and cleanup_status = 'open' and reviewed_at is null
    and public.in_al_dhafra(lat, lng)
    and created_at between now() - interval '30 days' and now() + interval '10 minutes'
  );
