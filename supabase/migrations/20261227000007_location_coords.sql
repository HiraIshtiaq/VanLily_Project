-- Optional coordinates for map markers.
-- schools: where the school is (shared catalog entry).
-- children: the child's pickup/home point.
-- Both are nullable — markers only appear when coordinates exist.

alter table public.schools
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.children
  add column if not exists pickup_latitude double precision,
  add column if not exists pickup_longitude double precision;
