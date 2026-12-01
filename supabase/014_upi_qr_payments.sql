-- 014_upi_qr_payments.sql
-- Replaces Razorpay with Admin-managed UPI QR Scanner & Bank Account Details for all bookings.
-- Paste into Supabase > SQL Editor and run once (safe to re-run).
begin;

-- 1. Payment settings table (QR scanner image + editable Bank/UPI account details)
create table if not exists public.payment_settings (
  id text primary key default 'default' check (id = 'default'),
  qr_image_url text check (char_length(qr_image_url) <= 1000),
  qr_image_path text check (char_length(qr_image_path) <= 400),
  account_holder text not null default 'RAKVIH FOUNDATION' check (char_length(account_holder) <= 200),
  account_number text not null default '8549943535' check (char_length(account_number) <= 60),
  branch_ifsc text not null default 'KKBK0008034' check (char_length(branch_ifsc) <= 40),
  upi_id text not null default '8549942525@kotak' check (char_length(upi_id) <= 120),
  upi_number text not null default '8549942525' check (char_length(upi_number) <= 40),
  branch_name text not null default 'YELAHANKA' check (char_length(branch_name) <= 120),
  branch_address text not null default E'687, MIG, SECTOR A, YELAHANKA NEW TOWN\nNEW 3RD STAGE EXTENSION, BANGALORE,\nYelahanka 560064' check (char_length(branch_address) <= 600),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

drop trigger if exists payment_settings_updated_at on public.payment_settings;
create trigger payment_settings_updated_at
  before update on public.payment_settings
  for each row execute function public.set_updated_at();

alter table public.payment_settings enable row level security;

drop policy if exists "Anyone reads payment settings" on public.payment_settings;
create policy "Anyone reads payment settings"
  on public.payment_settings for select to anon, authenticated using (true);

drop policy if exists "Admins manage payment settings" on public.payment_settings;
create policy "Admins manage payment settings"
  on public.payment_settings for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.payment_settings to anon, authenticated;
grant insert, update, delete on public.payment_settings to authenticated;

-- Seed default RAKVIH FOUNDATION account details (safe to re-run)
insert into public.payment_settings (
  id,
  account_holder,
  account_number,
  branch_ifsc,
  upi_id,
  upi_number,
  branch_name,
  branch_address
)
values (
  'default',
  'RAKVIH FOUNDATION',
  '8549943535',
  'KKBK0008034',
  '8549942525@kotak',
  '8549942525',
  'YELAHANKA',
  E'687, MIG, SECTOR A, YELAHANKA NEW TOWN\nNEW 3RD STAGE EXTENSION, BANGALORE,\nYelahanka 560064'
)
on conflict (id) do nothing;

-- 2. Public storage bucket for the QR scanner image uploaded from Admin Panel
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-qr',
  'payment-qr',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

drop policy if exists "Anyone reads payment qr" on storage.objects;
create policy "Anyone reads payment qr"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'payment-qr');

drop policy if exists "Admins manage payment qr" on storage.objects;
create policy "Admins manage payment qr"
  on storage.objects for all to authenticated
  using (bucket_id = 'payment-qr' and (select public.is_admin()))
  with check (bucket_id = 'payment-qr' and (select public.is_admin()));

-- 3. Add UPI / Scan & Pay UTR & Payment Proof columns to course_payments and podcast_bookings
alter table public.course_payments add column if not exists payment_utr text check (char_length(payment_utr) <= 120);
alter table public.course_payments add column if not exists payment_method text not null default 'upi_qr' check (char_length(payment_method) <= 40);
alter table public.course_payments add column if not exists payment_proof_path text check (char_length(payment_proof_path) <= 400);
alter table public.course_payments add column if not exists payment_proof_name text check (char_length(payment_proof_name) <= 200);
alter table public.course_payments alter column razorpay_order_id drop not null;

alter table public.podcast_bookings add column if not exists payment_utr text check (char_length(payment_utr) <= 120);
alter table public.podcast_bookings add column if not exists payment_method text not null default 'upi_qr' check (char_length(payment_method) <= 40);
alter table public.podcast_bookings add column if not exists payment_proof_path text check (char_length(payment_proof_path) <= 400);
alter table public.podcast_bookings add column if not exists payment_proof_name text check (char_length(payment_proof_name) <= 200);

-- 4. Private storage bucket for customer payment proof screenshots (admin-only read)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

drop policy if exists "Admins read payment proofs" on storage.objects;
create policy "Admins read payment proofs"
  on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and (select public.is_admin()));

drop policy if exists "Admins delete payment proofs" on storage.objects;
create policy "Admins delete payment proofs"
  on storage.objects for delete to authenticated
  using (bucket_id = 'payment-proofs' and (select public.is_admin()));

commit;
