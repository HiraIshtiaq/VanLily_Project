create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  driver_id uuid references public.drivers(id) on delete set null,
  direction text not null check (direction in ('pickup', 'drop')),
  journey_date date not null,
  stage text not null default 'scheduled' check (
    stage in (
      'scheduled',
      'en_route_pickup',
      'picked_up',
      'en_route_school',
      'en_route_home',
      'arrived_school',
      'arrived_home'
    )
  ),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (child_id, direction, journey_date)
);

create index journeys_child_id_idx on public.journeys(child_id);
create index journeys_driver_id_idx on public.journeys(driver_id);

alter table public.journeys enable row level security;

create policy "Parents read own children journeys"
  on public.journeys for select
  to authenticated
  using (
    child_id in (
      select id from public.children where parent_id = auth.uid()
    )
  );

create policy "Drivers read assigned children journeys"
  on public.journeys for select
  to authenticated
  using (
    child_id in (
      select id from public.children
      where driver_id in (
        select id from public.drivers where user_id = auth.uid()
      )
    )
  );

create policy "Drivers insert own student journeys"
  on public.journeys for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
    and child_id in (
      select id from public.children
      where driver_id in (
        select id from public.drivers where user_id = auth.uid()
      )
    )
  );

create policy "Drivers update own student journeys"
  on public.journeys for update
  to authenticated
  using (
    child_id in (
      select id from public.children
      where driver_id in (
        select id from public.drivers where user_id = auth.uid()
      )
    )
  )
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

alter table public.profiles
  add column if not exists cnic_number text,
  add column if not exists cnic_front_path text,
  add column if not exists cnic_back_path text;

alter table public.drivers
  add column if not exists avatar_url text;

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('cnic-docs', 'cnic-docs', false)
on conflict (id) do nothing;

create policy "Avatar images are publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own CNIC documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cnic-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users upload own CNIC documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cnic-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users update own CNIC documents"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'cnic-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users delete own CNIC documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cnic-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
