-- Notifications: an in-app inbox for new followers, likes on your reviews and new
-- episodes of shows you track, plus review likes, per-user notification settings and
-- the phone tokens used to send the same notifications to the Android app.
--
-- Sending to phones: each new notification row calls the site's /api/notifications/push
-- route through pg_net. The route's address and shared secret live in Supabase Vault
-- (names 'rerun_push_url' and 'rerun_push_secret'); until both exist, rows are still
-- created and shown in the app, only the phone alert is skipped.

create extension if not exists pg_net with schema extensions;

-- Review likes -----------------------------------------------------------------

create table if not exists public.rerun_review_likes (
  review_id uuid not null references public.rerun_reviews (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

create index if not exists rerun_review_likes_user_id_idx on public.rerun_review_likes (user_id);

-- No policies: likes are read and written only through the functions below, which
-- apply the same privacy rules as the community reviews list.
alter table public.rerun_review_likes enable row level security;

create or replace function public.rerun_set_review_like(target_review_id uuid, liked boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  viewer uuid := auth.uid();
begin
  if viewer is null then
    raise exception 'Not signed in';
  end if;

  if not liked then
    delete from public.rerun_review_likes
    where review_id = target_review_id and user_id = viewer;
    return;
  end if;

  if not exists (
    select 1
    from public.rerun_reviews r
    join public.rerun_profiles p on p.id = r.user_id
    where r.id = target_review_id
      and r.user_id <> viewer
      and char_length(trim(r.text)) > 0
      and (
        p.is_private = false
        or exists (
          select 1
          from public.rerun_follows f
          where f.follower_id = viewer
            and f.following_id = r.user_id
        )
      )
  ) then
    raise exception 'Review not found';
  end if;

  insert into public.rerun_review_likes (review_id, user_id)
  values (target_review_id, viewer)
  on conflict do nothing;
end;
$$;

revoke all on function public.rerun_set_review_like(uuid, boolean) from public, anon;
grant execute on function public.rerun_set_review_like(uuid, boolean) to authenticated;

-- Like counts on the signed-in user's own reviews
create or replace function public.rerun_get_my_review_likes()
returns table (review_id uuid, like_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select l.review_id, count(*)::bigint
  from public.rerun_review_likes l
  join public.rerun_reviews r on r.id = l.review_id
  where r.user_id = auth.uid()
  group by l.review_id;
$$;

revoke all on function public.rerun_get_my_review_likes() from public, anon;
grant execute on function public.rerun_get_my_review_likes() to authenticated;

-- Community reviews now also return how many people liked each review and whether
-- the viewer is one of them. The return type changes, so the function is recreated.
drop function if exists public.rerun_get_show_community_reviews(integer, integer);

create function public.rerun_get_show_community_reviews(
  target_tmdb_id integer,
  max_results integer default 30
)
returns table (
  id uuid,
  user_id uuid,
  username text,
  display_name text,
  avatar_url text,
  rating numeric,
  text text,
  season integer,
  episode integer,
  updated_at timestamptz,
  like_count bigint,
  liked_by_me boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.user_id,
    p.username,
    p.display_name,
    p.avatar_url,
    r.rating,
    r.text,
    r.season,
    r.episode,
    r.updated_at,
    (select count(*) from public.rerun_review_likes l where l.review_id = r.id)::bigint,
    exists (
      select 1
      from public.rerun_review_likes l
      where l.review_id = r.id
        and l.user_id = auth.uid()
    )
  from public.rerun_reviews r
  join public.rerun_profiles p on p.id = r.user_id
  where auth.uid() is not null
    and r.tmdb_id = target_tmdb_id
    and r.user_id <> auth.uid()
    and char_length(trim(r.text)) > 0
    and p.username is not null
    and p.display_name is not null
    and (
      p.is_private = false
      or exists (
        select 1
        from public.rerun_follows f
        where f.follower_id = auth.uid()
          and f.following_id = r.user_id
      )
    )
  order by r.updated_at desc
  limit least(greatest(coalesce(max_results, 30), 1), 100);
$$;

revoke all on function public.rerun_get_show_community_reviews(integer, integer) from public, anon;
grant execute on function public.rerun_get_show_community_reviews(integer, integer) to authenticated;

-- Notification settings --------------------------------------------------------
-- No row means everything is on.

create table if not exists public.rerun_notification_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  new_episodes boolean not null default true,
  new_followers boolean not null default true,
  review_likes boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.rerun_notification_settings enable row level security;

drop policy if exists "Users can view own notification settings" on public.rerun_notification_settings;
create policy "Users can view own notification settings"
  on public.rerun_notification_settings for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own notification settings" on public.rerun_notification_settings;
create policy "Users can insert own notification settings"
  on public.rerun_notification_settings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own notification settings" on public.rerun_notification_settings;
create policy "Users can update own notification settings"
  on public.rerun_notification_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists rerun_notification_settings_updated_at on public.rerun_notification_settings;
create trigger rerun_notification_settings_updated_at
  before update on public.rerun_notification_settings
  for each row execute function public.set_rerun_updated_at();

-- Notifications ----------------------------------------------------------------

create table if not exists public.rerun_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('new_follower', 'review_like', 'new_episode')),
  -- One notification per follower, per like and per episode, so following,
  -- unfollowing and following again does not send the same alert twice.
  dedupe_key text not null,
  actor_id uuid references auth.users (id) on delete cascade,
  review_id uuid references public.rerun_reviews (id) on delete cascade,
  tmdb_id integer,
  season integer,
  episode integer,
  episode_count integer not null default 1,
  show_title text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  pushed_at timestamptz,
  unique (user_id, dedupe_key)
);

create index if not exists rerun_notifications_user_created_idx
  on public.rerun_notifications (user_id, created_at desc);

alter table public.rerun_notifications enable row level security;

-- Users only read their own. Rows are created by triggers and the server, and marked
-- read through rerun_mark_notifications_read.
drop policy if exists "Users can view own notifications" on public.rerun_notifications;
create policy "Users can view own notifications"
  on public.rerun_notifications for select
  using (auth.uid() = user_id);

create or replace function public.rerun_mark_notifications_read()
returns void
language sql
security definer
set search_path = public
as $$
  update public.rerun_notifications
  set read_at = now()
  where user_id = auth.uid()
    and read_at is null;
$$;

revoke all on function public.rerun_mark_notifications_read() from public, anon;
grant execute on function public.rerun_mark_notifications_read() to authenticated;

create or replace function public.rerun_notify_new_follower()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.rerun_notification_settings s
    where s.user_id = new.following_id
      and not s.new_followers
  ) then
    return new;
  end if;

  insert into public.rerun_notifications (user_id, type, dedupe_key, actor_id)
  values (new.following_id, 'new_follower', 'follow:' || new.follower_id, new.follower_id)
  on conflict (user_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function public.rerun_notify_new_follower() from public, anon, authenticated;

drop trigger if exists rerun_follows_notify on public.rerun_follows;
create trigger rerun_follows_notify
  after insert on public.rerun_follows
  for each row execute function public.rerun_notify_new_follower();

create or replace function public.rerun_notify_review_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  liked_review public.rerun_reviews%rowtype;
begin
  select * into liked_review from public.rerun_reviews where id = new.review_id;

  if not found or liked_review.user_id = new.user_id then
    return new;
  end if;

  if exists (
    select 1
    from public.rerun_notification_settings s
    where s.user_id = liked_review.user_id
      and not s.review_likes
  ) then
    return new;
  end if;

  insert into public.rerun_notifications (
    user_id, type, dedupe_key, actor_id, review_id, tmdb_id, season, episode
  )
  values (
    liked_review.user_id,
    'review_like',
    'like:' || new.user_id || ':' || new.review_id,
    new.user_id,
    liked_review.id,
    liked_review.tmdb_id,
    liked_review.season,
    liked_review.episode
  )
  on conflict (user_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function public.rerun_notify_review_like() from public, anon, authenticated;

drop trigger if exists rerun_review_likes_notify on public.rerun_review_likes;
create trigger rerun_review_likes_notify
  after insert on public.rerun_review_likes
  for each row execute function public.rerun_notify_review_like();

-- Phone push tokens ------------------------------------------------------------

create table if not exists public.rerun_push_tokens (
  token text primary key check (char_length(token) between 1 and 4096),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('android')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rerun_push_tokens_user_id_idx on public.rerun_push_tokens (user_id);

-- No policies: tokens are only written through the functions below and read by the server.
alter table public.rerun_push_tokens enable row level security;

-- A phone keeps its token across sign-outs, so registering moves it to whoever is signed in.
create or replace function public.rerun_register_push_token(push_token text, push_platform text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  insert into public.rerun_push_tokens (token, user_id, platform)
  values (push_token, auth.uid(), push_platform)
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
end;
$$;

revoke all on function public.rerun_register_push_token(text, text) from public, anon;
grant execute on function public.rerun_register_push_token(text, text) to authenticated;

create or replace function public.rerun_unregister_push_token(push_token text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.rerun_push_tokens
  where token = push_token
    and user_id = auth.uid();
$$;

revoke all on function public.rerun_unregister_push_token(text) from public, anon;
grant execute on function public.rerun_unregister_push_token(text) to authenticated;

-- Send each new notification to the recipient's phones --------------------------

create or replace function public.rerun_send_notification_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  push_url text;
  push_secret text;
begin
  if not exists (select 1 from public.rerun_push_tokens t where t.user_id = new.user_id) then
    return new;
  end if;

  select decrypted_secret into push_url
  from vault.decrypted_secrets
  where name = 'rerun_push_url';

  select decrypted_secret into push_secret
  from vault.decrypted_secrets
  where name = 'rerun_push_secret';

  if push_url is null or push_secret is null then
    return new;
  end if;

  perform net.http_post(
    url := push_url,
    body := jsonb_build_object('notification_id', new.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || push_secret
    )
  );

  return new;
end;
$$;

revoke all on function public.rerun_send_notification_push() from public, anon, authenticated;

drop trigger if exists rerun_notifications_push on public.rerun_notifications;
create trigger rerun_notifications_push
  after insert on public.rerun_notifications
  for each row execute function public.rerun_send_notification_push();
