-- 021 · Course MRP + 50% launch offer
-- Run once in the Supabase SQL editor after 020. Adds the crossed-out MRP shown next to each course fee,
-- and sets the offer prices: Professional ₹30,000 → ₹15,000, Advanced ₹1,20,000 → ₹60,000.
-- Later changes: Admin → Course Registrations (fee and MRP per course).
begin;

alter table public.course_offerings add column if not exists mrp_inr integer
  check (mrp_inr is null or (mrp_inr >= 0 and mrp_inr <= 1000000));

update public.course_offerings set price_inr = 15000, mrp_inr = 30000 where slug = 'video-editing';
update public.course_offerings set price_inr = 60000, mrp_inr = 120000 where slug = 'advanced-video-editing';

commit;
