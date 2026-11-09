-- Saved recipes: starred TheMealDB recipes (snapshot) + your own written/found recipes.

create table if not exists public.saved_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source text not null default 'custom' check (source in ('mealdb', 'custom')),
  external_id text, -- TheMealDB idMeal when source = 'mealdb'
  title text not null check (char_length(title) between 1 and 120),
  image_url text,
  source_url text,
  area text,
  category text,
  minutes integer check (minutes is null or minutes between 1 and 2880),
  servings integer check (servings is null or servings between 1 and 100),
  tier text check (tier is null or tier in ('basic', 'medium', 'difficult')),
  ingredients jsonb not null default '[]'::jsonb, -- [{ "name": "...", "measure": "..." }]
  instructions text check (instructions is null or char_length(instructions) <= 20000),
  notes text check (notes is null or char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists saved_recipes_user_external_uidx
  on public.saved_recipes (user_id, external_id) where external_id is not null;
create index if not exists saved_recipes_user_idx on public.saved_recipes (user_id, created_at desc);

alter table public.saved_recipes enable row level security;

drop policy if exists "Saved: read own" on public.saved_recipes;
create policy "Saved: read own" on public.saved_recipes
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Saved: insert own" on public.saved_recipes;
create policy "Saved: insert own" on public.saved_recipes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Saved: update own" on public.saved_recipes;
create policy "Saved: update own" on public.saved_recipes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Saved: delete own" on public.saved_recipes;
create policy "Saved: delete own" on public.saved_recipes
  for delete to authenticated using ((select auth.uid()) = user_id);

drop trigger if exists saved_recipes_touch_updated_at on public.saved_recipes;
create trigger saved_recipes_touch_updated_at
  before update on public.saved_recipes
  for each row execute function public.touch_updated_at();
