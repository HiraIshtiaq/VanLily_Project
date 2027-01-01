-- A role is chosen once. Users can neither change it later nor touch another
-- profile, whichever client they use.

create function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'A profile cannot be moved to another user'
      using errcode = '42501';
  end if;

  if old.role is not null and new.role is distinct from old.role then
    raise exception 'The account role cannot be changed'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_profile_role() from public, anon, authenticated;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

alter policy "Users can update own profile"
  on public.profiles
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Without this a parent could act as a driver by creating a driver record.
alter policy "Drivers can insert their own record"
  on public.drivers
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'Driver'
    )
  );
