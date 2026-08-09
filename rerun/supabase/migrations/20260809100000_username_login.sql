-- Username login: synthetic @users.rerun.local emails + public availability check

-- Auto-confirm only Rerun username accounts (do not affect other apps on this project)
create or replace function public.rerun_auto_confirm_username_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email like '%@users.rerun.local' then
    new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists rerun_auto_confirm_username_user on auth.users;
create trigger rerun_auto_confirm_username_user
  before insert on auth.users
  for each row
  execute function public.rerun_auto_confirm_username_user();

-- Boolean-only availability check for anonymous signup (no PII returned)
create or replace function public.rerun_is_username_available(p_username text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized text := lower(trim(p_username));
begin
  if normalized is null or normalized = '' then
    return false;
  end if;

  return not exists (
    select 1
    from public.rerun_profiles
    where username = normalized
  );
end;
$$;

revoke all on function public.rerun_is_username_available(text) from public;
grant execute on function public.rerun_is_username_available(text) to anon, authenticated;

-- Keep usernames lowercase at the database layer when set
create or replace function public.rerun_profiles_normalize_username()
returns trigger
language plpgsql
as $$
begin
  if new.username is not null then
    new.username := lower(trim(new.username));
  end if;
  return new;
end;
$$;

drop trigger if exists rerun_profiles_normalize_username on public.rerun_profiles;
create trigger rerun_profiles_normalize_username
  before insert or update of username on public.rerun_profiles
  for each row
  execute function public.rerun_profiles_normalize_username();
