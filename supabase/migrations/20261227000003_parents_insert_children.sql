-- Allow parents to add their own children directly.
create policy "Parents insert own children"
  on public.children for insert
  with check (parent_id = auth.uid());
