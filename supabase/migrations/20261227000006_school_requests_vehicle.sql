-- School/request integrity + data repair:
-- 1. Add school_id to transport_requests and driver_change_requests so
--    the database can verify the driver actually serves that school.
-- 2. Repair driver_schools links for children that already have a
--    school_id but whose driver has no link row (data created before
--    the schools tables existed).
-- 3. Tighten request INSERT policies: a parent may only create a
--    request when school_id is set AND an active driver_schools link
--    exists for that driver + school. Removing a school's link
--    therefore blocks new requests at the database level.

-- ============================================================
-- 1. school_id columns + backfill
-- ============================================================
alter table public.transport_requests
  add column if not exists school_id uuid references public.schools(id) on delete set null;

alter table public.driver_change_requests
  add column if not exists school_id uuid references public.schools(id) on delete set null;

create index if not exists transport_requests_school_id_idx
  on public.transport_requests(school_id);
create index if not exists driver_change_requests_school_id_idx
  on public.driver_change_requests(school_id);

update public.transport_requests r
set school_id = s.id
from public.schools s
where r.school_id is null
  and lower(btrim(r.school)) = lower(btrim(s.name));

update public.driver_change_requests r
set school_id = s.id
from public.schools s
where r.school_id is null
  and lower(btrim(r.school)) = lower(btrim(s.name));

-- ============================================================
-- 2. Repair missing driver_schools links from existing children
-- ============================================================
insert into public.driver_schools (driver_id, school_id)
select distinct c.driver_id, c.school_id
from public.children c
where c.driver_id is not null
  and c.school_id is not null
on conflict (driver_id, school_id) do nothing;

-- Copy route times from the most recent accepted transport request
-- for each driver + school pair.
with latest as (
  select distinct on (tr.driver_id, s.id)
    tr.driver_id,
    s.id as school_id,
    tr.pickup_time,
    tr.drop_time
  from public.transport_requests tr
  join public.schools s
    on lower(btrim(s.name)) = lower(btrim(tr.school))
  where tr.status = 'Accepted'
  order by tr.driver_id, s.id, tr.created_at desc
)
update public.driver_schools ds
set pickup_time = latest.pickup_time,
    drop_time = latest.drop_time
from latest
where ds.driver_id = latest.driver_id
  and ds.school_id = latest.school_id
  and (ds.pickup_time = '' or ds.drop_time = '');

-- ============================================================
-- 3. Enforce active driver-school links on new requests
-- ============================================================
drop policy if exists "Parents create transport requests"
  on public.transport_requests;

create policy "Parents create transport requests"
  on public.transport_requests for insert
  to authenticated
  with check (
    parent_id = auth.uid()
    and school_id is not null
    and exists (
      select 1
      from public.driver_schools ds
      where ds.driver_id = transport_requests.driver_id
        and ds.school_id = transport_requests.school_id
    )
  );

drop policy if exists "Parents create change requests"
  on public.driver_change_requests;

create policy "Parents create change requests"
  on public.driver_change_requests for insert
  to authenticated
  with check (
    parent_id = auth.uid()
    and school_id is not null
    and exists (
      select 1
      from public.driver_schools ds
      where ds.driver_id = driver_change_requests.new_driver_id
        and ds.school_id = driver_change_requests.school_id
    )
  );
