-- 020 · Online payment for "Advanced Professional Video Editing" (60 days, ₹59,999)
-- Run once in the Supabase SQL editor after 004 and 005 (safe to run again).
-- Until this runs, the home page keeps showing "Notify me" for the advanced plan.
begin;

-- 1. Let course_offerings and course_payments hold courses other than 'video-editing'
--    (both tables were created with a check that only allowed that one slug).
do $$
declare c record;
begin
  for c in
    select con.conname, rel.relname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and con.contype = 'c'
      and (
        (rel.relname = 'course_offerings' and pg_get_constraintdef(con.oid) ilike '%slug%video-editing%')
        or (rel.relname = 'course_payments' and pg_get_constraintdef(con.oid) ilike '%course_slug%video-editing%')
      )
  loop
    execute format('alter table public.%I drop constraint %I', c.relname, c.conname);
  end loop;
end $$;

-- Only the courses the website can sell
alter table public.course_offerings drop constraint if exists course_offerings_slug_allowed;
alter table public.course_offerings add constraint course_offerings_slug_allowed
  check (slug in ('video-editing', 'advanced-video-editing'));
alter table public.course_payments drop constraint if exists course_payments_course_slug_allowed;
alter table public.course_payments add constraint course_payments_course_slug_allowed
  check (course_slug in ('video-editing', 'advanced-video-editing'));

-- 2. The advanced plan: live with online enrollment on. Change fee / pause it in Admin → Course Registrations.
insert into public.course_offerings (slug, title, price_inr, currency, batch_label, duration_label, is_live, enrollments_enabled)
values ('advanced-video-editing', 'Advanced Professional Video Editing', 59999, 'INR', 'Admissions open', '60-day advanced program', true, true)
on conflict (slug) do nothing;

commit;
