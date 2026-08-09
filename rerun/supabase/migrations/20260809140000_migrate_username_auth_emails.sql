-- After username login shipped, existing email/password accounts still used real
-- emails while the app authenticates as {username}@users.rerun.local.
-- Remap profile-backed email identities so username + password keeps working.
-- Also remove orphan probe accounts created during login diagnostics.

delete from auth.users
where email in (
  'probe_login_check@users.rerun.local',
  'm4tchalatt3@users.rerun.local'
)
and id not in (select id from public.rerun_profiles);

with targets as (
  select
    u.id,
    lower(trim(p.username)) || '@users.rerun.local' as synthetic_email,
    lower(trim(p.username)) as username
  from auth.users u
  join public.rerun_profiles p on p.id = u.id
  where p.username is not null
    and trim(p.username) <> ''
    and coalesce(u.raw_app_meta_data ->> 'provider', 'email') = 'email'
    and u.email is distinct from (lower(trim(p.username)) || '@users.rerun.local')
)
update auth.users u
set
  email = t.synthetic_email,
  email_confirmed_at = coalesce(u.email_confirmed_at, now()),
  raw_user_meta_data =
    coalesce(u.raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object(
      'email', t.synthetic_email,
      'username', t.username
    )
from targets t
where u.id = t.id;

with targets as (
  select
    u.id,
    lower(trim(p.username)) || '@users.rerun.local' as synthetic_email
  from auth.users u
  join public.rerun_profiles p on p.id = u.id
  where p.username is not null
    and trim(p.username) <> ''
)
update auth.identities i
set
  identity_data =
    coalesce(i.identity_data, '{}'::jsonb)
    || jsonb_build_object('email', t.synthetic_email),
  updated_at = now()
from targets t
where i.user_id = t.id
  and i.provider = 'email'
  and coalesce(i.identity_data ->> 'email', '') is distinct from t.synthetic_email;
