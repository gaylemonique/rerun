-- Allow authenticated users to change their username and keep auth login in sync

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

  new_email := normalized || '@users.rerun.local';

  if exists (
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
    email = new_email,
    email_confirmed_at = coalesce(email_confirmed_at, now()),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
      || jsonb_build_object('username', normalized),
    updated_at = now()
  where id = uid;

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

  return normalized;
end;
$$;

revoke all on function public.rerun_change_username(text) from public;
grant execute on function public.rerun_change_username(text) to authenticated;
