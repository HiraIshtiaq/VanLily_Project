create table if not exists public.device_tokens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'android',
  updated_at timestamptz not null default now(),
  primary key (user_id, expo_push_token)
);

create unique index if not exists device_tokens_token_idx
  on public.device_tokens (expo_push_token);

alter table public.device_tokens enable row level security;

create policy "Users manage own device tokens"
  on public.device_tokens for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

alter table public.notifications
  add column if not exists push_sent_at timestamptz;

create extension if not exists pg_net;

create or replace function public.dispatch_push_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform net.http_post(
    url := 'https://ceyihuuksjpdedyszofy.supabase.co/functions/v1/send-push',
    body := jsonb_build_object('notification_id', new.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer sb_publishable_PJasVoxKbkZl2IDU7TguVw_CSsoaVni14',
      'apikey', 'sb_publishable_PJasVoxKbkZl2IDU7TguVw_CSsoaVni14'
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

drop trigger if exists notifications_push_dispatch
  on public.notifications;

create trigger notifications_push_dispatch
  after insert on public.notifications
  for each row
  execute function public.dispatch_push_notification();
