-- 016 · "Notify me" requests from the Upcoming courses page
-- Run once in the Supabase SQL editor after 008 and 015 (safe to run again).
-- Visitors never touch this table directly: the website saves through the server with validation.
-- Admins see it under Admin → Notify Requests (needs the "courses" section; changes need edit access).
begin;

create table if not exists public.course_notify_requests (
  id uuid primary key default gen_random_uuid(),
  course text not null check (char_length(course) between 2 and 160),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 6 and 20),
  email text check (email is null or char_length(email) <= 120),
  city text check (city is null or char_length(city) <= 80),
  preferred_mode text check (preferred_mode is null or preferred_mode in ('Weekday', 'Weekend', 'Either')),
  status text not null default 'new' check (status in ('new', 'notified', 'enrolled', 'closed')),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists course_notify_created_idx on public.course_notify_requests (created_at desc);
create index if not exists course_notify_course_idx on public.course_notify_requests (course);

alter table public.course_notify_requests enable row level security;
revoke all on public.course_notify_requests from anon, authenticated;
grant select, update (status, notes, updated_at), delete on public.course_notify_requests to authenticated;

drop policy if exists "Admins read notify requests" on public.course_notify_requests;
create policy "Admins read notify requests" on public.course_notify_requests for select to authenticated
  using ((select public.admin_can('courses')));
drop policy if exists "Admins update notify requests" on public.course_notify_requests;
create policy "Admins update notify requests" on public.course_notify_requests for update to authenticated
  using ((select public.admin_can_edit('courses'))) with check ((select public.admin_can_edit('courses')));
drop policy if exists "Admins delete notify requests" on public.course_notify_requests;
create policy "Admins delete notify requests" on public.course_notify_requests for delete to authenticated
  using ((select public.admin_can_edit('courses')));

commit;

-- Useful:
--   select course, count(*) from public.course_notify_requests group by course order by count(*) desc;
--   select created_at, course, name, phone, email, status from public.course_notify_requests order by created_at desc;
