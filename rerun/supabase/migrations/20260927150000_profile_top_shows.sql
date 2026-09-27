-- Top 4 shows the member picked for their profile, in order (TMDB ids).
-- Null means they haven't picked, so the app fills the row from liked and highly rated shows.

alter table public.rerun_profiles
  add column if not exists top_shows integer[];

alter table public.rerun_profiles
  drop constraint if exists rerun_profiles_top_shows_max;

alter table public.rerun_profiles
  add constraint rerun_profiles_top_shows_max
  check (top_shows is null or cardinality(top_shows) <= 4);

comment on column public.rerun_profiles.top_shows is
  'TMDB ids of the member''s chosen Top 4, in order; null = picked automatically';
