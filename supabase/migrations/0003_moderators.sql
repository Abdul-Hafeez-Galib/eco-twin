-- Moderators: signed-in team members who review reports, plan clean-ups and read feedback in the app.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. See docs/BACKEND.md.
--
-- Security model:
--   * The public stays anonymous: nothing here changes what the public can do.
--   * A moderator is a Supabase Auth user listed in public.moderators. Only the project owner adds rows
--     (in the dashboard), so signing up on your own never makes you a moderator.
--   * Moderators can read every report, change its review and clean-up status, create and update missions,
--     and read feedback. They cannot delete anything from the app.

create table public.moderators (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.moderators enable row level security;
-- No policies and no grants: the public API can't read or change this table at all.
revoke all on public.moderators from anon, authenticated;

create or replace function public.is_moderator()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.moderators where user_id = auth.uid());
$$;
revoke all on function public.is_moderator() from public, anon;
grant execute on function public.is_moderator() to authenticated;

-- reports
create policy "moderators read all reports"
  on public.reports for select to authenticated
  using (public.is_moderator());
create policy "moderators review reports"
  on public.reports for update to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());
grant update (status, cleanup_status, reviewed_at) on public.reports to authenticated;

-- missions
create policy "moderators read all missions"
  on public.missions for select to authenticated
  using (public.is_moderator());
create policy "moderators create missions"
  on public.missions for insert to authenticated
  with check (public.is_moderator());
create policy "moderators update missions"
  on public.missions for update to authenticated
  using (public.is_moderator())
  with check (public.is_moderator());
grant insert, update on public.missions to authenticated;

-- feedback
create policy "moderators read feedback"
  on public.feedback for select to authenticated
  using (public.is_moderator());
grant select on public.feedback to authenticated;
