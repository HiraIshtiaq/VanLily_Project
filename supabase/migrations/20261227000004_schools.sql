-- School management: a shared schools catalog plus a many-to-many
-- driver_schools link that also stores the per-driver route details
-- (pickup/drop times and areas) the app already displays.
-- Existing drivers.schools jsonb data is migrated, nothing is deleted.

-- ============================================================
-- schools: catalog of school names
-- ============================================================
create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.schools enable row level security;

-- Any signed-in user can read the catalog (parents browse it,
-- drivers pick from it when adding a school).
create policy "Authenticated users read schools"
  on public.schools for select
  to authenticated
  using (true);

-- Any signed-in user may add a new school name; the unique
-- constraint prevents duplicates.
create policy "Authenticated users create schools"
  on public.schools for insert
  to authenticated
  with check (true);

-- ============================================================
-- driver_schools: which schools each driver serves, with route info
-- ============================================================
create table public.driver_schools (
  driver_id uuid not null references public.drivers(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  pickup_time text not null default '',
  drop_time text not null default '',
  pickup_areas text[] not null default '{}',
  drop_areas text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (driver_id, school_id)
);

create index driver_schools_school_id_idx on public.driver_schools(school_id);

alter table public.driver_schools enable row level security;

-- Everyone signed in can see which schools a driver serves (parents
-- need this to pick a school and see route times).
create policy "Authenticated users read driver schools"
  on public.driver_schools for select
  to authenticated
  using (true);

-- Only the owning driver manages their school links.
create policy "Drivers manage own school links"
  on public.driver_schools for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Drivers update own school links"
  on public.driver_schools for update
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Drivers delete own school links"
  on public.driver_schools for delete
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- A driver may rename a school they are linked to (the rename is
-- global since schools are a shared catalog).
create policy "Drivers update schools they serve"
  on public.schools for update
  to authenticated
  using (
    exists (
      select 1
      from public.driver_schools ds
      join public.drivers d on d.id = ds.driver_id
      where ds.school_id = schools.id
        and d.user_id = auth.uid()
    )
  );

-- ============================================================
-- Migrate existing drivers.schools jsonb into the new tables.
-- Entries may be objects {name, pickupTime, dropTime, pickupAreas,
-- dropAreas} or plain strings; both are handled.
-- ============================================================
do $$
declare
  entry record;
  school_name text;
  school_uuid uuid;
begin
  for entry in
    select d.id as driver_id, e.value as val
    from public.drivers d
    cross join lateral jsonb_array_elements(d.schools) e
    where jsonb_typeof(d.schools) = 'array'
  loop
    if jsonb_typeof(entry.val) = 'string' then
      school_name := entry.val #>> '{}';
    else
      school_name := entry.val ->> 'name';
    end if;

    if school_name is null or btrim(school_name) = '' then
      continue;
    end if;

    school_name := btrim(school_name);

    insert into public.schools (name)
    values (school_name)
    on conflict (name) do nothing;

    select id into school_uuid
    from public.schools
    where name = school_name;

    insert into public.driver_schools (
      driver_id, school_id, pickup_time, drop_time, pickup_areas, drop_areas
    )
    values (
      entry.driver_id,
      school_uuid,
      coalesce(entry.val ->> 'pickupTime', entry.val ->> 'pickup_time', ''),
      coalesce(entry.val ->> 'dropTime', entry.val ->> 'drop_time', ''),
      case
        when jsonb_typeof(entry.val -> 'pickupAreas') = 'array'
        then array(select jsonb_array_elements_text(entry.val -> 'pickupAreas'))
        else '{}'
      end,
      case
        when jsonb_typeof(entry.val -> 'dropAreas') = 'array'
        then array(select jsonb_array_elements_text(entry.val -> 'dropAreas'))
        else '{}'
      end
    )
    on conflict (driver_id, school_id) do nothing;
  end loop;
end $$;

-- ============================================================
-- children.school_id: link each child to their school.
-- The existing children.school text column is kept for display.
-- ============================================================
alter table public.children
  add column school_id uuid references public.schools(id) on delete set null;

create index children_school_id_idx on public.children(school_id);

-- Backfill school_id by matching the stored school name.
update public.children c
set school_id = s.id
from public.schools s
where c.school_id is null
  and lower(btrim(c.school)) = lower(btrim(s.name));
