-- ============================================================
-- Peer CNIC visibility.
-- profiles stays owner-only; this security-definer function
-- returns CNIC fields ONLY when the caller is connected to the
-- target through a child transport assignment:
--   - caller is the parent of a child assigned to target's driver
--   - caller is a driver whose student belongs to target parent
-- ============================================================
create or replace function public.get_peer_cnic(target uuid)
returns table (
  cnic_number text,
  cnic_front_path text,
  cnic_back_path text
)
language sql
security definer
set search_path = public
stable
as $$
  select p.cnic_number, p.cnic_front_path, p.cnic_back_path
  from public.profiles p
  where p.id = target
    and (
      -- target operates a driver record serving one of my children
      p.id in (
        select d.user_id
        from public.drivers d
        join public.children c on c.driver_id = d.id
        where c.parent_id = auth.uid()
      )
      or
      -- target is the parent of one of my students
      p.id in (
        select c.parent_id
        from public.children c
        join public.drivers d on c.driver_id = d.id
        where d.user_id = auth.uid()
      )
    )
  limit 1;
$$;

revoke all on function public.get_peer_cnic(uuid) from public, anon;
grant execute on function public.get_peer_cnic(uuid) to authenticated;

-- ============================================================
-- Storage: allow a connected peer to READ (signed-url) the
-- other party's CNIC images in the private cnic-docs bucket.
-- Folder name = owner's auth uid.
-- ============================================================
create policy "Connected peers read CNIC documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cnic-docs'
    and exists (
      select 1
      from public.profiles p
      where p.id::text = (storage.foldername(name))[1]
        and (
          p.id in (
            select d.user_id
            from public.drivers d
            join public.children c on c.driver_id = d.id
            where c.parent_id = auth.uid()
          )
          or p.id in (
            select c.parent_id
            from public.children c
            join public.drivers d on c.driver_id = d.id
            where d.user_id = auth.uid()
          )
        )
    )
  );
