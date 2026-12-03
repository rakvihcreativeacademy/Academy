-- 017 · "Dashboard" and "Visitors" access for sub-admins (Admin → Team & access)
-- Run once in the Supabase SQL editor after 008, 010 and 015 (safe to run again).
-- Both are view-only sections: sub-admins can be given View, never Edit.
begin;

alter table public.admins drop constraint if exists admins_permissions_check;
alter table public.admins add constraint admins_permissions_check check (
  permissions <@ array['dashboard','visitors','courses','registrations','students','video-feeds','podcast-studio','production','student-work','careers','enquiries']::text[]
);
-- view-only sections can never be in the edit list
update public.admins set edit_permissions = array(select unnest(edit_permissions) except select unnest(array['dashboard','visitors']))
  where edit_permissions && array['dashboard','visitors'];
alter table public.admins drop constraint if exists admins_view_only_check;
alter table public.admins add constraint admins_view_only_check check (not (edit_permissions && array['dashboard','visitors']::text[]));

-- existing sub-admins could already see both before this change, so they keep them (remove in Team & access if needed)
update public.admins
  set permissions = array(select distinct unnest(permissions || array['dashboard','visitors']))
  where role = 'sub_admin' and not (permissions @> array['dashboard','visitors']);

-- visitor numbers: only main admins and sub-admins with "Visitors" access
create or replace function public.admin_site_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.admin_can('visitors') then raise exception 'Visitors access required'; end if;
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

-- Useful:
--   select email, role, permissions as can_view, edit_permissions as can_edit from public.admins order by role, email;
