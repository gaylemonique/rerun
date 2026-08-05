-- Run this in Supabase SQL Editor for project tiqtsvijliszphhkmhhj
-- Dashboard: https://supabase.com/dashboard/project/tiqtsvijliszphhkmhhj/sql/new

create table if not exists public.rerun_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  username text unique,
  display_name text,
  bio text,
  favorite_genres text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rerun_user_shows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tmdb_id integer not null,
  rating numeric,
  liked boolean not null default false,
  watched boolean not null default false,
  watchlist boolean not null default false,
  status text check (status in ('watching', 'completed', 'plan', 'dropped')),
  current_season integer,
  current_episode integer,
  progress integer check (progress >= 0 and progress <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tmdb_id)
);

create index if not exists rerun_user_shows_user_id_idx on public.rerun_user_shows (user_id);
create index if not exists rerun_profiles_username_idx on public.rerun_profiles (username);

alter table public.rerun_profiles enable row level security;
alter table public.rerun_user_shows enable row level security;

drop policy if exists "Users can view own rerun profile" on public.rerun_profiles;
create policy "Users can view own rerun profile"
  on public.rerun_profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own rerun profile" on public.rerun_profiles;
create policy "Users can insert own rerun profile"
  on public.rerun_profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own rerun profile" on public.rerun_profiles;
create policy "Users can update own rerun profile"
  on public.rerun_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can view own rerun shows" on public.rerun_user_shows;
create policy "Users can view own rerun shows"
  on public.rerun_user_shows for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own rerun shows" on public.rerun_user_shows;
create policy "Users can insert own rerun shows"
  on public.rerun_user_shows for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own rerun shows" on public.rerun_user_shows;
create policy "Users can update own rerun shows"
  on public.rerun_user_shows for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own rerun shows" on public.rerun_user_shows;
create policy "Users can delete own rerun shows"
  on public.rerun_user_shows for delete
  using (auth.uid() = user_id);

create or replace function public.set_rerun_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists rerun_profiles_updated_at on public.rerun_profiles;
create trigger rerun_profiles_updated_at
  before update on public.rerun_profiles
  for each row execute function public.set_rerun_updated_at();

drop trigger if exists rerun_user_shows_updated_at on public.rerun_user_shows;
create trigger rerun_user_shows_updated_at
  before update on public.rerun_user_shows
  for each row execute function public.set_rerun_updated_at();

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
