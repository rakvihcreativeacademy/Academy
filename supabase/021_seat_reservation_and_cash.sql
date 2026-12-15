-- 021 · ₹500 seat reservation + cash entries
-- Paste into Supabase > SQL Editor and run (safe to run again). Run 004, 005, 014 and 020 first.
--
--   • course_payments.payment_kind
--       'full'        – full course fee paid in one go (all older rows)
--       'reservation' – ₹500 paid to reserve a seat
--       'balance'     – the rest of the fee paid after a reservation (e.g. ₹15,000 − ₹500 = ₹14,500)
--   • course_payments.reservation_id – on a 'balance' row, the reservation it used up
--   • course_payments.credit_paise   – how much was taken off thanks to that reservation
--   • Cash entries added from the admin panel use payment_method = 'cash'
--     (payment_method already exists on course_payments and podcast_bookings, from 014).
begin;

alter table public.course_payments add column if not exists payment_kind text not null default 'full'
  check (payment_kind in ('full', 'reservation', 'balance'));
alter table public.course_payments add column if not exists reservation_id uuid
  references public.course_payments(id) on delete set null;
alter table public.course_payments add column if not exists credit_paise integer not null default 0
  check (credit_paise >= 0);

-- Finding a student's open reservation quickly
create index if not exists course_payments_reservation_user_idx
  on public.course_payments (student_user_id, course_slug, payment_kind, status);
create index if not exists course_payments_reservation_email_idx
  on public.course_payments (lower(student_email), course_slug, payment_kind, status);
create index if not exists course_payments_reservation_id_idx
  on public.course_payments (reservation_id) where reservation_id is not null;

commit;

-- Useful queries:
--   Reservations not yet used:
--   select r.created_at, r.student_name, r.student_phone, r.course_title, r.amount_paise / 100 as paid_inr, r.payment_method
--   from public.course_payments r
--   where r.payment_kind = 'reservation' and r.status = 'paid'
--     and not exists (select 1 from public.course_payments b where b.reservation_id = r.id and b.status = 'paid')
--   order by r.created_at desc;
--
--   All cash collected:
--   select 'course' as kind, created_at, student_name as name, amount_paise / 100 as inr from public.course_payments where payment_method = 'cash'
--   union all
--   select 'podcast', created_at, name, amount_paise / 100 from public.podcast_bookings where payment_method = 'cash'
--   order by created_at desc;
