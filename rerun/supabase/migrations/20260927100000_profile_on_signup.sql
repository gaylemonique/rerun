-- Give every new account a profile row with a username the moment it is created,
-- so it can be found in user search even if sign-in or onboarding never finishes.
-- Email signups keep the username they picked; Google signups get one derived
-- from their email, which they can change during onboarding.

create or replace function public.rerun_pick_username(p_user_id uuid, p_email text, p_wanted text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted text := lower(trim(coalesce(p_wanted, '')));
  base text;
  candidate text;
  n integer := 1;
begin
  if wanted ~ '^[a-z0-9._]{1,30}$' and not exists (
    select 1 from public.rerun_profiles where username = wanted and id <> p_user_id
  ) then
    return wanted;
  end if;

  base := left(regexp_replace(lower(split_part(coalesce(p_email, ''), '@', 1)), '[^a-z0-9._]', '', 'g'), 30);
  if base = '' then
    base := 'user';
  end if;

  candidate := base;
  while exists (
    select 1 from public.rerun_profiles where username = candidate and id <> p_user_id
  ) loop
    n := n + 1;
    candidate := left(base, 30 - char_length(n::text)) || n::text;
  end loop;

  return candidate;
end;
$$;

revoke all on function public.rerun_pick_username(uuid, text, text) from public, anon, authenticated;

create or replace function public.rerun_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  display text := nullif(left(trim(coalesce(meta->>'full_name', meta->>'name', '')), 50), '');
begin
  insert into public.rerun_profiles (id, username, display_name)
  values (
    new.id,
    public.rerun_pick_username(new.id, new.email, meta->>'username'),
    display
  )
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Never block a signup over the profile row; onboarding can still create it.
  return new;
end;
$$;

drop trigger if exists rerun_create_profile_for_new_user on auth.users;
create trigger rerun_create_profile_for_new_user
  after insert on auth.users
  for each row
  execute function public.rerun_create_profile_for_new_user();

-- Backfill accounts that were created without a profile row.
do $$
declare
  u record;
  meta jsonb;
begin
  for u in
    select au.id, au.email, au.raw_user_meta_data
    from auth.users au
    left join public.rerun_profiles p on p.id = au.id
    where p.id is null
    order by au.created_at
  loop
    meta := coalesce(u.raw_user_meta_data, '{}'::jsonb);
    insert into public.rerun_profiles (id, username, display_name)
    values (
      u.id,
      public.rerun_pick_username(u.id, u.email, meta->>'username'),
      nullif(left(trim(coalesce(meta->>'full_name', meta->>'name', '')), 50), '')
    )
    on conflict (id) do nothing;
  end loop;
end;
$$;
