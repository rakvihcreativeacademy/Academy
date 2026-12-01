-- 011 · Podcast Studio bookings from the website's Podcast Studio page
-- Run once in the Supabase SQL editor (safe to run again). Run 008_sub_admins.sql (or SETUP_ALL.sql) first.
--
-- The Podcast Studio booking form saves each application here through the server (actions/podcast-bookings.ts).
-- Admins see them under Admin → Podcast Bookings. Sub-admins need the "podcast-studio" section.
begin;

create table if not exists public.podcast_bookings (
  id uuid primary key default gen_random_uuid(),
  package_id text not null check (package_id in ('starter-session', 'complete-production')),
  package_name text not null check (char_length(package_name) between 2 and 120),
  package_price_inr integer not null check (package_price_inr > 0),
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 6 and 20),
  email text not null check (char_length(email) <= 254),
  applicant_role text not null check (char_length(applicant_role) <= 80),
  show_name text check (show_name is null or char_length(show_name) <= 120),
  recording_format text not null check (char_length(recording_format) <= 80),
  speakers_count text not null check (char_length(speakers_count) <= 60),
  slot_duration text not null check (char_length(slot_duration) <= 80),
  preferred_date date not null,
  preferred_time text not null check (char_length(preferred_time) <= 80),
  addons text[] not null default '{}',
  notes text check (notes is null or char_length(notes) <= 1500),
  status text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'completed', 'cancelled')),
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists podcast_bookings_created_idx on public.podcast_bookings (created_at desc);
create index if not exists podcast_bookings_status_idx on public.podcast_bookings (status, created_at desc);
create index if not exists podcast_bookings_date_idx on public.podcast_bookings (preferred_date asc);

drop trigger if exists podcast_bookings_updated_at on public.podcast_bookings;
create trigger podcast_bookings_updated_at
  before update on public.podcast_bookings
  for each row execute function public.set_updated_at();

alter table public.podcast_bookings enable row level security;

-- Visitors never read or write this table directly; the website inserts through the server.
revoke all on public.podcast_bookings from anon, authenticated;
grant select, update (status, admin_notes, updated_at), delete on public.podcast_bookings to authenticated;

drop policy if exists "Admins read podcast bookings" on public.podcast_bookings;
create policy "Admins read podcast bookings" on public.podcast_bookings for select to authenticated
  using ((select public.admin_can('podcast-studio')));

drop policy if exists "Admins update podcast bookings" on public.podcast_bookings;
create policy "Admins update podcast bookings" on public.podcast_bookings for update to authenticated
  using ((select public.admin_can('podcast-studio'))) with check ((select public.admin_can('podcast-studio')));

drop policy if exists "Admins delete podcast bookings" on public.podcast_bookings;
create policy "Admins delete podcast bookings" on public.podcast_bookings for delete to authenticated
  using ((select public.admin_can('podcast-studio')));

commit;

-- Useful queries:
--   select created_at, package_name, package_price_inr, name, phone, preferred_date, preferred_time, status from public.podcast_bookings order by created_at desc;
--   select count(*) filter (where status = 'new') as new, count(*) as total from public.podcast_bookings;
