-- Reviews for shows and individual episodes

create table if not exists public.rerun_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tmdb_id integer not null,
  season integer,
  episode integer,
  rating numeric not null check (rating >= 1 and rating <= 5),
  text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (season is null and episode is null)
    or (season is not null and episode is not null)
  )
);

create unique index if not exists rerun_reviews_show_unique
  on public.rerun_reviews (user_id, tmdb_id)
  where season is null and episode is null;

create unique index if not exists rerun_reviews_episode_unique
  on public.rerun_reviews (user_id, tmdb_id, season, episode)
  where season is not null and episode is not null;

create index if not exists rerun_reviews_user_id_idx on public.rerun_reviews (user_id);
create index if not exists rerun_reviews_tmdb_id_idx on public.rerun_reviews (tmdb_id);

alter table public.rerun_reviews enable row level security;

drop policy if exists "Users can view own rerun reviews" on public.rerun_reviews;
create policy "Users can view own rerun reviews"
  on public.rerun_reviews for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own rerun reviews" on public.rerun_reviews;
create policy "Users can insert own rerun reviews"
  on public.rerun_reviews for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own rerun reviews" on public.rerun_reviews;
create policy "Users can update own rerun reviews"
  on public.rerun_reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own rerun reviews" on public.rerun_reviews;
create policy "Users can delete own rerun reviews"
  on public.rerun_reviews for delete
  using (auth.uid() = user_id);

drop trigger if exists rerun_reviews_updated_at on public.rerun_reviews;
create trigger rerun_reviews_updated_at
  before update on public.rerun_reviews
  for each row execute function public.set_rerun_updated_at();
