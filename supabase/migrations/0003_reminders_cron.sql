-- M4: schedule the daily-reminders Edge Function with pg_cron + pg_net.
-- Replace YOUR_CRON_SECRET with the same value you set as the function's CRON_SECRET,
-- then run in Supabase -> SQL Editor. (Do not commit the real secret.)

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Store the secret in Vault instead of in the job definition.
select vault.create_secret('YOUR_CRON_SECRET', 'reminders_cron_secret')
where not exists (select 1 from vault.secrets where name = 'reminders_cron_secret');

select cron.unschedule(jobid) from cron.job where jobname = 'daily-expiry-reminders';

-- 13:00 UTC daily (8am US Eastern / 1pm UK). Change the cron expression to suit you.
select cron.schedule(
  'daily-expiry-reminders',
  '0 13 * * *',
  $$
  select net.http_post(
    url := 'https://zzfancuwrgchxnnoupkb.supabase.co/functions/v1/daily-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := '{}'::jsonb
  );
  $$
);
