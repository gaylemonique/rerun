-- Privacy settings: private profiles and private follower/following lists

alter table public.rerun_profiles
  add column if not exists is_private boolean not null default false;

alter table public.rerun_profiles
  add column if not exists follows_private boolean not null default false;

comment on column public.rerun_profiles.is_private is
  'When true, profile content is only visible to the owner and followers';

comment on column public.rerun_profiles.follows_private is
  'When true, follower/following lists are only visible to the owner';

-- Accurate follow counts even when follow rows are hidden by RLS
create or replace function public.rerun_get_follow_counts(target_user_id uuid)
returns table (followers bigint, following bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*)::bigint from public.rerun_follows where following_id = target_user_id),
    (select count(*)::bigint from public.rerun_follows where follower_id = target_user_id);
$$;

revoke all on function public.rerun_get_follow_counts(uuid) from public;
grant execute on function public.rerun_get_follow_counts(uuid) to authenticated;

-- Restrict follow graph reads: participants always see their edges;
-- others can only list follows for accounts with public follow lists
drop policy if exists "Authenticated users can view follows" on public.rerun_follows;
create policy "Authenticated users can view follows"
  on public.rerun_follows for select
  using (
    auth.uid() is not null
    and (
      follower_id = auth.uid()
      or following_id = auth.uid()
      or exists (
        select 1
        from public.rerun_profiles p
        where p.id = follower_id
          and p.follows_private = false
      )
      or exists (
        select 1
        from public.rerun_profiles p
        where p.id = following_id
          and p.follows_private = false
      )
    )
  );
