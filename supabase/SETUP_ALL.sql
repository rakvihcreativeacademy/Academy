-- RAKVIH Creative Academy: COMPLETE DATABASE SETUP
-- Paste this entire file into Supabase > SQL Editor and run.
-- Supports a fresh project or an existing installation of migrations 001-003.
-- Keeps existing projects, enquiries, content and users. Does not reset passwords.
-- After success, run npm run admin:setup (see ADMIN_SETUP.md) to create the admin login.
-- Run this file instead of running the three individual migrations.
begin;
-- 001_initial.sql
create extension if not exists pgcrypto;
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 2 and 120),
 tagline text check(char_length(tagline)<=200),
 description text check(char_length(description)<=20000),
 category text,
 website_url text check(website_url is null or website_url='' or website_url ~ '^https?://'),
 logo_url text,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on public.projects(user_id,created_at desc);
create index if not exists projects_published_idx on public.projects(created_at desc) where status='published';
create or replace function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end; $$;
drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
alter table public.projects enable row level security;
drop policy if exists "Owners read projects" on public.projects;
create policy "Owners read projects" on public.projects for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Anyone reads published projects" on public.projects;
create policy "Anyone reads published projects" on public.projects for select to anon,authenticated using(status='published');
drop policy if exists "Owners insert projects" on public.projects;
create policy "Owners insert projects" on public.projects for insert to authenticated with check((select auth.uid())=user_id);
drop policy if exists "Owners update projects" on public.projects;
create policy "Owners update projects" on public.projects for update to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
drop policy if exists "Owners delete projects" on public.projects;
create policy "Owners delete projects" on public.projects for delete to authenticated using((select auth.uid())=user_id);
grant select on public.projects to anon;
grant select,insert,update,delete on public.projects to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('project-logos','project-logos',true,2097152,array['image/png','image/jpeg','image/svg+xml','image/webp']) on conflict(id) do nothing;
drop policy if exists "Public logo access" on storage.objects;
create policy "Public logo access" on storage.objects for select to anon,authenticated using(bucket_id='project-logos');
drop policy if exists "Own folder uploads" on storage.objects;
create policy "Own folder uploads" on storage.objects for insert to authenticated with check(bucket_id='project-logos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Own folder updates" on storage.objects;
create policy "Own folder updates" on storage.objects for update to authenticated using(bucket_id='project-logos' and (storage.foldername(name))[1]=(select auth.uid())::text) with check(bucket_id='project-logos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Own folder deletes" on storage.objects;
create policy "Own folder deletes" on storage.objects for delete to authenticated using(bucket_id='project-logos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create table if not exists public.enquiries (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 2 and 120),
 email text not null check(char_length(email)<=254),
 phone text not null check(phone ~ '^[+()0-9 -]{8,20}$'),
 interest text not null check(char_length(interest) between 2 and 150),
 preferred text check(char_length(preferred)<=120),
 message text check(char_length(message)<=3000),
 type text not null check(type in ('admission','studio','production')),
 created_at timestamptz not null default now()
);
alter table public.enquiries enable row level security;
drop policy if exists "Visitors submit enquiries" on public.enquiries;
create policy "Visitors submit enquiries" on public.enquiries for insert to anon,authenticated with check(true);
revoke all on public.enquiries from anon,authenticated;
grant insert(name,email,phone,interest,preferred,message,type) on public.enquiries to anon,authenticated;

-- 002_admin.sql
-- Admin panel support: admin users, enquiry status tracking, and admin access to projects.
-- Run once in the Supabase SQL editor after 001_initial.sql.
-- 1. Who is an admin
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
drop policy if exists "Users can see their own admin row" on public.admins;
create policy "Users can see their own admin row" on public.admins for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.admins to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
grant execute on function public.is_admin() to authenticated;

-- 2. Enquiries: new fields + allow the 'general' contact type
alter table public.enquiries add column if not exists learning_mode text check (char_length(learning_mode) <= 60);
alter table public.enquiries add column if not exists status text not null default 'new' check (status in ('new','contacted','enrolled','closed'));
alter table public.enquiries add column if not exists notes text check (char_length(notes) <= 2000);
alter table public.enquiries add column if not exists updated_at timestamptz not null default now();
alter table public.enquiries drop constraint if exists enquiries_type_check;
alter table public.enquiries add constraint enquiries_type_check check (type in ('admission','studio','production','general'));
drop trigger if exists enquiries_updated_at on public.enquiries;
create trigger enquiries_updated_at before update on public.enquiries for each row execute function public.set_updated_at();
create index if not exists enquiries_created_idx on public.enquiries(created_at desc);

grant insert(learning_mode) on public.enquiries to anon, authenticated;
grant select, update(status, notes), delete on public.enquiries to authenticated;
drop policy if exists "Admins read enquiries" on public.enquiries;
create policy "Admins read enquiries" on public.enquiries for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admins update enquiries" on public.enquiries;
create policy "Admins update enquiries" on public.enquiries for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins delete enquiries" on public.enquiries;
create policy "Admins delete enquiries" on public.enquiries for delete to authenticated using ((select public.is_admin()));

-- 3. Admins can review and publish/unpublish every student project
drop policy if exists "Admins read all projects" on public.projects;
create policy "Admins read all projects" on public.projects for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admins update all projects" on public.projects;
create policy "Admins update all projects" on public.projects for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins delete all projects" on public.projects;
create policy "Admins delete all projects" on public.projects for delete to authenticated using ((select public.is_admin()));

-- 003_content.sql
-- Run after 001_initial.sql and 002_admin.sql.
create table if not exists public.site_content (
  key text primary key check (key in ('courses','podcast-studio','production','projects','careers')),
  draft jsonb not null,
  published jsonb,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  updated_by uuid references auth.users(id) on delete set null
);
alter table public.site_content enable row level security;
-- Public users can read only key and published columns, never draft columns.
drop policy if exists "Read published or admin content" on public.site_content;
create policy "Read published or admin content" on public.site_content for select using (published is not null or (select public.is_admin()));
drop policy if exists "Only admins insert content" on public.site_content;
create policy "Only admins insert content" on public.site_content for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "Only admins update content" on public.site_content;
create policy "Only admins update content" on public.site_content for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke all on public.site_content from anon, authenticated;
grant select (key,published) on public.site_content to anon, authenticated;
grant select,insert,update on public.site_content to authenticated;
-- Read full records (including drafts) only through an admin-checked RPC.
revoke select on public.site_content from authenticated;
grant select(key,published) on public.site_content to authenticated;
create or replace function public.admin_content() returns setof public.site_content
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return query select * from public.site_content order by key;
end;
$$;
revoke all on function public.admin_content() from public;
grant execute on function public.admin_content() to authenticated;
create or replace function public.save_site_content(p_key text, p_draft jsonb, p_revision integer, p_publish boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare next_revision integer;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_key not in ('courses','podcast-studio','production','projects','careers') then raise exception 'Invalid page'; end if;
  if p_revision = 0 then
    insert into public.site_content(key,draft,published,published_at,updated_by)
    values(p_key,p_draft,case when p_publish then p_draft else null end,case when p_publish then now() else null end,auth.uid())
    on conflict do nothing returning revision into next_revision;
  else
    update public.site_content set draft=p_draft,
      published=case when p_publish then p_draft else published end,
      published_at=case when p_publish then now() else published_at end,
      revision=revision+1,updated_at=now(),updated_by=auth.uid()
    where key=p_key and revision=p_revision returning revision into next_revision;
  end if;
  if next_revision is null then raise exception 'This page changed elsewhere. Reload before saving.'; end if;
  return next_revision;
end;
$$;
revoke all on function public.save_site_content(text,jsonb,integer,boolean) from public;
grant execute on function public.save_site_content(text,jsonb,integer,boolean) to authenticated;
-- All content writes use the checked RPC above (including revision conflict protection).
revoke insert,update on public.site_content from authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('academy-media','academy-media',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
drop policy if exists "Public academy media" on storage.objects;
create policy "Public academy media" on storage.objects for select using (bucket_id='academy-media');
drop policy if exists "Admins upload academy media" on storage.objects;
create policy "Admins upload academy media" on storage.objects for insert to authenticated with check (bucket_id='academy-media' and (select public.is_admin()) and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Admins remove own academy media" on storage.objects;
create policy "Admins remove own academy media" on storage.objects for delete to authenticated using (bucket_id='academy-media' and (select public.is_admin()) and (storage.foldername(name))[1]=(select auth.uid())::text);

-- 004_payments.sql
-- Razorpay payments & live course offering config for Professional Video Editing.
create table if not exists public.course_offerings (
  slug text primary key check (slug = 'video-editing'),
  title text not null default 'Professional Video Editing',
  price_inr integer not null default 14999 check (price_inr >= 1 and price_inr <= 500000),
  currency text not null default 'INR' check (currency = 'INR'),
  batch_label text default 'Next batch enrolling now',
  duration_label text default '8 weeks · Hands-on studio training',
  is_live boolean not null default true,
  enrollments_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
drop trigger if exists course_offerings_updated_at on public.course_offerings;
create trigger course_offerings_updated_at before update on public.course_offerings for each row execute function public.set_updated_at();
alter table public.course_offerings enable row level security;
drop policy if exists "Anyone reads course offerings" on public.course_offerings;
create policy "Anyone reads course offerings" on public.course_offerings for select to anon, authenticated using (true);
drop policy if exists "Admins manage course offerings" on public.course_offerings;
create policy "Admins manage course offerings" on public.course_offerings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.course_offerings to anon, authenticated;
grant insert, update, delete on public.course_offerings to authenticated;
insert into public.course_offerings (slug, title, price_inr, currency, batch_label, duration_label, is_live, enrollments_enabled)
values ('video-editing', 'Professional Video Editing', 14999, 'INR', 'Next batch enrolling now', '8 weeks · Hands-on studio training', true, true)
on conflict (slug) do nothing;

create table if not exists public.course_payments (
  id uuid primary key default gen_random_uuid(),
  course_slug text not null default 'video-editing' check (course_slug = 'video-editing'),
  course_title text not null default 'Professional Video Editing',
  student_name text not null check (char_length(student_name) between 2 and 120),
  student_email text not null check (char_length(student_email) <= 254),
  student_phone text not null check (student_phone ~ '^[+()0-9 -]{8,20}$'),
  learning_mode text check (char_length(learning_mode) <= 60),
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  razorpay_order_id text unique not null,
  razorpay_payment_id text unique,
  razorpay_signature text,
  status text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  notes text check (char_length(notes) <= 2000),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists course_payments_created_idx on public.course_payments (created_at desc);
create index if not exists course_payments_status_idx on public.course_payments (status, created_at desc);
drop trigger if exists course_payments_updated_at on public.course_payments;
create trigger course_payments_updated_at before update on public.course_payments for each row execute function public.set_updated_at();
alter table public.course_payments enable row level security;
drop policy if exists "Admins read course payments" on public.course_payments;
create policy "Admins read course payments" on public.course_payments for select to authenticated using ((select public.is_admin()));
drop policy if exists "Admins update course payments" on public.course_payments;
create policy "Admins update course payments" on public.course_payments for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "Admins delete course payments" on public.course_payments;
create policy "Admins delete course payments" on public.course_payments for delete to authenticated using ((select public.is_admin()));
revoke all on public.course_payments from anon, authenticated;
grant select, update(status, notes), delete on public.course_payments to authenticated;

-- 005_enrollment_kyc.sql
-- Adds full student enrollment fields, Aadhaar KYC document storage (private bucket),
-- and admin approval / student account creation columns to public.course_payments.
alter table public.course_payments add column if not exists date_of_birth date;
alter table public.course_payments add column if not exists gender text check (char_length(gender) <= 40);
alter table public.course_payments add column if not exists address text check (char_length(address) <= 400);
alter table public.course_payments add column if not exists city text check (char_length(city) <= 100);
alter table public.course_payments add column if not exists state text check (char_length(state) <= 100);
alter table public.course_payments add column if not exists pincode text check (char_length(pincode) <= 12);
alter table public.course_payments add column if not exists aadhaar_number text check (aadhaar_number is null or aadhaar_number ~ '^[0-9]{12}$');
alter table public.course_payments add column if not exists aadhaar_doc_path text check (char_length(aadhaar_doc_path) <= 400);
alter table public.course_payments add column if not exists aadhaar_doc_name text check (char_length(aadhaar_doc_name) <= 200);
alter table public.course_payments add column if not exists education text check (char_length(education) <= 120);
alter table public.course_payments add column if not exists occupation text check (char_length(occupation) <= 120);
alter table public.course_payments add column if not exists experience_level text check (char_length(experience_level) <= 60);
alter table public.course_payments add column if not exists emergency_contact_name text check (char_length(emergency_contact_name) <= 120);
alter table public.course_payments add column if not exists emergency_contact_phone text check (char_length(emergency_contact_phone) <= 24);
alter table public.course_payments add column if not exists goals text check (char_length(goals) <= 1500);

alter table public.course_payments add column if not exists approval_status text not null default 'pending'
  check (approval_status in ('pending', 'approved', 'rejected'));
alter table public.course_payments add column if not exists student_user_id uuid references auth.users(id) on delete set null;
alter table public.course_payments add column if not exists approved_at timestamptz;
alter table public.course_payments add column if not exists approved_by uuid references auth.users(id) on delete set null;

create index if not exists course_payments_approval_idx on public.course_payments (approval_status, created_at desc);

grant update(status, notes, approval_status, student_user_id, approved_at, approved_by) on public.course_payments to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-documents', 'student-documents', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "Admins read student documents" on storage.objects;
create policy "Admins read student documents"
  on storage.objects for select to authenticated
  using (bucket_id = 'student-documents' and (select public.is_admin()));

drop policy if exists "Admins delete student documents" on storage.objects;
create policy "Admins delete student documents"
  on storage.objects for delete to authenticated
  using (bucket_id = 'student-documents' and (select public.is_admin()));

commit;


-- ═══ 008_sub_admins.sql ═══
-- 008 · Sub-admins with per-section access
-- Run once in the Supabase SQL editor (safe to run again).
--
-- Roles
--   owner      full access to every section, and the ONLY role that can add, edit or remove sub-admins.
--   sub_admin  can only open the sections listed in `permissions`. Cannot see or change admins.
--
-- Existing admins become owners. New rows default to sub_admin, and a sub_admin row can never be
-- promoted to owner from the app (owners are created only here in SQL or with `npm run admin:setup`).
--
-- Section keys (must match lib/admin-access.ts):
--   courses · registrations · students · video-feeds · podcast-studio · production
--   student-work · careers · enquiries
begin;

-- 1. Role + permissions on the existing admins table
alter table public.admins add column if not exists role text not null default 'owner';
alter table public.admins alter column role set default 'sub_admin';
alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('owner', 'sub_admin'));

alter table public.admins add column if not exists permissions text[] not null default '{}';
alter table public.admins drop constraint if exists admins_permissions_check;
alter table public.admins add constraint admins_permissions_check check (
  permissions <@ array['courses','registrations','students','video-feeds','podcast-studio','production','student-work','careers','enquiries']::text[]
);

alter table public.admins add column if not exists display_name text check (char_length(display_name) <= 80);
alter table public.admins add column if not exists email text check (char_length(email) <= 254);
alter table public.admins add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.admins add column if not exists updated_at timestamptz not null default now();
-- fill in emails for admins created before this migration
update public.admins a set email = u.email from auth.users u where u.id = a.user_id and a.email is null;

-- 2. Helper functions
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()) and role = 'owner');
$$;
grant execute on function public.is_owner() to authenticated;

create or replace function public.admin_can(p_section text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins
    where user_id = (select auth.uid())
      and (role = 'owner' or p_section = any(permissions))
  );
$$;
grant execute on function public.admin_can(text) to authenticated;

-- website page key -> section key ('projects' is the Student Work page)
create or replace function public.admin_can_content(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.admin_can(case p_key when 'projects' then 'student-work' else p_key end);
$$;
grant execute on function public.admin_can_content(text) to authenticated;

-- 3. Who can read / change the admins table
drop policy if exists "Users can see their own admin row" on public.admins;
drop policy if exists "Admins see own row, owners see all" on public.admins;
create policy "Admins see own row, owners see all" on public.admins for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_owner()));

drop policy if exists "Owners add sub-admins" on public.admins;
create policy "Owners add sub-admins" on public.admins for insert to authenticated
  with check ((select public.is_owner()) and role = 'sub_admin');

drop policy if exists "Owners edit sub-admins" on public.admins;
create policy "Owners edit sub-admins" on public.admins for update to authenticated
  using ((select public.is_owner()) and role = 'sub_admin')
  with check ((select public.is_owner()) and role = 'sub_admin');

drop policy if exists "Owners remove sub-admins" on public.admins;
create policy "Owners remove sub-admins" on public.admins for delete to authenticated
  using ((select public.is_owner()) and role = 'sub_admin');

grant select, insert, delete on public.admins to authenticated;
grant update (permissions, display_name, updated_at) on public.admins to authenticated;

-- 4. Section-level access on every admin table
-- Enquiries
drop policy if exists "Admins read enquiries" on public.enquiries;
create policy "Admins read enquiries" on public.enquiries for select to authenticated using ((select public.admin_can('enquiries')));
drop policy if exists "Admins update enquiries" on public.enquiries;
create policy "Admins update enquiries" on public.enquiries for update to authenticated using ((select public.admin_can('enquiries'))) with check ((select public.admin_can('enquiries')));
drop policy if exists "Admins delete enquiries" on public.enquiries;
create policy "Admins delete enquiries" on public.enquiries for delete to authenticated using ((select public.admin_can('enquiries')));

-- Student work (projects)
drop policy if exists "Admins read all projects" on public.projects;
create policy "Admins read all projects" on public.projects for select to authenticated using ((select public.admin_can('student-work')));
drop policy if exists "Admins update all projects" on public.projects;
create policy "Admins update all projects" on public.projects for update to authenticated using ((select public.admin_can('student-work'))) with check ((select public.admin_can('student-work')));
drop policy if exists "Admins delete all projects" on public.projects;
create policy "Admins delete all projects" on public.projects for delete to authenticated using ((select public.admin_can('student-work')));

-- Website pages: drafts readable only for the pages you can edit
drop policy if exists "Read published or admin content" on public.site_content;
create policy "Read published or admin content" on public.site_content for select
  using (published is not null or (select public.admin_can_content(key)));

create or replace function public.admin_content() returns setof public.site_content
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return query select * from public.site_content c where public.admin_can_content(c.key) order by c.key;
end;
$$;

create or replace function public.save_site_content(p_key text, p_draft jsonb, p_revision integer, p_publish boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare next_revision integer;
begin
  if not public.admin_can_content(p_key) then raise exception 'You do not have access to this page'; end if;
  if p_key not in ('courses','podcast-studio','production','projects','careers') then raise exception 'Invalid page'; end if;
  if p_revision = 0 then
    insert into public.site_content(key,draft,published,published_at,updated_by)
    values(p_key,p_draft,case when p_publish then p_draft else null end,case when p_publish then now() else null end,auth.uid())
    on conflict do nothing returning revision into next_revision;
  else
    update public.site_content set draft=p_draft,
      published=case when p_publish then p_draft else published end,
      published_at=case when p_publish then now() else published_at end,
      revision=revision+1,updated_at=now(),updated_by=auth.uid()
    where key=p_key and revision=p_revision returning revision into next_revision;
  end if;
  if next_revision is null then raise exception 'This page changed elsewhere. Reload before saving.'; end if;
  return next_revision;
end;
$$;

-- Course fee / offering: Courses or Course Registrations
drop policy if exists "Admins manage course offerings" on public.course_offerings;
create policy "Admins manage course offerings" on public.course_offerings for all to authenticated
  using ((select public.admin_can('courses')) or (select public.admin_can('registrations')))
  with check ((select public.admin_can('courses')) or (select public.admin_can('registrations')));

-- Course registrations + students (both screens read course_payments)
drop policy if exists "Admins read course payments" on public.course_payments;
create policy "Admins read course payments" on public.course_payments for select to authenticated
  using ((select public.admin_can('registrations')) or (select public.admin_can('students')));
drop policy if exists "Admins update course payments" on public.course_payments;
create policy "Admins update course payments" on public.course_payments for update to authenticated
  using ((select public.admin_can('registrations')) or (select public.admin_can('students')))
  with check ((select public.admin_can('registrations')) or (select public.admin_can('students')));
drop policy if exists "Admins delete course payments" on public.course_payments;
create policy "Admins delete course payments" on public.course_payments for delete to authenticated
  using ((select public.admin_can('registrations')));

-- Aadhaar / KYC documents
drop policy if exists "Admins read student documents" on storage.objects;
create policy "Admins read student documents" on storage.objects for select to authenticated
  using (bucket_id = 'student-documents' and ((select public.admin_can('registrations')) or (select public.admin_can('students'))));
drop policy if exists "Admins delete student documents" on storage.objects;
create policy "Admins delete student documents" on storage.objects for delete to authenticated
  using (bucket_id = 'student-documents' and (select public.admin_can('registrations')));

-- Video feeds
drop policy if exists "Admins manage video feed settings" on public.video_feed_settings;
create policy "Admins manage video feed settings" on public.video_feed_settings for all to authenticated
  using ((select public.admin_can('video-feeds'))) with check ((select public.admin_can('video-feeds')));
drop policy if exists "Anyone reads enabled video feeds" on public.video_feeds;
create policy "Anyone reads enabled video feeds" on public.video_feeds for select to anon, authenticated
  using (enabled = true or (select public.admin_can('video-feeds')));
drop policy if exists "Admins manage video feeds" on public.video_feeds;
create policy "Admins manage video feeds" on public.video_feeds for all to authenticated
  using ((select public.admin_can('video-feeds'))) with check ((select public.admin_can('video-feeds')));

commit;

-- ── Useful queries ─────────────────────────────────────────────────────────
-- List everyone with admin access:
--   select a.email, a.display_name, a.role, a.permissions, a.created_at from public.admins a order by a.role, a.created_at;
--
-- Make an existing account an OWNER (full access, can manage sub-admins). Only do this in SQL:
--   update public.admins set role = 'owner', permissions = '{}' where email = 'owner@example.com';
--   -- or, if they are not in admins yet:
--   insert into public.admins (user_id, role, email) select id, 'owner', email from auth.users where email = 'owner@example.com';
--
-- Give a sub-admin access to sections from SQL (the Team & access screen does the same):
--   update public.admins set permissions = array['enquiries','student-work'] where email = 'staff@example.com';


-- ═══ 009_career_enquiries.sql ═══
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


-- ═══ 010_site_analytics.sql ═══
-- 010 · Website visitor counts (live now, today, last 7 days)
-- Run once in the Supabase SQL editor (safe to run again).
--
-- Privacy: each browser gets a random anonymous ID (stored in the visitor's own browser). No names,
-- emails or IP addresses are stored. Admin pages are never counted. Days are counted in India time.
begin;

-- one row per visitor per day
create table if not exists public.site_visitors (
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  day date not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  views integer not null default 0,
  last_path text check (char_length(last_path) <= 200),
  primary key (visitor_id, day)
);
create index if not exists site_visitors_last_seen_idx on public.site_visitors (last_seen desc);
create index if not exists site_visitors_day_idx on public.site_visitors (day);

-- every page view (for "top pages")
create table if not exists public.site_pageviews (
  id bigint generated always as identity primary key,
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  path text not null check (char_length(path) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists site_pageviews_created_idx on public.site_pageviews (created_at desc);

alter table public.site_visitors enable row level security;
alter table public.site_pageviews enable row level security;
revoke all on public.site_visitors, public.site_pageviews from anon, authenticated;

-- called only by the website's server (/api/track, service key) — never directly by browsers
create or replace function public.record_visit(p_visitor text, p_path text, p_view boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.site_visitors (visitor_id, day, views, last_path)
  values (p_visitor, today, case when p_view then 1 else 0 end, left(p_path, 200))
  on conflict (visitor_id, day) do update
    set last_seen = now(),
        views = public.site_visitors.views + case when p_view then 1 else 0 end,
        last_path = excluded.last_path;
  if p_view then
    insert into public.site_pageviews (visitor_id, path) values (p_visitor, left(p_path, 200));
  end if;
end;
$$;
revoke all on function public.record_visit(text, text, boolean) from public, anon, authenticated;
grant execute on function public.record_visit(text, text, boolean) to service_role;

-- numbers for the admin Visitors page
create or replace function public.admin_site_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  return jsonb_build_object(
    'active_now',  (select count(distinct visitor_id) from public.site_visitors where last_seen > now() - interval '2 minutes'),
    'today',       (select count(*) from public.site_visitors where day = today),
    'yesterday',   (select count(*) from public.site_visitors where day = today - 1),
    'week',        (select count(distinct visitor_id) from public.site_visitors where day > today - 7),
    'prev_week',   (select count(distinct visitor_id) from public.site_visitors where day > today - 14 and day <= today - 7),
    'month',       (select count(distinct visitor_id) from public.site_visitors where day > today - 30),
    'views_today', (select coalesce(sum(views), 0) from public.site_visitors where day = today),
    'views_week',  (select coalesce(sum(views), 0) from public.site_visitors where day > today - 7),
    'active_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select last_path as path, count(*) as visitors from public.site_visitors
        where last_seen > now() - interval '2 minutes' group by last_path order by visitors desc limit 6) t),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(s.c, 0), 'views', coalesce(s.v, 0)) order by d)
        from generate_series(today - 13, today, interval '1 day') d
        left join (select day, count(*) c, sum(views) v from public.site_visitors where day > today - 14 group by day) s on s.day = d::date),
    'top_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors from public.site_pageviews
        where created_at > now() - interval '7 days' group by path order by views desc limit 8) t)
  );
end;
$$;
revoke all on function public.admin_site_stats() from public, anon;
grant execute on function public.admin_site_stats() to authenticated;

commit;

-- Optional clean-up (keeps the tables small), run now and then:
--   delete from public.site_pageviews where created_at < now() - interval '90 days';
--   delete from public.site_visitors  where day < (now() at time zone 'Asia/Kolkata')::date - 180;


-- ═══ 011_podcast_bookings.sql ═══
-- 011 · Podcast Studio bookings from the website's Podcast Studio page
-- Run once in the Supabase SQL editor (safe to run again).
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


-- ═══ 012_podcast_booking_payments.sql ═══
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


-- ═══ 013_podcast_slot_locking.sql ═══
begin;

create unique index if not exists podcast_bookings_active_slot_idx
  on public.podcast_bookings (preferred_date, preferred_time)
  where status <> 'cancelled' and (payment_status = 'paid' or status in ('confirmed', 'completed'));

commit;


-- ═══ 015_access_levels.sql ═══
-- 015 · View-only vs Edit access for sub-admins
-- Run once in the Supabase SQL editor after 008–014 (safe to run again).
--
--   permissions       sections a sub-admin can OPEN (view / read only)
--   edit_permissions  sections they can also CHANGE (save, approve, delete …) — always a subset of permissions
-- Owners keep full access to everything.
begin;

alter table public.admins add column if not exists edit_permissions text[] not null default '{}';
-- existing sub-admins keep the access they had before (full edit on their sections)
update public.admins set edit_permissions = permissions
  where role = 'sub_admin' and edit_permissions = '{}' and permissions <> '{}';
alter table public.admins drop constraint if exists admins_edit_permissions_check;
alter table public.admins add constraint admins_edit_permissions_check check (edit_permissions <@ permissions);

grant update (permissions, edit_permissions, display_name, updated_at) on public.admins to authenticated;

-- can CHANGE a section
create or replace function public.admin_can_edit(p_section text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins
    where user_id = (select auth.uid())
      and (role = 'owner' or p_section = any(edit_permissions))
  );
$$;
grant execute on function public.admin_can_edit(text) to authenticated;

create or replace function public.admin_can_edit_content(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.admin_can_edit(case p_key when 'projects' then 'student-work' else p_key end);
$$;
grant execute on function public.admin_can_edit_content(text) to authenticated;

-- ── write policies now need EDIT access (read policies stay on admin_can) ──
-- Enquiries
drop policy if exists "Admins update enquiries" on public.enquiries;
create policy "Admins update enquiries" on public.enquiries for update to authenticated using ((select public.admin_can_edit('enquiries'))) with check ((select public.admin_can_edit('enquiries')));
drop policy if exists "Admins delete enquiries" on public.enquiries;
create policy "Admins delete enquiries" on public.enquiries for delete to authenticated using ((select public.admin_can_edit('enquiries')));

-- Student work
drop policy if exists "Admins update all projects" on public.projects;
create policy "Admins update all projects" on public.projects for update to authenticated using ((select public.admin_can_edit('student-work'))) with check ((select public.admin_can_edit('student-work')));
drop policy if exists "Admins delete all projects" on public.projects;
create policy "Admins delete all projects" on public.projects for delete to authenticated using ((select public.admin_can_edit('student-work')));

-- Website pages
create or replace function public.save_site_content(p_key text, p_draft jsonb, p_revision integer, p_publish boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare next_revision integer;
begin
  if not public.admin_can_edit_content(p_key) then raise exception 'You have view-only access to this page'; end if;
  if p_key not in ('courses','podcast-studio','production','projects','careers') then raise exception 'Invalid page'; end if;
  if p_revision = 0 then
    insert into public.site_content(key,draft,published,published_at,updated_by)
    values(p_key,p_draft,case when p_publish then p_draft else null end,case when p_publish then now() else null end,auth.uid())
    on conflict do nothing returning revision into next_revision;
  else
    update public.site_content set draft=p_draft,
      published=case when p_publish then p_draft else published end,
      published_at=case when p_publish then now() else published_at end,
      revision=revision+1,updated_at=now(),updated_by=auth.uid()
    where key=p_key and revision=p_revision returning revision into next_revision;
  end if;
  if next_revision is null then raise exception 'This page changed elsewhere. Reload before saving.'; end if;
  return next_revision;
end;
$$;

-- Course fee / offering
drop policy if exists "Admins manage course offerings" on public.course_offerings;
create policy "Admins manage course offerings" on public.course_offerings for all to authenticated
  using ((select public.admin_can_edit('courses')) or (select public.admin_can_edit('registrations')))
  with check ((select public.admin_can_edit('courses')) or (select public.admin_can_edit('registrations')));

-- Course registrations / students
drop policy if exists "Admins update course payments" on public.course_payments;
create policy "Admins update course payments" on public.course_payments for update to authenticated
  using ((select public.admin_can_edit('registrations')) or (select public.admin_can_edit('students')))
  with check ((select public.admin_can_edit('registrations')) or (select public.admin_can_edit('students')));
drop policy if exists "Admins delete course payments" on public.course_payments;
create policy "Admins delete course payments" on public.course_payments for delete to authenticated
  using ((select public.admin_can_edit('registrations')));
drop policy if exists "Admins delete student documents" on storage.objects;
create policy "Admins delete student documents" on storage.objects for delete to authenticated
  using (bucket_id = 'student-documents' and (select public.admin_can_edit('registrations')));

-- Video feeds
drop policy if exists "Admins manage video feed settings" on public.video_feed_settings;
create policy "Admins manage video feed settings" on public.video_feed_settings for all to authenticated
  using ((select public.admin_can_edit('video-feeds'))) with check ((select public.admin_can_edit('video-feeds')));
drop policy if exists "Admins manage video feeds" on public.video_feeds;
create policy "Admins manage video feeds" on public.video_feeds for all to authenticated
  using ((select public.admin_can_edit('video-feeds'))) with check ((select public.admin_can_edit('video-feeds')));

-- Career enquiries
drop policy if exists "Admins update career enquiries" on public.career_enquiries;
create policy "Admins update career enquiries" on public.career_enquiries for update to authenticated
  using ((select public.admin_can_edit('careers'))) with check ((select public.admin_can_edit('careers')));
drop policy if exists "Admins delete career enquiries" on public.career_enquiries;
create policy "Admins delete career enquiries" on public.career_enquiries for delete to authenticated
  using ((select public.admin_can_edit('careers')));

-- Podcast bookings
drop policy if exists "Admins update podcast bookings" on public.podcast_bookings;
create policy "Admins update podcast bookings" on public.podcast_bookings for update to authenticated
  using ((select public.admin_can_edit('podcast-studio'))) with check ((select public.admin_can_edit('podcast-studio')));
drop policy if exists "Admins delete podcast bookings" on public.podcast_bookings;
create policy "Admins delete podcast bookings" on public.podcast_bookings for delete to authenticated
  using ((select public.admin_can_edit('podcast-studio')));

commit;

-- Useful:
--   select email, role, permissions as can_view, edit_permissions as can_edit from public.admins order by role, email;
--   -- make a sub-admin view-only on Enquiries but able to edit Courses:
--   update public.admins set permissions = array['enquiries','courses'], edit_permissions = array['courses'] where email = 'staff@example.com';


-- ═══ 016_course_notify_requests.sql ═══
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


-- 017 · "Dashboard" and "Visitors" access for sub-admins (Admin → Team & access)
-- Run once in the Supabase SQL editor after 008, 010 and 015 (safe to run again).
-- Both are view-only sections: sub-admins can be given View, never Edit.
begin;

alter table public.admins drop constraint if exists admins_permissions_check;
alter table public.admins add constraint admins_permissions_check check (
  permissions <@ array['dashboard','visitors','courses','registrations','students','video-feeds','podcast-studio','production','student-work','careers','enquiries']::text[]
);
-- view-only sections can never be in the edit list
update public.admins set edit_permissions = array(select unnest(edit_permissions) except select unnest(array['dashboard','visitors']))
  where edit_permissions && array['dashboard','visitors'];
alter table public.admins drop constraint if exists admins_view_only_check;
alter table public.admins add constraint admins_view_only_check check (not (edit_permissions && array['dashboard','visitors']::text[]));

-- existing sub-admins could already see both before this change, so they keep them (remove in Team & access if needed)
update public.admins
  set permissions = array(select distinct unnest(permissions || array['dashboard','visitors']))
  where role = 'sub_admin' and not (permissions @> array['dashboard','visitors']);

-- visitor numbers: only main admins and sub-admins with "Visitors" access
create or replace function public.admin_site_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.admin_can('visitors') then raise exception 'Visitors access required'; end if;
  return jsonb_build_object(
    'active_now',  (select count(distinct visitor_id) from public.site_visitors where last_seen > now() - interval '2 minutes'),
    'today',       (select count(*) from public.site_visitors where day = today),
    'yesterday',   (select count(*) from public.site_visitors where day = today - 1),
    'week',        (select count(distinct visitor_id) from public.site_visitors where day > today - 7),
    'prev_week',   (select count(distinct visitor_id) from public.site_visitors where day > today - 14 and day <= today - 7),
    'month',       (select count(distinct visitor_id) from public.site_visitors where day > today - 30),
    'views_today', (select coalesce(sum(views), 0) from public.site_visitors where day = today),
    'views_week',  (select coalesce(sum(views), 0) from public.site_visitors where day > today - 7),
    'active_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select last_path as path, count(*) as visitors from public.site_visitors
        where last_seen > now() - interval '2 minutes' group by last_path order by visitors desc limit 6) t),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(s.c, 0), 'views', coalesce(s.v, 0)) order by d)
        from generate_series(today - 13, today, interval '1 day') d
        left join (select day, count(*) c, sum(views) v from public.site_visitors where day > today - 14 group by day) s on s.day = d::date),
    'top_pages', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors from public.site_pageviews
        where created_at > now() - interval '7 days' group by path order by views desc limit 8) t)
  );
end;
$$;
revoke all on function public.admin_site_stats() from public, anon;
grant execute on function public.admin_site_stats() to authenticated;

commit;

-- Useful:
--   select email, role, permissions as can_view, edit_permissions as can_edit from public.admins order by role, email;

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
