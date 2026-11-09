-- M3: pantry items + quick-add shelf-life defaults.
-- Run once in Supabase dashboard -> SQL Editor -> New query -> Run.

-- ---------- Items ----------
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text,
  quantity numeric not null default 1 check (quantity > 0),
  unit text,
  location text not null default 'fridge' check (location in ('fridge', 'freezer', 'pantry')),
  expires_on date,
  status text not null default 'active' check (status in ('active', 'used', 'tossed')),
  added_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists items_user_active_idx
  on public.items (user_id, expires_on)
  where status = 'active';

alter table public.items enable row level security;

drop policy if exists "Items: read own" on public.items;
create policy "Items: read own" on public.items
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Items: insert own" on public.items;
create policy "Items: insert own" on public.items
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Items: update own" on public.items;
create policy "Items: update own" on public.items
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Items: delete own" on public.items;
create policy "Items: delete own" on public.items
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- Quick-add defaults (shared, read-only for users) ----------
create table if not exists public.shelf_life_defaults (
  id serial primary key,
  name text not null unique,
  icon text not null,
  category text not null,
  location text not null check (location in ('fridge', 'freezer', 'pantry')),
  days integer not null check (days > 0),
  sort_order integer not null default 0
);

alter table public.shelf_life_defaults enable row level security;

drop policy if exists "Defaults: readable by signed-in users" on public.shelf_life_defaults;
create policy "Defaults: readable by signed-in users" on public.shelf_life_defaults
  for select to authenticated using (true);

insert into public.shelf_life_defaults (name, icon, category, location, days, sort_order) values
  ('Milk',          'milk',        'Dairy',   'fridge',  7,   1),
  ('Eggs',          'egg',         'Dairy',   'fridge',  21,  2),
  ('Chicken',       'drumstick',   'Meat',    'fridge',  2,   3),
  ('Ground beef',   'beef',        'Meat',    'fridge',  2,   4),
  ('Salmon',        'fish',        'Seafood', 'fridge',  2,   5),
  ('Lettuce',       'salad',       'Produce', 'fridge',  7,   6),
  ('Carrots',       'carrot',      'Produce', 'fridge',  21,  7),
  ('Berries',       'cherry',      'Produce', 'fridge',  4,   8),
  ('Apples',        'apple',       'Produce', 'fridge',  30,  9),
  ('Bananas',       'banana',      'Produce', 'pantry',  5,   10),
  ('Lemons',        'citrus',      'Produce', 'fridge',  21,  11),
  ('Grapes',        'grape',       'Produce', 'fridge',  7,   12),
  ('Bread',         'croissant',   'Bakery',  'pantry',  5,   13),
  ('Leftovers',     'soup',        'Meals',   'fridge',  4,   14),
  ('Ice cream',     'ice-cream',   'Frozen',  'freezer', 60,  15),
  ('Rice',          'wheat',       'Grains',  'pantry',  365, 16)
on conflict (name) do nothing;
