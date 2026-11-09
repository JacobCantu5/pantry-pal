-- Allow starring Spoonacular recipes (external_id is "sp-<id>").
alter table public.saved_recipes drop constraint if exists saved_recipes_source_check;
alter table public.saved_recipes
  add constraint saved_recipes_source_check check (source in ('mealdb', 'spoonacular', 'custom'));
