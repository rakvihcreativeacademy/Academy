-- 017 · Add Alternative Phone, Company Details, GSTIN fields & update package_id constraint
-- Run once in the Supabase SQL editor (safe to run again).
begin;

alter table public.podcast_bookings
  add column if not exists alt_phone text check (alt_phone is null or char_length(alt_phone) <= 20),
  add column if not exists company_name text check (company_name is null or char_length(company_name) <= 150),
  add column if not exists company_address text check (company_address is null or char_length(company_address) <= 300),
  add column if not exists gstin text check (gstin is null or char_length(gstin) <= 15),
  add column if not exists gstin_valid boolean not null default false;

-- Allow all 5 current Podcast Studio package IDs (plus legacy IDs for existing rows)
alter table public.podcast_bookings
  drop constraint if exists podcast_bookings_package_id_check;

alter table public.podcast_bookings
  add constraint podcast_bookings_package_id_check
  check (package_id in (
    'starter-session',
    'complete-production',
    'studio-essential',
    'creator-basic',
    'podcast-professional',
    'creator-growth',
    'elite-production'
  ));

create index if not exists podcast_bookings_gstin_idx
  on public.podcast_bookings (gstin)
  where gstin is not null;

commit;
