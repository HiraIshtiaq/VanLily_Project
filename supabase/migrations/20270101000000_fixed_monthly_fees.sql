-- Fixed monthly fees: the agreed fee is stored on the child, and one Unpaid fee
-- record is created per assigned child per month (Asia/Karachi calendar).

alter table public.children
  add column monthly_fee numeric check (monthly_fee > 0);

alter table public.driver_change_requests
  add column monthly_fee numeric check (monthly_fee > 0);

-- Creates the month's fee for assigned children. Existing records are never
-- touched, so it is safe to run repeatedly.
create function public.generate_monthly_fees(
  for_date date default (now() at time zone 'Asia/Karachi')::date,
  only_child uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  month_label text := to_char(for_date, 'FMMonth YYYY');
  created integer;
begin
  insert into public.fees (
    parent_id, child_id, driver_id, child_name, school,
    month, amount, due_date, status
  )
  select
    c.parent_id, c.id, c.driver_id, c.name, c.school,
    month_label, c.monthly_fee, '10 ' || month_label, 'Unpaid'
  from public.children c
  where c.driver_id is not null
    and c.monthly_fee is not null
    and (only_child is null or c.id = only_child)
  on conflict (child_id, month) do nothing;

  get diagnostics created = row_count;
  return created;
end;
$$;

revoke all on function public.generate_monthly_fees(date, uuid)
  from public, anon, authenticated;

-- A child's fee can only come from a pending request that the driver accepts.
create function public.guard_child_monthly_fee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fee_given boolean;
  agreed numeric;
begin
  if tg_op = 'INSERT' then
    -- Upsert of an existing child: the update trigger handles it.
    if exists (select 1 from public.children where id = new.id) then
      return new;
    end if;
    fee_given := new.monthly_fee is not null;
    if new.driver_id is null and not fee_given then
      return new;
    end if;
  else
    fee_given := new.monthly_fee is distinct from old.monthly_fee;
    if new.driver_id is not distinct from old.driver_id and not fee_given then
      return new;
    end if;
    -- No driver, no agreed fee: the next driver needs a new one.
    if new.driver_id is null then
      new.monthly_fee := null;
      return new;
    end if;
  end if;

  -- Database administration (no signed-in user).
  if auth.uid() is null then
    return new;
  end if;

  if not exists (
    select 1 from public.drivers
    where id = new.driver_id and user_id = auth.uid()
  ) then
    raise exception 'Only the assigned driver can accept a monthly fee'
      using errcode = '42501';
  end if;

  select r.monthly_fee into agreed
  from (
    select tr.monthly_fee, tr.created_at
    from public.transport_requests tr
    where tr.status = 'Pending'
      and tr.driver_id = new.driver_id
      and tr.parent_id = new.parent_id
      and (
        tr.child_id = new.id
        or (tr.child_id is null and tr.child_name = new.name)
      )
    union all
    select cr.monthly_fee, cr.created_at
    from public.driver_change_requests cr
    where cr.status = 'Pending'
      and cr.new_driver_id = new.driver_id
      and cr.parent_id = new.parent_id
      and cr.child_id = new.id
  ) r
  where r.monthly_fee > 0
  order by (r.monthly_fee is not distinct from new.monthly_fee) desc,
    r.created_at desc
  limit 1;

  if agreed is null or (fee_given and agreed is distinct from new.monthly_fee) then
    raise exception 'A monthly fee must be agreed in a pending request first'
      using errcode = '23514';
  end if;

  new.monthly_fee := agreed;
  return new;
end;
$$;

create trigger children_guard_monthly_fee
  before insert or update on public.children
  for each row execute function public.guard_child_monthly_fee();

-- Bills the current month as soon as a fee is agreed. If this month already has
-- a record it stays with its driver; only a still-unpaid fee of the same driver
-- follows an explicitly changed amount.
create function public.apply_child_monthly_fee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.driver_id is null or new.monthly_fee is null then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    if new.driver_id is not distinct from old.driver_id
      and new.monthly_fee is not distinct from old.monthly_fee then
      return null;
    end if;

    update public.fees
    set amount = new.monthly_fee
    where child_id = new.id
      and driver_id = new.driver_id
      and month = to_char(now() at time zone 'Asia/Karachi', 'FMMonth YYYY')
      and status in ('Unpaid', 'Pending');
  end if;

  perform public.generate_monthly_fees(only_child => new.id);
  return null;
end;
$$;

create trigger children_apply_monthly_fee
  after insert or update on public.children
  for each row execute function public.apply_child_monthly_fee();

-- Parents may only submit a payment. Paid records keep their payment details.
create function public.guard_fee_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if exists (
    select 1 from public.drivers
    where id = old.driver_id and user_id = auth.uid()
  ) then
    if old.status = 'Paid' then
      new.parent_id := old.parent_id;
      new.child_id := old.child_id;
      new.driver_id := old.driver_id;
      new.month := old.month;
      new.amount := old.amount;
      new.due_date := old.due_date;
      new.status := old.status;
      new.paid_date := old.paid_date;
    end if;
    return new;
  end if;

  if (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status')
    or old.status not in ('Unpaid', 'Pending')
    or new.status <> 'Pending Confirmation' then
    raise exception 'Parents can only submit a fee payment for confirmation'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger fees_guard_update
  before update on public.fees
  for each row execute function public.guard_fee_update();

-- The proposed fee cannot be swapped after the request was sent.
create function public.guard_requested_fee()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null
    and new.monthly_fee is distinct from old.monthly_fee then
    raise exception 'The fee of a sent request cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger transport_requests_guard_fee
  before update on public.transport_requests
  for each row execute function public.guard_requested_fee();

create trigger driver_change_requests_guard_fee
  before update on public.driver_change_requests
  for each row execute function public.guard_requested_fee();

revoke all on function public.guard_child_monthly_fee() from public, anon, authenticated;
revoke all on function public.apply_child_monthly_fee() from public, anon, authenticated;
revoke all on function public.guard_fee_update() from public, anon, authenticated;
revoke all on function public.guard_requested_fee() from public, anon, authenticated;

drop policy "Drivers insert fees for their students" on public.fees;

create policy "Drivers insert fees for their students"
  on public.fees for insert
  to authenticated
  with check (
    status = 'Unpaid'
    and exists (
      select 1
      from public.children c
      join public.drivers d on d.id = c.driver_id
      where c.id = fees.child_id
        and c.parent_id = fees.parent_id
        and c.driver_id = fees.driver_id
        and d.user_id = auth.uid()
    )
  );

drop policy "Parents create change requests" on public.driver_change_requests;

create policy "Parents create change requests"
  on public.driver_change_requests for insert
  to authenticated
  with check (
    parent_id = auth.uid()
    and monthly_fee > 0
    and school_id is not null
    and exists (
      select 1
      from public.driver_schools ds
      where ds.driver_id = driver_change_requests.new_driver_id
        and ds.school_id = driver_change_requests.school_id
    )
  );

-- Existing children: take the fee from the request their driver accepted. This
-- also creates the current month's missing fee.
update public.children c
set monthly_fee = (
  select tr.monthly_fee
  from public.transport_requests tr
  where tr.status = 'Accepted'
    and tr.monthly_fee > 0
    and tr.driver_id = c.driver_id
    and tr.parent_id = c.parent_id
    and (
      tr.child_id = c.id
      or (tr.child_id is null and tr.child_name = c.name)
    )
  order by tr.created_at desc
  limit 1
)
where c.driver_id is not null;

-- 00:05 in Pakistan (19:05 UTC). Daily, so a missed run repairs itself.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'generate-monthly-fees',
  '5 19 * * *',
  'select public.generate_monthly_fees()'
);
