-- 009 · Career enquiries from the website's Careers page
-- Run once in the Supabase SQL editor (safe to run again). Run 008_sub_admins.sql first.
--
-- The Careers form saves each message here (through the server, with validation), then opens WhatsApp.
-- Admins see them under Admin → Career Enquiries. Sub-admins need the "careers" section.
begin;

create table if not exists public.career_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 6 and 20),
  email text check (email is null or char_length(email) <= 120),
  interest text not null check (char_length(interest) <= 60),
  message text not null check (char_length(message) between 1 and 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists career_enquiries_created_idx on public.career_enquiries (created_at desc);
create index if not exists career_enquiries_status_idx on public.career_enquiries (status, created_at desc);

alter table public.career_enquiries enable row level security;

-- Visitors never read or write this table directly; the website inserts through the server.
revoke all on public.career_enquiries from anon, authenticated;
grant select, update (status, notes, updated_at), delete on public.career_enquiries to authenticated;

drop policy if exists "Admins read career enquiries" on public.career_enquiries;
create policy "Admins read career enquiries" on public.career_enquiries for select to authenticated
  using ((select public.admin_can('careers')));
drop policy if exists "Admins update career enquiries" on public.career_enquiries;
create policy "Admins update career enquiries" on public.career_enquiries for update to authenticated
  using ((select public.admin_can('careers'))) with check ((select public.admin_can('careers')));
drop policy if exists "Admins delete career enquiries" on public.career_enquiries;
create policy "Admins delete career enquiries" on public.career_enquiries for delete to authenticated
  using ((select public.admin_can('careers')));

commit;

-- Useful queries:
--   select created_at, name, phone, email, interest, status, message from public.career_enquiries order by created_at desc;
--   select count(*) filter (where status = 'new') as new, count(*) as total from public.career_enquiries;
