-- Shared cache of outside recipe API responses (not user data), so the free
-- Spoonacular allowance isn't spent repeating identical searches.
create table if not exists public.recipe_cache (
  key text primary key check (char_length(key) <= 500),
  data jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.recipe_cache enable row level security;

drop policy if exists "Recipe cache: signed-in read" on public.recipe_cache;
create policy "Recipe cache: signed-in read" on public.recipe_cache
  for select to authenticated using (true);

drop policy if exists "Recipe cache: signed-in write" on public.recipe_cache;
create policy "Recipe cache: signed-in write" on public.recipe_cache
  for insert to authenticated with check (true);

drop policy if exists "Recipe cache: signed-in refresh" on public.recipe_cache;
create policy "Recipe cache: signed-in refresh" on public.recipe_cache
  for update to authenticated using (true) with check (true);
