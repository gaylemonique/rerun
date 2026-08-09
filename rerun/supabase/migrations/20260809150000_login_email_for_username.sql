-- Resolve auth email for username/password login (supports real emails and
-- legacy @users.rerun.local accounts). Returns null when the username is unknown.

create or replace function public.rerun_login_email_for_username(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized text := lower(trim(p_username));
  found_email text;
begin
  if normalized is null or normalized = '' then
    return null;
  end if;

  if normalized !~ '^[a-z0-9._]+$' or char_length(normalized) > 30 then
    return null;
  end if;

  select u.email into found_email
  from public.rerun_profiles p
  join auth.users u on u.id = p.id
  where p.username = normalized
  limit 1;

  return found_email;
end;
$$;

revoke all on function public.rerun_login_email_for_username(text) from public;
grant execute on function public.rerun_login_email_for_username(text) to anon, authenticated;

comment on function public.rerun_login_email_for_username(text) is
  'Maps a public username to its auth email for password sign-in. Used only by the login client.';
