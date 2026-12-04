-- Anonymous tester feedback: proof that real people used the app, and what they think.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
--
-- Security model:
--   * The public can ADD feedback, with limited, fixed-choice fields and a short comment.
--   * Nobody can read raw feedback through the public API. Moderators read it in the dashboard.
--   * The public can only see the total count and the average rating (feedback_summary()).
--   * No names, emails, phone numbers or device ids are stored.

create table public.feedback (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  role        text not null check (role in ('farmer','resident','visitor','other')),
  rating      smallint not null check (rating between 1 and 5),
  best        text check (best is null or best in ('farm','report','cleanups','guide')),
  will_change text check (will_change is null or will_change in ('yes','maybe','no')),
  comment     text not null default '' check (char_length(comment) <= 500),
  lang        text not null default 'en' check (lang in ('en','ar'))
);

alter table public.feedback enable row level security;

create policy "public can send feedback"
  on public.feedback for insert to anon, authenticated
  with check (true);
-- No select policy: raw feedback is never readable by the public.

create or replace function public.feedback_summary()
returns table (responses bigint, avg_rating numeric)
language sql stable security definer set search_path = public as $$
  select count(*), round(avg(rating)::numeric, 1) from public.feedback;
$$;
grant execute on function public.feedback_summary() to anon, authenticated;

revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;
