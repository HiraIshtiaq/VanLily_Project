alter table public.notifications
  add column if not exists sender_id uuid references public.profiles(id) on delete set null;

alter table public.notifications
  alter column sender_id set default auth.uid();

drop policy if exists "Authenticated users create notifications"
  on public.notifications;

create policy "Users create notifications as themselves"
  on public.notifications for insert
  to authenticated
  with check (sender_id = auth.uid());

create policy "Parents update broadcast notifications"
  on public.notifications for update
  to authenticated
  using (
    recipient_id is null
    and recipient_role = 'parent'
    and (select role from public.profiles where id = auth.uid()) = 'Parent'
  );
