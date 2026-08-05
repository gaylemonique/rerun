-- Auto-confirm new users (backup if mailer_autoconfirm is enabled)
create or replace function public.rerun_auto_confirm_user()
returns trigger
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  new.confirmed_at := coalesce(new.confirmed_at, now());
  return new;
end;
$$;

drop trigger if exists rerun_auto_confirm_user on auth.users;
create trigger rerun_auto_confirm_user
  before insert on auth.users
  for each row
  execute function public.rerun_auto_confirm_user();
