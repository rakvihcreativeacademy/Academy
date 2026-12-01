-- 012 · Razorpay payment tracking columns for public.podcast_bookings
-- Run once in the Supabase SQL editor (safe to run again). Run 011_podcast_bookings.sql first.
begin;

alter table public.podcast_bookings add column if not exists amount_paise integer check (amount_paise > 0);
alter table public.podcast_bookings add column if not exists currency text not null default 'INR' check (currency = 'INR');
alter table public.podcast_bookings add column if not exists razorpay_order_id text unique;
alter table public.podcast_bookings add column if not exists razorpay_payment_id text unique;
alter table public.podcast_bookings add column if not exists razorpay_signature text;
alter table public.podcast_bookings add column if not exists payment_status text not null default 'unpaid'
  check (payment_status in ('unpaid', 'created', 'paid', 'failed', 'refunded'));
alter table public.podcast_bookings add column if not exists paid_at timestamptz;

create index if not exists podcast_bookings_payment_idx
  on public.podcast_bookings (payment_status, created_at desc);

grant update (status, admin_notes, payment_status, updated_at) on public.podcast_bookings to authenticated;

commit;
