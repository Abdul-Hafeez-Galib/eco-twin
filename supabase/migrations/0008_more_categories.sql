-- Eco Twin · two new report categories: "invasive" (invasive plants such as mesquite) and "carcass" (dead animal).
-- Same approach as 0007: replace the category check rule on public.reports with the longer list.
do $$
declare r record;
begin
  for r in
    select conname from pg_constraint
    where conrelid = 'public.reports'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.reports drop constraint %I', r.conname);
  end loop;
end $$;

alter table public.reports add constraint reports_category_check
  check (category in ('litter','dumping','oil','wildlife','water','offroad','marine','mangrove','invasive','carcass','other'));
