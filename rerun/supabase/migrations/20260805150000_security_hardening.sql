-- Security hardening: remove duplicated PII, enforce review length, require email verification

-- Stop auto-confirming signups (users must verify email via Supabase Auth)
drop trigger if exists rerun_auto_confirm_user on auth.users;
drop function if exists public.rerun_auto_confirm_user();

-- Email belongs in auth.users only; profiles exposed to other users must not include it
alter table public.rerun_profiles drop column if exists email;

-- Cap review body length at the database layer
alter table public.rerun_reviews
  drop constraint if exists rerun_reviews_text_length;

alter table public.rerun_reviews
  add constraint rerun_reviews_text_length
  check (char_length(text) <= 2000);

-- Restrict profile updates to safe fields (prevent privilege escalation via upsert)
create or replace function public.rerun_profiles_guard_update()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is distinct from old.id then
    raise exception 'Cannot modify another user''s profile';
  end if;

  new.id := old.id;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists rerun_profiles_guard_update on public.rerun_profiles;
create trigger rerun_profiles_guard_update
  before update on public.rerun_profiles
  for each row execute function public.rerun_profiles_guard_update();
