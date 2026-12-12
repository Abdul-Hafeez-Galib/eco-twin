-- Eco Twin · new report category: "mangrove" (mangrove damage: cut, burned, polluted or driven over).
--
-- The category list is a check rule on public.reports. This replaces it with the same list plus 'mangrove'.
-- Run once in Supabase: SQL editor → paste → Run. Safe to run again.

do $$
declare
  c record;
begin
  -- Drop the existing category check, whatever name Postgres gave it.
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.reports'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.reports drop constraint %I', c.conname);
  end loop;
end
$$;

alter table public.reports
  add constraint reports_category_check
  check (category in ('litter','dumping','oil','wildlife','water','offroad','marine','mangrove','other'));
