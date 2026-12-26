-- VanLily core schema: drivers, children, requests, absences, fees,
-- notifications and live driver locations. All tables use RLS so users
-- only see data they are allowed to.

-- ============================================================
-- drivers: one row per driver account (linked to a profile)
-- ============================================================
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  phone text not null unique,
  van text not null default '',
  capacity integer not null default 0,
  schools jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.drivers enable row level security;

-- Any signed-in user can browse drivers (parents search for them).
create policy "Drivers are viewable by authenticated users"
  on public.drivers for select
  to authenticated
  using (true);

-- A driver can create their own driver record on first login.
create policy "Drivers can insert their own record"
  on public.drivers for insert
  to authenticated
  with check (user_id = auth.uid());

-- A driver can update their own record.
create policy "Drivers can update their own record"
  on public.drivers for update
  to authenticated
  using (user_id = auth.uid());

-- ============================================================
-- children: students belonging to a parent, optionally assigned
-- to a driver. Journey fields are text to match the existing UI.
-- ============================================================
create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  driver_id uuid references public.drivers(id) on delete set null,
  name text not null,
  class_name text not null default '',
  school text not null default '',
  status text not null default 'Assigned',
  home_distance text not null default '',
  home_minutes text not null default '',
  school_distance text not null default '',
  school_minutes text not null default '',
  pickup_time text not null default '',
  arrival_time text not null default '',
  last_updated text not null default '',
  home_address text not null default '',
  pickup_location text not null default '',
  instructions text not null default '',
  parent_name text not null default '',
  parent_email text not null default '',
  parent_phone text not null default '',
  created_at timestamptz not null default now()
);

create index children_parent_id_idx on public.children(parent_id);
create index children_driver_id_idx on public.children(driver_id);

alter table public.children enable row level security;

-- Parents see only their own children.
create policy "Parents read own children"
  on public.children for select
  to authenticated
  using (parent_id = auth.uid());

-- Drivers see children assigned to them.
create policy "Drivers read assigned children"
  on public.children for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- Drivers add children when accepting a transport request.
create policy "Drivers insert assigned children"
  on public.children for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- Parents and the assigned driver can update a child.
