-- The functions gateway requires a JWT, not the new sb_publishable_
-- key format. Use the project's legacy anon JWT (public-equivalent —
-- it identifies the project, grants no privileges beyond anon) for
-- the trigger -> Edge Function call.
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
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNleWlodXVrc2pwZGVkeXN6b2Z5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MDUxMzYsImV4cCI6MjExMzE4MTEzNn0.6Ymd190DK48XcS0OfnCDKNn7_tm2Kfsf5FhyBetA5f4',
      'apikey', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNleWlodXVrc2pwZGVkeXN6b2Z5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2MDUxMzYsImV4cCI6MjExMzE4MTEzNn0.6Ymd190DK48XcS0OfnCDKNn7_tm2Kfsf5FhyBetA5f4'
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;
