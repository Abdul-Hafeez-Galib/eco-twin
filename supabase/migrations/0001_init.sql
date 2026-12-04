-- Eco Twin database: reports, clean-up missions, joins, photo storage.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. See docs/BACKEND.md.
--
-- Security model (Row Level Security):
--   * The public (publishable key) can SUBMIT reports, but only as 'pending', inside Al Dhafra, with limited text.
--   * The public can only READ reports a moderator has 'approved'.
--   * Missions are created and edited only by moderators (Supabase dashboard).
--   * The public can join a mission once per device. Join counts come from a function, not raw rows.
--   * No names, emails or phone numbers are stored anywhere.

create extension if not exists pgcrypto;

-- ---------- reports ----------
create table public.reports (
  id              uuid primary key,                      -- generated on the device (safe offline retries)
  created_at      timestamptz not null default now(),
  lat             double precision not null check (lat between 22.5 and 25.2),
  lng             double precision not null check (lng between 51.4 and 54.2),
  category        text not null check (category in ('litter','dumping','oil','wildlife','water','offroad','marine','other')),
  description     text not null default '' check (char_length(description) <= 500),
  photo_path      text check (photo_path is null or photo_path ~ '^reports/[0-9a-f-]{36}\.jpg$'),
  status          text not null default 'pending' check (status in ('pending','approved','hidden')),
  cleanup_status  text not null default 'open' check (cleanup_status in ('open','planned','done')),
  reviewed_at     timestamptz
);
create index reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;

create policy "public can submit pending reports"
  on public.reports for insert to anon, authenticated
  with check (status = 'pending' and cleanup_status = 'open' and reviewed_at is null);

create policy "public can read approved reports"
  on public.reports for select to anon, authenticated
  using (status = 'approved');

-- ---------- missions ----------
create table public.missions (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  title_en         text not null,
  title_ar         text not null,
  starts_at        timestamptz not null,
  lat              double precision not null,
  lng              double precision not null,
  meeting_point_en text not null default '',
  meeting_point_ar text not null default '',
  status           text not null default 'planned' check (status in ('planned','done','cancelled')),
  reports_cleared  integer not null default 0 check (reports_cleared >= 0),
  after_photo_url  text
);

alter table public.missions enable row level security;

create policy "public can read planned and done missions"
  on public.missions for select to anon, authenticated
  using (status in ('planned','done'));

-- ---------- mission joins ----------
create table public.mission_joins (
  mission_id  uuid not null references public.missions (id) on delete cascade,
  device_id   uuid not null,                              -- random per device, not linked to a person
  created_at  timestamptz not null default now(),
  primary key (mission_id, device_id)
);

alter table public.mission_joins enable row level security;

create policy "public can join planned missions"
  on public.mission_joins for insert to anon, authenticated
  with check (exists (select 1 from public.missions m where m.id = mission_id and m.status = 'planned' and m.starts_at > now()));
-- No select policy: raw join rows are never readable by the public.

create or replace function public.mission_join_counts()
returns table (mission_id uuid, joins bigint)
language sql stable security definer set search_path = public as $$
  select j.mission_id, count(*) from public.mission_joins j
  join public.missions m on m.id = j.mission_id and m.status in ('planned','done')
  group by j.mission_id;
$$;
grant execute on function public.mission_join_counts() to anon, authenticated;

-- ---------- explicit API grants (least privilege; RLS policies above still apply) ----------
revoke all on public.reports, public.missions, public.mission_joins from anon, authenticated;
grant select, insert on public.reports to anon, authenticated;
grant select on public.missions to anon, authenticated;
grant insert on public.mission_joins to anon, authenticated;

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

create policy "public can upload report photos"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'report-photos' and name ~ '^reports/[0-9a-f-]{36}\.jpg$');
-- Files are public by unguessable random name; only moderators can list or delete them.
