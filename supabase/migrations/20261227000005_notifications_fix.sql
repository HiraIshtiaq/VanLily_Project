-- Notification fixes:
-- 1. Track who created each notification (sender_id) so inserts can be
--    restricted to "you may only send as yourself" instead of the
--    previous unrestricted "any authenticated insert".
-- 2. Let parents mark broadcast notifications (recipient_id is null,
--    role 'parent') as read — previously only targeted recipients
--    could update, so broadcast rows stayed unread forever.

alter table public.notifications
  add column if not exists sender_id uuid references public.profiles(id) on delete set null;

-- Replace the unrestricted insert policy with one that requires the
-- sender to be the authenticated user. The column default fills
-- sender_id = auth.uid() when the app does not send it explicitly.
alter table public.notifications
  alter column sender_id set default auth.uid();

drop policy if exists "Authenticated users create notifications"
  on public.notifications;

create policy "Users create notifications as themselves"
  on public.notifications for insert
  to authenticated
  with check (sender_id = auth.uid());

-- Parents can mark broadcast parent notifications as read.
create policy "Parents update broadcast notifications"
  on public.notifications for update
  to authenticated
  using (
    recipient_id is null
    and recipient_role = 'parent'
    and (select role from public.profiles where id = auth.uid()) = 'Parent'
  );
