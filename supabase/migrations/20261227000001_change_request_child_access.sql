-- Allow the NEW driver in a driver_change_request to see the child
-- and update the assignment when they accept the request.

create policy "Drivers read children via change requests"
  on public.children for select
  to authenticated
  using (
    exists (
      select 1
      from public.driver_change_requests dcr
      join public.drivers d on d.id = dcr.new_driver_id
      where dcr.child_id = children.id
        and d.user_id = auth.uid()
        and dcr.status in ('Pending', 'Accepted')
    )
  );

create policy "Drivers update children via change requests"
  on public.children for update
  to authenticated
  using (
    exists (
      select 1
      from public.driver_change_requests dcr
      join public.drivers d on d.id = dcr.new_driver_id
      where dcr.child_id = children.id
        and d.user_id = auth.uid()
        and dcr.status in ('Pending', 'Accepted')
    )
  );
