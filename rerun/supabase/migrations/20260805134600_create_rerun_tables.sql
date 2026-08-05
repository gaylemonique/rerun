-- Rerun app tables (applied via Supabase MCP)
-- Migration: create_rerun_tables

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
