-- M5: shopping list with realtime sync.

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  quantity numeric not null default 1 check (quantity > 0),
  unit text,
  checked boolean not null default false,
  created_at timestamptz not null default now(),
  checked_at timestamptz
);

create index if not exists shopping_items_user_idx on public.shopping_items (user_id, checked, created_at);

alter table public.shopping_items enable row level security;

drop policy if exists "Shopping: read own" on public.shopping_items;
create policy "Shopping: read own" on public.shopping_items
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Shopping: insert own" on public.shopping_items;
create policy "Shopping: insert own" on public.shopping_items
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Shopping: update own" on public.shopping_items;
create policy "Shopping: update own" on public.shopping_items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Shopping: delete own" on public.shopping_items;
create policy "Shopping: delete own" on public.shopping_items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Realtime: broadcast row changes (RLS still decides who receives them).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shopping_items'
  ) then
    alter publication supabase_realtime add table public.shopping_items;
  end if;
end $$;
