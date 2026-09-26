-- Community features: what other Rerun users say about a show, and
-- popular / top rated rankings computed only from Rerun users.
--
-- Reviews stay owner-only under RLS. These security definer functions expose
-- other users' reviews while respecting profile privacy: a private profile's
-- reviews are only returned to its followers. Aggregates (counts, averages)
-- are anonymous and include everyone.

create index if not exists rerun_user_shows_tmdb_id_idx on public.rerun_user_shows (tmdb_id);

-- Reviews with text from other users for one show (show-level and episode reviews)
create or replace function public.rerun_get_show_community_reviews(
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
  updated_at timestamptz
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
    r.updated_at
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

revoke all on function public.rerun_get_show_community_reviews(integer, integer) from public;
grant execute on function public.rerun_get_show_community_reviews(integer, integer) to authenticated;

-- Average rating and audience size for one show among Rerun users
create or replace function public.rerun_get_show_community_stats(target_tmdb_id integer)
returns table (avg_rating numeric, rating_count bigint, tracker_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    round(avg(s.rating) filter (where s.rating > 0), 1),
    count(*) filter (where s.rating > 0),
    count(*) filter (
      where s.watched or s.watchlist or s.liked or s.status is not null or s.rating > 0
    )
  from public.rerun_user_shows s
  where auth.uid() is not null
    and s.tmdb_id = target_tmdb_id;
$$;

revoke all on function public.rerun_get_show_community_stats(integer) from public;
grant execute on function public.rerun_get_show_community_stats(integer) to authenticated;

-- Ranked shows among Rerun users.
-- 'popular': most users tracking the show (watching, completed, liked, watchlist or rated).
-- 'top_rated': weighted average so a single 5-star rating doesn't top the list
--   (each show starts with 2 phantom 3-star ratings).
create or replace function public.rerun_get_community_rankings(
  ranking text,
  max_results integer default 20
)
returns table (tmdb_id integer, tracker_count bigint, rating_count bigint, avg_rating numeric)
language sql
stable
security definer
set search_path = public
as $$
  with per_show as (
    select
      s.tmdb_id,
      count(*) filter (
        where s.watched or s.watchlist or s.liked or s.status is not null or s.rating > 0
      ) as tracker_count,
      count(*) filter (where s.rating > 0) as rating_count,
      avg(s.rating) filter (where s.rating > 0) as avg_rating,
      coalesce(sum(s.rating) filter (where s.rating > 0), 0) as rating_sum
    from public.rerun_user_shows s
    where auth.uid() is not null
    group by s.tmdb_id
  )
  select
    tmdb_id,
    tracker_count,
    rating_count,
    round(avg_rating, 1)
  from per_show
  where case
    when ranking = 'top_rated' then rating_count > 0
    else tracker_count > 0
  end
  order by
    case when ranking = 'top_rated' then (rating_sum + 6.0) / (rating_count + 2) end desc nulls last,
    case when ranking = 'top_rated' then rating_count end desc nulls last,
    tracker_count desc,
    avg_rating desc nulls last,
    tmdb_id
  limit least(greatest(coalesce(max_results, 20), 1), 50);
$$;

revoke all on function public.rerun_get_community_rankings(text, integer) from public;
grant execute on function public.rerun_get_community_rankings(text, integer) to authenticated;
