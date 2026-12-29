alter table public.device_tokens
  drop constraint if exists device_tokens_pkey;

alter table public.device_tokens
  drop constraint if exists device_tokens_user_id_expo_push_token_key;

drop index if exists public.device_tokens_token_idx;

alter table public.device_tokens
  add primary key (expo_push_token);

create or replace function public.register_device_token(
  token text,
  platform text default 'android'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.device_tokens where expo_push_token = token;
  insert into public.device_tokens (user_id, expo_push_token, platform, updated_at)
  values (auth.uid(), token, coalesce(platform, 'android'), now());
end;
$$;

revoke all on function public.register_device_token(text, text) from public, anon;
grant execute on function public.register_device_token(text, text) to authenticated;

create or replace function public.unregister_device_token(token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.device_tokens
  where expo_push_token = token
    and user_id = auth.uid();
end;
$$;

revoke all on function public.unregister_device_token(text) from public, anon;
grant execute on function public.unregister_device_token(text) to authenticated;
