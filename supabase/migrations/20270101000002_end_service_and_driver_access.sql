-- Only the currently assigned driver (children.driver_id) can reach a child.
-- Accepting a request and ending a service go through functions that check the
-- caller, so drivers need no access to a child before or after the assignment.

-- A child can never be moved to another parent by an app user.
create function public.guard_child_parent()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and new.parent_id is distinct from old.parent_id then
    raise exception 'A child cannot be moved to another parent'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger children_guard_parent
  before update on public.children
  for each row execute function public.guard_child_parent();

-- Requests are the parent's consent: who and what they are about is fixed, and
-- an answered request cannot be reopened. Replaces the fee-only check.
create or replace function public.guard_requested_fee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  request_driver uuid;
  is_driver boolean;
begin
  if auth.uid() is null then
    return new;
  end if;

  if (to_jsonb(new) - 'status' - 'school')
    is distinct from (to_jsonb(old) - 'status' - 'school') then
    raise exception 'The details of a sent request cannot be changed'
      using errcode = '42501';
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  request_driver := coalesce(
    to_jsonb(old) ->> 'driver_id',
    to_jsonb(old) ->> 'new_driver_id'
  )::uuid;

  is_driver := exists (
    select 1 from public.drivers
    where id = request_driver and user_id = auth.uid()
  );

  if old.status <> 'Pending'
    or not (
      (is_driver and new.status in ('Accepted', 'Rejected'))
      or (old.parent_id = auth.uid() and new.status = 'Cancelled')
    ) then
    raise exception 'This request can no longer be changed that way'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_child_parent() from public, anon, authenticated;
revoke all on function public.guard_requested_fee() from public, anon, authenticated;

-- Drivers reached children through old and pending change requests.
drop policy "Drivers read children via change requests" on public.children;
drop policy "Drivers update children via change requests" on public.children;

-- Deleting a child would also erase its fees and journeys. The app never
-- does this; ending the service replaces it.
drop policy "Drivers delete assigned children" on public.children;

-- Accepted requests contain the address and phone number, so they follow the
-- assignment as well.
alter policy "Drivers read requests to them"
  on public.transport_requests
  using (
    driver_id in (
      select id from public.drivers where user_id = (select auth.uid())
    )
    and (
      status in ('Pending', 'Rejected')
      or exists (
        select 1 from public.children c
        where c.driver_id = transport_requests.driver_id
          and c.parent_id = transport_requests.parent_id
          and (
            c.id = transport_requests.child_id
            or (
              transport_requests.child_id is null
              and c.name = transport_requests.child_name
            )
          )
      )
    )
  );

alter policy "New drivers read change requests"
  on public.driver_change_requests
  using (
    new_driver_id in (
      select id from public.drivers where user_id = (select auth.uid())
    )
    and (
      status in ('Pending', 'Rejected')
      or exists (
        select 1 from public.children c
        where c.id = driver_change_requests.child_id
          and c.driver_id = driver_change_requests.new_driver_id
      )
    )
  );

-- Journeys may only be written for a currently assigned child.
alter policy "Drivers update own student journeys"
  on public.journeys
  with check (
    driver_id in (
      select id from public.drivers where user_id = (select auth.uid())
    )
    and child_id in (
      select c.id
      from public.children c
      join public.drivers d on d.id = c.driver_id
      where d.user_id = (select auth.uid())
    )
  );

