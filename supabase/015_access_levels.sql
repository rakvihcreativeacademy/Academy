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
