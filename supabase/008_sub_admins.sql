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
