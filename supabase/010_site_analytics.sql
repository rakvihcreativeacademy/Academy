-- 010 · Website visitor counts (live now, today, last 7 days)
-- Run once in the Supabase SQL editor (safe to run again).
--
-- Privacy: each browser gets a random anonymous ID (stored in the visitor's own browser). No names,
-- emails or IP addresses are stored. Admin pages are never counted. Days are counted in India time.
begin;

-- one row per visitor per day
create table if not exists public.site_visitors (
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  day date not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  views integer not null default 0,
  last_path text check (char_length(last_path) <= 200),
  primary key (visitor_id, day)
);
create index if not exists site_visitors_last_seen_idx on public.site_visitors (last_seen desc);
create index if not exists site_visitors_day_idx on public.site_visitors (day);

-- every page view (for "top pages")
create table if not exists public.site_pageviews (
  id bigint generated always as identity primary key,
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  path text not null check (char_length(path) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists site_pageviews_created_idx on public.site_pageviews (created_at desc);

alter table public.site_visitors enable row level security;
alter table public.site_pageviews enable row level security;
revoke all on public.site_visitors, public.site_pageviews from anon, authenticated;

-- called only by the website's server (/api/track, service key) — never directly by browsers
create or replace function public.record_visit(p_visitor text, p_path text, p_view boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.site_visitors (visitor_id, day, views, last_path)
  values (p_visitor, today, case when p_view then 1 else 0 end, left(p_path, 200))
  on conflict (visitor_id, day) do update
    set last_seen = now(),
        views = public.site_visitors.views + case when p_view then 1 else 0 end,
        last_path = excluded.last_path;
  if p_view then
    insert into public.site_pageviews (visitor_id, path) values (p_visitor, left(p_path, 200));
  end if;
end;
$$;
revoke all on function public.record_visit(text, text, boolean) from public, anon, authenticated;
grant execute on function public.record_visit(text, text, boolean) to service_role;

-- numbers for the admin Visitors page
create or replace function public.admin_site_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return jsonb_build_object(
    'active_now',  (select count(distinct visitor_id) from public.site_visitors where last_seen > now() - interval '2 minutes'),
    'today',       (select count(*) from public.site_visitors where day = today),
    'yesterday',   (select count(*) from public.site_visitors where day = today - 1),
    'week',        (select count(distinct visitor_id) from public.site_visitors where day > today - 7),
    'prev_week',   (select count(distinct visitor_id) from public.site_visitors where day > today - 14 and day <= today - 7),
    'month',       (select count(distinct visitor_id) from public.site_visitors where day > today - 30),
    'views_today', (select coalesce(sum(views), 0) from public.site_visitors where day = today),
    'views_week',  (select coalesce(sum(views), 0) from public.site_visitors where day > today - 7),
    'active_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select last_path as path, count(*) as visitors from public.site_visitors
        where last_seen > now() - interval '2 minutes' group by last_path order by visitors desc limit 6) t),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(s.c, 0), 'views', coalesce(s.v, 0)) order by d)
        from generate_series(today - 13, today, interval '1 day') d
        left join (select day, count(*) c, sum(views) v from public.site_visitors where day > today - 14 group by day) s on s.day = d::date),
    'top_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors from public.site_pageviews
        where created_at > now() - interval '7 days' group by path order by views desc limit 8) t)
  );
end;
$$;
revoke all on function public.admin_site_stats() from public, anon;
grant execute on function public.admin_site_stats() to authenticated;

commit;

-- Optional clean-up (keeps the tables small), run now and then:
--   delete from public.site_pageviews where created_at < now() - interval '90 days';
--   delete from public.site_visitors  where day < (now() at time zone 'Asia/Kolkata')::date - 180;
