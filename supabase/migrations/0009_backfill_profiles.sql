-- Backfill profiles for users who signed up before the on_auth_user_created trigger existed,
-- and let a signed-in user create their own profile row if it's ever missing.
insert into public.profiles (id, display_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

drop policy if exists "Profiles: insert own" on public.profiles;
create policy "Profiles: insert own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
