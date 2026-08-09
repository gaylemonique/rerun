-- Preserve Google (and other OAuth) emails when changing username.
-- Only rewrite auth.users email / email identity for username-password accounts.

create or replace function public.rerun_change_username(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  normalized text := lower(trim(p_username));
  new_email text;
  current_username text;
  current_email text;
  uses_username_password boolean := false;
begin
  if uid is null then
    raise exception 'Not authenticated' using errcode = 'P0001';
  end if;

  if normalized is null or normalized = '' then
    raise exception 'Choose a username.' using errcode = 'P0001';
  end if;

  if char_length(normalized) > 30 then
    raise exception 'Username must be 30 characters or fewer.' using errcode = 'P0001';
  end if;

  if normalized !~ '^[a-z0-9._]+$' then
    raise exception 'Username can only use letters, numbers, dots, and underscores.' using errcode = 'P0001';
  end if;

  select username into current_username
  from public.rerun_profiles
  where id = uid;

  if current_username is not null and current_username = normalized then
    return normalized;
  end if;

  if exists (
    select 1
    from public.rerun_profiles
    where username = normalized
      and id is distinct from uid
  ) then
    raise exception 'That username is already taken.' using errcode = 'P0001';
  end if;

  select email into current_email
  from auth.users
  where id = uid;

  uses_username_password :=
    coalesce(current_email, '') like '%@users.rerun.local';

  new_email := normalized || '@users.rerun.local';

  if uses_username_password and exists (
    select 1
    from auth.users
    where email = new_email
      and id is distinct from uid
  ) then
    raise exception 'That username is already taken.' using errcode = 'P0001';
  end if;

  insert into public.rerun_profiles (id, username)
  values (uid, normalized)
  on conflict (id) do update
    set username = excluded.username,
        updated_at = now();

  update auth.users
  set
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
      || jsonb_build_object('username', normalized),
    email = case when uses_username_password then new_email else email end,
    email_confirmed_at = case
      when uses_username_password then coalesce(email_confirmed_at, now())
      else email_confirmed_at
    end,
    updated_at = now()
  where id = uid;

  if uses_username_password then
    update auth.identities
    set
      provider_id = new_email,
      identity_data = coalesce(identity_data, '{}'::jsonb)
        || jsonb_build_object(
          'email', new_email,
          'email_verified', true,
          'sub', user_id::text
        ),
      email = new_email,
      updated_at = now()
    where user_id = uid
      and provider = 'email';
  end if;

  return normalized;
end;
$$;
