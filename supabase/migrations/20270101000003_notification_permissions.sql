-- Every inserted notification is pushed to the recipient's phone, so the insert
-- rule decides who can reach whom. Broadcasts (no recipient) are no longer
-- possible for app users.

create function public.can_notify(
  recipient uuid,
  recipient_as text,
  ntype text,
  related text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case recipient_as
    -- A driver writes to a parent.
    when 'parent' then exists (
      select 1 from public.drivers d
      where d.user_id = auth.uid()
        and (
          -- of a currently assigned child
          exists (
            select 1 from public.children c
            where c.driver_id = d.id and c.parent_id = recipient
          )
          -- waiting for an answer, about a route change
          or (ntype = 'school' and exists (
            select 1 from public.transport_requests r
            where r.driver_id = d.id and r.parent_id = recipient
              and r.status = 'Pending'
          ))
          -- to answer a request, once
          or (
            (
              (ntype = 'transport' and exists (
                select 1 from public.transport_requests r
                where r.id::text = related and r.driver_id = d.id
                  and r.parent_id = recipient
                  and r.status in ('Accepted', 'Rejected')
              ))
              or (ntype = 'driver_change' and exists (
                select 1 from public.driver_change_requests r
                where r.id::text = related and r.new_driver_id = d.id
                  and r.parent_id = recipient
                  and r.status in ('Accepted', 'Rejected')
              ))
            )
            and not exists (
              select 1 from public.notifications n
              where n.sender_id = auth.uid() and n.recipient_id = recipient
                and n.type = ntype and n.related_id = related
            )
          )
        )
    )
    -- A parent writes to a driver.
    when 'driver' then exists (
      select 1 from public.drivers d
      where d.user_id = recipient
        and (
          exists (
            select 1 from public.children c
            where c.driver_id = d.id and c.parent_id = auth.uid()
          )
          -- to announce a new request, once
          or (
            (
              (ntype = 'transport' and exists (
                select 1 from public.transport_requests r
                where r.id::text = related and r.driver_id = d.id
                  and r.parent_id = auth.uid() and r.status = 'Pending'
              ))
              or (ntype = 'driver_change' and exists (
                select 1 from public.driver_change_requests r
                where r.id::text = related and r.new_driver_id = d.id
                  and r.parent_id = auth.uid() and r.status = 'Pending'
              ))
            )
            and not exists (
              select 1 from public.notifications n
              where n.sender_id = auth.uid() and n.recipient_id = recipient
                and n.type = ntype and n.related_id = related
            )
          )
        )
    )
    else false
  end;
$$;

revoke all on function public.can_notify(uuid, text, text, text) from public, anon;
grant execute on function public.can_notify(uuid, text, text, text) to authenticated;

alter policy "Users create notifications as themselves"
  on public.notifications
  with check (
    sender_id = (select auth.uid())
    and recipient_id is not null
    and public.can_notify(recipient_id, recipient_role, type, related_id)
  );

-- Recipients can only mark a notification as read, not rewrite it.
revoke update on public.notifications from anon, authenticated;
grant update (is_read) on public.notifications to authenticated;
