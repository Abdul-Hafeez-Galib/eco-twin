-- Eco Twin · keep the public "tested by" count honest.
--
-- Anyone with the public key could add unlimited feedback and inflate the count shown in the app. Three
-- layers, all free (none stops a determined attacker completely; a CAPTCHA would be the next step):
--   1. One response per phone: the app sends its random device id (the same one used for clean-up joins,
--      not linked to a person) and the database keeps only one response per id.
--   2. Flood guard: at most 60 responses per hour from everyone together.
--   3. Moderators can hide junk; hidden responses are left out of the public count and average.
--
-- Run once in Supabase: SQL editor → paste → Run. Safe to run again.

alter table public.feedback add column if not exists device_id uuid;
alter table public.feedback add column if not exists hidden boolean not null default false;
create unique index if not exists feedback_one_per_device on public.feedback (device_id);

-- 1 + 2: new public feedback must carry a device id, must not hide itself, and must fit the hourly limit.
create or replace function public.feedback_flood_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.feedback where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too much feedback in the last hour' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists feedback_flood_guard on public.feedback;
create trigger feedback_flood_guard before insert on public.feedback
  for each row execute function public.feedback_flood_guard();

drop policy if exists "public can send feedback" on public.feedback;
create policy "public can send feedback"
  on public.feedback for insert to anon, authenticated
  with check (device_id is not null and hidden = false
    and created_at between now() - interval '5 minutes' and now() + interval '5 minutes');

-- 3: moderators may change only the hidden flag.
drop policy if exists "moderators hide feedback" on public.feedback;
create policy "moderators hide feedback"
  on public.feedback for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator());
grant update (hidden) on public.feedback to authenticated;

create or replace function public.feedback_summary()
returns table (responses bigint, avg_rating numeric)
language sql stable security definer set search_path = public as $$
  select count(*), round(avg(rating)::numeric, 1) from public.feedback where not hidden;
$$;
grant execute on function public.feedback_summary() to anon, authenticated;
