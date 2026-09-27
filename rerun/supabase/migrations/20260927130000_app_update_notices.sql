-- App update announcements: a notification sent to everyone, only when the owner
-- decides a release is worth it. Nothing sends these automatically; they go out by
-- running rerun_send_app_update(...) with admin access (SQL editor or the Supabase CLI).

alter table public.rerun_notifications
  drop constraint if exists rerun_notifications_type_check;

alter table public.rerun_notifications
  add constraint rerun_notifications_type_check
  check (type in ('new_follower', 'review_like', 'new_episode', 'app_update'));

alter table public.rerun_notifications
  add column if not exists title text check (char_length(title) <= 80),
  add column if not exists body text check (char_length(body) <= 300),
  add column if not exists link_url text check (link_url ~ '^https://');

alter table public.rerun_notification_settings
  add column if not exists app_updates boolean not null default true;

-- Sends one announcement to every account that hasn't turned app updates off.
-- `announcement_key` makes a repeat run of the same announcement a no-op.
-- Returns how many people it was sent to.
create or replace function public.rerun_send_app_update(
  update_title text,
  update_body text,
  update_link text default null,
  announcement_key text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  sent integer;
  key text := 'update:' || coalesce(nullif(trim(announcement_key), ''), to_char(now(), 'YYYYMMDDHH24MISS'));
begin
  if coalesce(trim(update_title), '') = '' or coalesce(trim(update_body), '') = '' then
    raise exception 'An update needs a title and a message';
  end if;

  insert into public.rerun_notifications (user_id, type, dedupe_key, title, body, link_url)
  select p.id, 'app_update', key, trim(update_title), trim(update_body), nullif(trim(update_link), '')
  from public.rerun_profiles p
  where not exists (
    select 1
    from public.rerun_notification_settings s
    where s.user_id = p.id
      and not s.app_updates
  )
  on conflict (user_id, dedupe_key) do nothing;

  get diagnostics sent = row_count;
  return sent;
end;
$$;

-- Owner only: not callable from the app.
revoke all on function public.rerun_send_app_update(text, text, text, text) from public, anon, authenticated;
