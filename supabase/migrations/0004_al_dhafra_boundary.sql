-- Eco Twin · accept public reports only inside Al Dhafra's real boundary.
--
-- Before: a rectangle (lat 22.5–25.2, lng 51.4–54.2). It cut off Al Dhafra's south-east desert and let in
-- parts of Saudi Arabia and Qatar.
-- After: the Al Dhafra Region outline from OpenStreetMap (relation 13249274, © OpenStreetMap contributors,
-- ODbL), simplified to 59 points. The same outline is in src/lib/area.ts, so the app and the database agree.
--
-- Run once in Supabase: SQL editor → paste → Run. Safe to run again.

-- 1. Point-in-polygon test (ray casting). xs = longitudes, ys = latitudes, ring closed.
create or replace function public.in_al_dhafra(lat double precision, lng double precision)
returns boolean
language plpgsql
immutable
parallel safe
set search_path = ''
as $$
declare
  xs constant double precision[] := '{51.4161,51.5295,51.5898,51.5904,52.581,54.6536,54.9146,54.8186,54.5188,54.4668,54.4005,54.3505,54.3052,54.1176,54.0047,53.8402,53.8028,53.6642,53.6045,53.6014,53.6631,53.6275,53.5748,53.552,53.5033,53.408,53.3024,53.3122,53.2842,53.1912,53.0988,53.0947,53.0574,52.9886,52.9089,52.8039,52.6472,52.67,52.6316,52.5211,52.4589,52.4152,52.3522,52.3347,52.3783,52.3473,52.3348,52.3369,52.2519,52.182,52.0918,52.0254,51.8296,51.8329,51.5861,51.5892,51.5652,51.4665,51.4161}';
  ys constant double precision[] := '{24.3932,24.3364,24.2659,24.127,22.9392,22.6928,23.4672,23.452,23.6036,23.6523,23.6724,23.6679,23.6894,24.0917,24.0519,24.0286,24.0972,24.1036,24.1307,24.1829,24.2778,24.5784,24.5934,24.691,24.7502,24.7981,24.8137,24.8772,24.9778,25.068,25.0973,25.2236,25.2845,25.3362,25.3615,25.3547,25.1431,25.0622,24.9919,25.0006,24.9681,25.0164,25.0038,24.9577,24.9003,24.8742,24.8394,24.7416,24.7374,24.7088,24.6104,24.7583,24.7164,24.7685,24.6642,24.6197,24.553,24.4625,24.3932}';
  n int := array_length(xs, 1);
  inside boolean := false;
  i int;
  j int;
begin
  if lat is null or lng is null then
    return false;
  end if;
  j := n;
  for i in 1..n loop
    if ((ys[i] > lat) <> (ys[j] > lat))
       and (lng < (xs[j] - xs[i]) * (lat - ys[i]) / (ys[j] - ys[i]) + xs[i]) then
      inside := not inside;
    end if;
    j := i;
  end loop;
  return inside;
end;
$$;

grant execute on function public.in_al_dhafra(double precision, double precision) to anon, authenticated;

-- 2. Widen the coarse box checks to the outline's bounding box (the polygon test does the real work).
alter table public.reports drop constraint if exists reports_lat_check;
alter table public.reports drop constraint if exists reports_lng_check;
alter table public.reports add constraint reports_lat_check check (lat between 22.6 and 25.4);
alter table public.reports add constraint reports_lng_check check (lng between 51.4 and 54.95);

-- 3. Public reports must be inside the outline.
drop policy if exists "public can submit pending reports" on public.reports;
create policy "public can submit pending reports"
  on public.reports for insert to anon, authenticated
  with check (
    status = 'pending' and cleanup_status = 'open' and reviewed_at is null
    and public.in_al_dhafra(lat, lng)
  );
