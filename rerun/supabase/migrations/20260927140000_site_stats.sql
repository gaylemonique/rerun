-- Visit and download counts for the showcase site (rerun-site), read by its
-- owner-only stats page. The site's /api/track function records events through
-- rerun_site_track; nothing reads the table directly.

create table if not exists public.rerun_site_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('view', 'download')),
  path text not null check (char_length(path) <= 200),
  referrer text check (char_length(referrer) <= 200),
  country text check (country ~ '^[A-Z]{2}$'),
  device text check (device in ('mobile', 'tablet', 'desktop')),
  browser text check (char_length(browser) <= 30),
  -- A hash of the request that changes every day, so a visitor can be counted
  -- once per day without storing their IP address.
  visitor text check (char_length(visitor) <= 32)
);

create index if not exists rerun_site_events_created_at_idx
  on public.rerun_site_events (created_at);

alter table public.rerun_site_events enable row level security;

-- Accounts allowed to read the stats. Added by hand.
create table if not exists public.rerun_site_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.rerun_site_admins enable row level security;

create or replace function public.rerun_site_track(
  event_kind text,
  event_path text,
  event_referrer text default null,
  event_country text default null,
  event_device text default null,
  event_browser text default null,
  event_visitor text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if event_kind not in ('view', 'download') then
    return;
  end if;

  insert into public.rerun_site_events (kind, path, referrer, country, device, browser, visitor)
  values (
    event_kind,
    left(coalesce(nullif(trim(event_path), ''), '/'), 200),
    left(nullif(lower(trim(event_referrer)), ''), 200),
    case when upper(event_country) ~ '^[A-Z]{2}$' then upper(event_country) end,
    case when event_device in ('mobile', 'tablet', 'desktop') then event_device end,
    left(nullif(trim(event_browser), ''), 30),
    left(nullif(trim(event_visitor), ''), 32)
  );
end;
$$;

revoke all on function public.rerun_site_track(text, text, text, text, text, text, text) from public;
grant execute on function public.rerun_site_track(text, text, text, text, text, text, text) to anon, authenticated;

-- Everything the stats page shows for the last `days` days, grouped by day in
-- Philippine time. Only accounts in rerun_site_admins get an answer.
create or replace function public.rerun_site_stats(days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  span integer := least(greatest(coalesce(days, 30), 1), 365);
  since timestamptz;
  result jsonb;
begin
  if not exists (select 1 from public.rerun_site_admins where user_id = auth.uid()) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  since := (date_trunc('day', now() at time zone 'Asia/Manila') - make_interval(days => span - 1))
    at time zone 'Asia/Manila';

  with e as (
    select *, (created_at at time zone 'Asia/Manila')::date as day
    from public.rerun_site_events
    where created_at >= since
  ),
  views as (select * from e where kind = 'view')
  select jsonb_build_object(
    'days', span,
    'totals', jsonb_build_object(
      'views', (select count(*) from views),
      'visitors', (select count(distinct (day, visitor)) from views where visitor is not null),
      'downloads', (select count(*) from e where kind = 'download')
    ),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day,
        'views', (select count(*) from views v where v.day = d.day),
        'visitors', (select count(distinct visitor) from views v where v.day = d.day),
        'downloads', (select count(*) from e where e.kind = 'download' and e.day = d.day)
      ) order by d.day), '[]'::jsonb)
      from (
        select generate_series(
          (since at time zone 'Asia/Manila')::date,
          (now() at time zone 'Asia/Manila')::date,
          interval '1 day'
        )::date as day
      ) d
    ),
    'pages', (
      select coalesce(jsonb_agg(jsonb_build_object('name', path, 'count', n) order by n desc), '[]'::jsonb)
      from (select path, count(*) as n from views group by path order by n desc limit 10) t
    ),
    'referrers', (
      select coalesce(jsonb_agg(jsonb_build_object('name', referrer, 'count', n) order by n desc), '[]'::jsonb)
      from (select referrer, count(*) as n from views where referrer is not null group by referrer order by n desc limit 10) t
    ),
    'countries', (
      select coalesce(jsonb_agg(jsonb_build_object('name', country, 'count', n) order by n desc), '[]'::jsonb)
      from (select country, count(*) as n from views where country is not null group by country order by n desc limit 10) t
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('name', device, 'count', n) order by n desc), '[]'::jsonb)
      from (select device, count(*) as n from views where device is not null group by device order by n desc) t
    ),
    'browsers', (
      select coalesce(jsonb_agg(jsonb_build_object('name', browser, 'count', n) order by n desc), '[]'::jsonb)
      from (select browser, count(*) as n from views where browser is not null group by browser order by n desc limit 10) t
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.rerun_site_stats(integer) from public, anon;
grant execute on function public.rerun_site_stats(integer) to authenticated;
