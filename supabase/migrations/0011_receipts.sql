-- M12: scanned grocery receipts (for spending tracking). Photos are never stored, only the parsed lines.
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  store text check (char_length(store) <= 80),
  purchased_on date not null default current_date,
  total numeric(10, 2) check (total >= 0),
  item_count integer not null default 0,
  -- [{ name, price, quantity, food }]
  items jsonb not null default '[]'::jsonb,
  source text not null default 'gemini' check (source in ('gemini', 'device')),
  created_at timestamptz not null default now()
);

create index if not exists receipts_user_date_idx on public.receipts (user_id, purchased_on desc);

alter table public.receipts enable row level security;

drop policy if exists "Receipts: read own" on public.receipts;
create policy "Receipts: read own" on public.receipts
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Receipts: insert own" on public.receipts;
create policy "Receipts: insert own" on public.receipts
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Receipts: delete own" on public.receipts;
create policy "Receipts: delete own" on public.receipts
  for delete to authenticated using ((select auth.uid()) = user_id);
