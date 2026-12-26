-- One fee record per child per month, so accepting a student or
-- submitting payment can safely upsert instead of duplicating.
create unique index fees_child_id_month_key
  on public.fees(child_id, month);
