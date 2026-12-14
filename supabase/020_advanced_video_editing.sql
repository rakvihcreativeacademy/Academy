-- 020 · Advanced Professional Video Editing + course MRP (50% launch offer)
-- One file: run it in the Supabase SQL editor (safe to run again, also if an older 020 already ran).
--   • lets course_offerings / course_payments hold 'advanced-video-editing' (not only 'video-editing')
--   • adds the Advanced plan, live with online enrollment on
--   • adds mrp_inr (the crossed-out price) and sets the offer prices:
--       Professional ₹30,000 → ₹15,000, Advanced ₹1,20,000 → ₹60,000
-- Later changes: Admin → Course Registrations (fee, MRP and on/off per course).
begin;

-- 1. Remove the old "video-editing only" checks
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
        (rel.relname = 'course_offerings' and pg_get_constraintdef(con.oid) ilike '%slug%video-editing%' and con.conname <> 'course_offerings_slug_allowed')
        or (rel.relname = 'course_payments' and pg_get_constraintdef(con.oid) ilike '%course_slug%video-editing%' and con.conname <> 'course_payments_course_slug_allowed')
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

-- 2. MRP column (crossed-out price shown next to the fee)
alter table public.course_offerings add column if not exists mrp_inr integer
  check (mrp_inr is null or (mrp_inr >= 0 and mrp_inr <= 1000000));

-- 3. The Advanced plan (kept as is if it already exists)
insert into public.course_offerings (slug, title, price_inr, mrp_inr, currency, batch_label, duration_label, is_live, enrollments_enabled)
values ('advanced-video-editing', 'Advanced Professional Video Editing', 60000, 120000, 'INR', 'Admissions open', '60-day advanced program', true, true)
on conflict (slug) do nothing;

-- 4. Launch offer prices
update public.course_offerings set price_inr = 15000, mrp_inr = 30000 where slug = 'video-editing';
update public.course_offerings set price_inr = 60000, mrp_inr = 120000 where slug = 'advanced-video-editing';

commit;
