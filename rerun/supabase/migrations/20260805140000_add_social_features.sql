-- Social graph: follow relationships between users

create table if not exists public.rerun_follows (
  follower_id uuid not null references auth.users (id) on delete cascade,
  following_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint rerun_follows_no_self_follow check (follower_id != following_id)
);

create index if not exists rerun_follows_follower_id_idx on public.rerun_follows (follower_id);
create index if not exists rerun_follows_following_id_idx on public.rerun_follows (following_id);

alter table public.rerun_follows enable row level security;

drop policy if exists "Authenticated users can view follows" on public.rerun_follows;
create policy "Authenticated users can view follows"
  on public.rerun_follows for select
  using (auth.uid() is not null);

drop policy if exists "Users can follow others" on public.rerun_follows;
create policy "Users can follow others"
  on public.rerun_follows for insert
  with check (auth.uid() = follower_id);

drop policy if exists "Users can unfollow" on public.rerun_follows;
create policy "Users can unfollow"
  on public.rerun_follows for delete
  using (auth.uid() = follower_id);

-- Allow authenticated users to discover public profiles
drop policy if exists "Authenticated users can view all profiles" on public.rerun_profiles;
create policy "Authenticated users can view all profiles"
  on public.rerun_profiles for select
  using (auth.uid() is not null);

-- Allow reading show data from users you follow
drop policy if exists "Users can view followed users shows" on public.rerun_user_shows;
create policy "Users can view followed users shows"
  on public.rerun_user_shows for select
  using (
    exists (
      select 1
      from public.rerun_follows
      where follower_id = auth.uid()
        and following_id = rerun_user_shows.user_id
    )
  );
