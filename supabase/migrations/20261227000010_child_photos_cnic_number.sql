-- ============================================================
-- Child profile pictures + CNIC simplification.
-- children.avatar_url stores the STORAGE PATH (private bucket,
-- accessed via signed URLs — never a public URL).
-- ============================================================
alter table public.children
  add column if not exists avatar_url text;

-- Private bucket for child photos.
-- Path layout: {parent_uid}/{child_id}/photo.jpg
--   foldername(name)[1] = parent uid   (owner write/read)
--   foldername(name)[2] = child id     (assigned-driver read)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('child-photos', 'child-photos', false)
on conflict (id) do nothing;

-- Parent (folder owner) can read/write/delete their children's photos.
create policy "Parents manage own child photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'child-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Parents update own child photos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'child-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Parents delete own child photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'child-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Parents read own child photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'child-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- The driver assigned to that child can view (signed-url) the photo.
create policy "Assigned drivers read child photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'child-photos'
    and exists (
      select 1
      from public.children c
      join public.drivers d on c.driver_id = d.id
      where c.id::text = (storage.foldername(objects.name))[2]
        and d.user_id = auth.uid()
    )
  );

-- ============================================================
-- CNIC pictures are being removed from the UI. Tighten the peer
-- function to return ONLY the CNIC number (paths stay in the
-- table for future use but are no longer exposed).
-- ============================================================
drop function public.get_peer_cnic(uuid);

create function public.get_peer_cnic(target uuid)
returns table (cnic_number text)
language sql
security definer
set search_path = public
stable
as $$
  select p.cnic_number
  from public.profiles p
  where p.id = target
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
  limit 1;
$$;

revoke all on function public.get_peer_cnic(uuid) from public, anon;
grant execute on function public.get_peer_cnic(uuid) to authenticated;
