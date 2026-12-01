-- 013 · Enforce single active booking per (preferred_date, preferred_time) slot
-- Run once in the Supabase SQL editor (safe to run again). Run 011 and 012 first.
--
-- A slot is locked only when not cancelled AND either paid or confirmed/completed by an admin.
-- Unpaid abandoned checkouts (payment_status = 'created') and cancelled bookings keep the slot free.
begin;

create unique index if not exists podcast_bookings_active_slot_idx
  on public.podcast_bookings (preferred_date, preferred_time)
  where status <> 'cancelled' and (payment_status = 'paid' or status in ('confirmed', 'completed'));

commit;
