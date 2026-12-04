-- 019 · Separate Team & Access permissions for Notify Requests & Podcast Offers
-- Run once in the Supabase SQL editor after 008, 015, 016, 017, 018 (safe to run again).
begin;

-- 1. Allow 'notify-requests' and 'podcast-offers' in admins.permissions (keeps legacy keys valid too)
alter table public.admins drop constraint if exists admins_permissions_check;
alter table public.admins add constraint admins_permissions_check check (
  permissions <@ array[
    'dashboard','visitors','courses','notify-requests','registrations','students',
    'video-feeds','podcast-studio','podcast-offers','production','student-work','careers','enquiries'
  ]::text[]
);

-- 2. Keep existing sub-admins working smoothly:
--    - anyone who had 'courses' also receives 'notify-requests' (same view/edit level)
--    - anyone who had 'podcast-studio' also receives 'podcast-offers' (same view/edit level)
update public.admins
  set permissions = array(select distinct unnest(permissions || array['notify-requests']))
  where role = 'sub_admin' and 'courses' = any(permissions) and not ('notify-requests' = any(permissions));

update public.admins
  set edit_permissions = array(select distinct unnest(edit_permissions || array['notify-requests']))
  where role = 'sub_admin' and 'courses' = any(edit_permissions) and not ('notify-requests' = any(edit_permissions));

update public.admins
  set permissions = array(select distinct unnest(permissions || array['podcast-offers']))
  where role = 'sub_admin' and 'podcast-studio' = any(permissions) and not ('podcast-offers' = any(permissions));

update public.admins
  set edit_permissions = array(select distinct unnest(edit_permissions || array['podcast-offers']))
  where role = 'sub_admin' and 'podcast-studio' = any(edit_permissions) and not ('podcast-offers' = any(edit_permissions));

-- 3. Update RLS policies for course_notify_requests to use 'notify-requests'
drop policy if exists "Admins read notify requests" on public.course_notify_requests;
create policy "Admins read notify requests" on public.course_notify_requests for select to authenticated
  using ((select public.admin_can('notify-requests')));

drop policy if exists "Admins update notify requests" on public.course_notify_requests;
create policy "Admins update notify requests" on public.course_notify_requests for update to authenticated
  using ((select public.admin_can_edit('notify-requests')))
  with check ((select public.admin_can_edit('notify-requests')));

drop policy if exists "Admins delete notify requests" on public.course_notify_requests;
create policy "Admins delete notify requests" on public.course_notify_requests for delete to authenticated
  using ((select public.admin_can_edit('notify-requests')));

-- 4. Update RLS policy for podcast_discounts to use 'podcast-offers' edit access
drop policy if exists "Admins manage podcast discounts" on public.podcast_discounts;
create policy "Admins manage podcast discounts" on public.podcast_discounts
  for all to authenticated
  using ((select public.admin_can_edit('podcast-offers')))
  with check ((select public.admin_can_edit('podcast-offers')));

commit;
