-- M8: Web Push subscriptions (one row per device/browser) + per-user push preference.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Push: read own" on public.push_subscriptions;
create policy "Push: read own" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Push: insert own" on public.push_subscriptions;
create policy "Push: insert own" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Push: update own" on public.push_subscriptions;
create policy "Push: update own" on public.push_subscriptions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Push: delete own" on public.push_subscriptions;
create policy "Push: delete own" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.profiles add column if not exists reminder_push boolean not null default true;
