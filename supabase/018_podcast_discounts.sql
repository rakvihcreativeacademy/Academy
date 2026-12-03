-- 018 · Admin-managed percentage discounts for Podcast Studio packages
-- Run once in the Supabase SQL editor (safe to run again).
begin;

create table if not exists public.podcast_discounts (
  package_id text primary key check (package_id in (
    'studio-essential',
    'creator-basic',
    'podcast-professional',
    'creator-growth',
    'elite-production'
  )),
  discount_percent integer not null default 0 check (discount_percent between 0 and 90),
  promo_label text check (promo_label is null or char_length(promo_label) <= 40),
  is_active boolean not null default false,
  updated_at timestamptz not null default now()
);

drop trigger if exists podcast_discounts_updated_at on public.podcast_discounts;
create trigger podcast_discounts_updated_at
  before update on public.podcast_discounts
  for each row execute function public.set_updated_at();

alter table public.podcast_discounts enable row level security;

revoke all on public.podcast_discounts from anon, authenticated;
grant select on public.podcast_discounts to anon, authenticated;
grant insert, update, delete on public.podcast_discounts to authenticated;

drop policy if exists "Public reads podcast discounts" on public.podcast_discounts;
create policy "Public reads podcast discounts" on public.podcast_discounts
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage podcast discounts" on public.podcast_discounts;
create policy "Admins manage podcast discounts" on public.podcast_discounts
  for all to authenticated
  using ((select public.admin_can('podcast-studio')))
  with check ((select public.admin_can('podcast-studio')));

insert into public.podcast_discounts (package_id, discount_percent, promo_label, is_active) values
  ('studio-essential', 0, null, false),
  ('creator-basic', 0, null, false),
  ('podcast-professional', 0, null, false),
  ('creator-growth', 0, null, false),
  ('elite-production', 0, null, false)
on conflict (package_id) do nothing;

commit;