-- Accepts a pending request in one step: assigns the child with the agreed fee
-- and marks the request. kind is 'transport' or 'driver_change'.
create function public.accept_student_request(request_id uuid, kind text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  req record;
  child public.children%rowtype;
  target_child uuid;
  target_school uuid;
  previous_user uuid;
begin
  if kind = 'transport' then
    select r.*, r.driver_id as to_driver into req
    from public.transport_requests r where r.id = request_id for update;
  elsif kind = 'driver_change' then
    select r.*, r.new_driver_id as to_driver into req
    from public.driver_change_requests r where r.id = request_id for update;
  else
    raise exception 'Unknown request type' using errcode = '22023';
  end if;

  if req.id is null or not exists (
    select 1 from public.drivers
    where id = req.to_driver and user_id = auth.uid()
  ) then
    raise exception 'Request not found' using errcode = '42501';
  end if;

  if req.status <> 'Pending' then
    raise exception 'This request was already answered' using errcode = '23514';
  end if;

  if req.monthly_fee is null or req.monthly_fee <= 0 then
    raise exception 'The request has no monthly fee' using errcode = '23514';
  end if;

  target_school := coalesce(req.school_id, (
    select s.id
    from public.schools s
    join public.driver_schools ds on ds.school_id = s.id
    where ds.driver_id = req.to_driver and s.name = req.school
  ));

  if req.child_id is null then
    insert into public.children (
      parent_id, driver_id, name, class_name, school, school_id, status,
      pickup_time, arrival_time, home_address, pickup_location, instructions,
      parent_name, parent_email, parent_phone, monthly_fee
    )
    values (
      req.parent_id, req.to_driver, req.child_name, req.class_name, req.school,
      target_school, 'Assigned', req.pickup_time, req.drop_time,
      req.home_address, req.pickup_location, req.instructions,
      req.parent_name, req.parent_email, req.parent_phone, req.monthly_fee
    )
    returning id into target_child;
  else
    -- The child must belong to the parent who sent the request.
    select * into child from public.children
    where id = req.child_id and parent_id = req.parent_id
    for update;

    if child.id is null then
      raise exception 'Child not found' using errcode = '42501';
    end if;

    update public.children
    set driver_id = req.to_driver,
        name = req.child_name,
        class_name = req.class_name,
        school = req.school,
        school_id = target_school,
        status = 'Assigned',
        home_distance = '',
        home_minutes = '',
        school_distance = '',
        school_minutes = '',
        last_updated = '',
        pickup_time = req.pickup_time,
        arrival_time = req.drop_time,
        home_address = req.home_address,
        pickup_location = req.pickup_location,
        instructions = req.instructions,
        parent_name = req.parent_name,
        parent_email = req.parent_email,
        parent_phone = req.parent_phone,
        monthly_fee = req.monthly_fee
    where id = child.id;

    target_child := child.id;

    if child.driver_id is distinct from req.to_driver then
      select user_id into previous_user
      from public.drivers where id = child.driver_id;

      if previous_user is not null then
        insert into public.notifications (
          recipient_id, recipient_role, title, message, type
        )
        values (
          previous_user, 'driver', 'Student Moved to Another Driver',
          child.name || ' is no longer assigned to your van.', 'service'
        );
      end if;
    end if;
  end if;

  if kind = 'transport' then
    update public.transport_requests set status = 'Accepted' where id = req.id;
  else
    update public.driver_change_requests set status = 'Accepted' where id = req.id;
  end if;

  return target_child;
end;
$$;

-- Ends the service. The child, its fees and its journeys stay; without a driver
-- there is no fee generation and no driver access.
create function public.end_transport_service(target_child uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  child public.children%rowtype;
  van_driver public.drivers%rowtype;
  by_parent boolean;
begin
  select * into child from public.children where id = target_child for update;
  select * into van_driver from public.drivers where id = child.driver_id;
  by_parent := coalesce(child.parent_id = auth.uid(), false);

  if van_driver.id is null
    or not (by_parent or coalesce(van_driver.user_id = auth.uid(), false)) then
    raise exception 'No active service found for this child'
      using errcode = '42501';
  end if;

  if exists (
    select 1 from public.journeys
    where child_id = child.id
      and journey_date = (now() at time zone 'Asia/Karachi')::date
      and stage not in ('scheduled', 'arrived_school', 'arrived_home')
  ) then
    raise exception 'JOURNEY_ACTIVE' using errcode = '23514';
  end if;

  update public.children
  set driver_id = null, status = 'Service Ended'
  where id = child.id;

  if by_parent then
    -- Otherwise a driver could still accept and restart the service.
    update public.transport_requests set status = 'Cancelled'
    where parent_id = child.parent_id and child_id = child.id
      and status = 'Pending';
    update public.driver_change_requests set status = 'Cancelled'
    where parent_id = child.parent_id and child_id = child.id
      and status = 'Pending';

    if van_driver.user_id is not null then
      insert into public.notifications (
        recipient_id, recipient_role, title, message, type
      )
      values (
        van_driver.user_id, 'driver', 'Transport Service Ended',
        'The parent ended the van service for ' || child.name || '.', 'service'
      );
    end if;
  else
    insert into public.notifications (
      recipient_id, recipient_role, title, message, type
    )
    values (
      child.parent_id, 'parent', 'Transport Service Ended',
      van_driver.name || ' ended the van service for ' || child.name
        || '. Use Find Drivers to choose another driver.', 'service'
    );
  end if;
end;
$$;

revoke all on function public.accept_student_request(uuid, text) from public, anon;
revoke all on function public.end_transport_service(uuid) from public, anon;
grant execute on function public.accept_student_request(uuid, text) to authenticated;
grant execute on function public.end_transport_service(uuid) to authenticated;