create policy "Owners update children"
  on public.children for update
  to authenticated
  using (
    parent_id = auth.uid()
    or driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- The assigned driver can remove a child.
create policy "Drivers delete assigned children"
  on public.children for delete
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- ============================================================
-- transport_requests: parent asks to join a driver's van
-- ============================================================
create table public.transport_requests (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  child_id uuid references public.children(id) on delete set null,
  child_name text not null,
  class_name text not null default '',
  school text not null default '',
  parent_name text not null default '',
  parent_phone text not null default '',
  parent_email text not null default '',
  home_address text not null default '',
  pickup_location text not null default '',
  instructions text not null default '',
  monthly_fee numeric not null default 0,
  pickup_time text not null default '',
  drop_time text not null default '',
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

create index transport_requests_parent_id_idx on public.transport_requests(parent_id);
create index transport_requests_driver_id_idx on public.transport_requests(driver_id);

alter table public.transport_requests enable row level security;

create policy "Parents manage own transport requests"
  on public.transport_requests for select
  to authenticated
  using (parent_id = auth.uid());

create policy "Drivers read requests to them"
  on public.transport_requests for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Parents create transport requests"
  on public.transport_requests for insert
  to authenticated
  with check (parent_id = auth.uid());

-- Parents can update their own requests (e.g. cancel), drivers can
-- update requests addressed to them (accept / reject).
create policy "Owners update transport requests"
  on public.transport_requests for update
  to authenticated
  using (
    parent_id = auth.uid()
    or driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- ============================================================
-- driver_change_requests: parent asks to move a child to a
-- different driver
-- ============================================================
create table public.driver_change_requests (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  new_driver_id uuid not null references public.drivers(id) on delete cascade,
  child_name text not null default '',
  class_name text not null default '',
  school text not null default '',
  parent_name text not null default '',
  parent_phone text not null default '',
  parent_email text not null default '',
  home_address text not null default '',
  pickup_location text not null default '',
  instructions text not null default '',
  pickup_time text not null default '',
  drop_time text not null default '',
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

create index driver_change_requests_parent_id_idx on public.driver_change_requests(parent_id);
create index driver_change_requests_new_driver_id_idx on public.driver_change_requests(new_driver_id);

alter table public.driver_change_requests enable row level security;

create policy "Parents manage own change requests"
  on public.driver_change_requests for select
  to authenticated
  using (parent_id = auth.uid());

create policy "New drivers read change requests"
  on public.driver_change_requests for select
  to authenticated
  using (
    new_driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Parents create change requests"
  on public.driver_change_requests for insert
  to authenticated
  with check (parent_id = auth.uid());

create policy "Owners update change requests"
  on public.driver_change_requests for update
  to authenticated
  using (
    parent_id = auth.uid()
    or new_driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- ============================================================
-- absence_requests: parent reports a child will be absent
-- ============================================================
create table public.absence_requests (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  absence_date text not null,
  reason text not null default '',
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

create index absence_requests_parent_id_idx on public.absence_requests(parent_id);
create index absence_requests_child_id_idx on public.absence_requests(child_id);

alter table public.absence_requests enable row level security;

create policy "Parents manage own absence requests"
  on public.absence_requests for select
  to authenticated
  using (parent_id = auth.uid());

-- The child's driver can see absences for their students.
create policy "Drivers read student absences"
  on public.absence_requests for select
  to authenticated
  using (
    child_id in (
      select id from public.children
      where driver_id in (
        select id from public.drivers where user_id = auth.uid()
      )
    )
  );

create policy "Parents create absence requests"
  on public.absence_requests for insert
  to authenticated
  with check (parent_id = auth.uid());

create policy "Parents update own absence requests"
  on public.absence_requests for update
  to authenticated
  using (parent_id = auth.uid());

-- ============================================================
-- driver_absences: driver reports they will be unavailable
-- ============================================================
create table public.driver_absences (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  absence_date text not null,
  service text not null default 'Both',
  message text not null default '',
  created_at timestamptz not null default now()
);

create index driver_absences_driver_id_idx on public.driver_absences(driver_id);

alter table public.driver_absences enable row level security;

create policy "Drivers manage own absences"
  on public.driver_absences for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Drivers insert own absences"
  on public.driver_absences for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- ============================================================
-- fees: monthly transport fee per child
-- ============================================================
create table public.fees (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  driver_id uuid references public.drivers(id) on delete set null,
  child_name text not null default '',
  school text not null default '',
  month text not null,
  amount numeric not null default 0,
  due_date text not null default '',
  status text not null default 'Unpaid',
  paid_date text not null default '',
  created_at timestamptz not null default now()
);

create index fees_parent_id_idx on public.fees(parent_id);
create index fees_driver_id_idx on public.fees(driver_id);
create index fees_child_id_idx on public.fees(child_id);

alter table public.fees enable row level security;

create policy "Parents read own fees"
  on public.fees for select
  to authenticated
  using (parent_id = auth.uid());

create policy "Drivers read their student fees"
  on public.fees for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- Drivers create a fee when they accept a student.
create policy "Drivers insert fees for their students"
  on public.fees for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- Parents submit payment (status change), drivers confirm payment.
create policy "Owners update fees"
  on public.fees for update
  to authenticated
  using (
    parent_id = auth.uid()
    or driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- ============================================================
-- notifications: in-app notification centre. recipient_id is the
-- profile that should see it; null + role = broadcast to a role.
-- ============================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles(id) on delete cascade,
  recipient_role text not null default 'parent',
  title text not null,
  message text not null default '',
  type text not null default 'general',
  related_id text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_recipient_id_idx on public.notifications(recipient_id);

alter table public.notifications enable row level security;

-- Users read notifications addressed to them, plus parent broadcasts.
create policy "Users read own notifications"
  on public.notifications for select
  to authenticated
  using (
    recipient_id = auth.uid()
    or (
      recipient_id is null
      and recipient_role = 'parent'
      and (select role from public.profiles where id = auth.uid()) = 'Parent'
    )
  );

-- Any signed-in user can raise a notification (driver -> parent,
-- parent -> driver, system events).
create policy "Authenticated users create notifications"
  on public.notifications for insert
  to authenticated
  with check (true);

-- Only the recipient can mark their notifications as read.
create policy "Recipients update notifications"
  on public.notifications for update
  to authenticated
  using (recipient_id = auth.uid());

-- ============================================================
-- driver_locations: ONE row per driver = current trip position.
-- Upserted on each update; cleared when the trip ends.
-- ============================================================
create table public.driver_locations (
  driver_id uuid primary key references public.drivers(id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  updated_at timestamptz not null default now()
);

alter table public.driver_locations enable row level security;

-- Drivers write their own location.
create policy "Drivers upsert own location"
  on public.driver_locations for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Drivers update own location"
  on public.driver_locations for update
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

create policy "Drivers delete own location"
  on public.driver_locations for delete
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );

-- Parents can see the location of the driver assigned to their child.
create policy "Parents read driver location"
  on public.driver_locations for select
  to authenticated
  using (
    driver_id in (
      select driver_id from public.children
      where parent_id = auth.uid() and driver_id is not null
    )
  );

-- Drivers can read their own location too.
create policy "Drivers read own location"
  on public.driver_locations for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where user_id = auth.uid()
    )
  );
