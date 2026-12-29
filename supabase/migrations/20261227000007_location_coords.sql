alter table public.schools
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

alter table public.children
  add column if not exists pickup_latitude double precision,
  add column if not exists pickup_longitude double precision;
