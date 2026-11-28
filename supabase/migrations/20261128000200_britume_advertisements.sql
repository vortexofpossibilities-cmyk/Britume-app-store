-- BRITUME marketplace enhancements: sponsored advertisements.
-- Reviews and wishlists already exist in the foundation migration.
-- Run this migration after 20261128000100_britume_store_foundation.sql.

create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  target_url text,
  placement text not null default 'marketplace'
    check (placement in ('marketplace','home','games','apps')),
  status text not null default 'pending'
    check (status in ('pending','active','paused','rejected')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advertisements_valid_dates check (ends_at is null or ends_at > starts_at),
  constraint advertisements_target_url_valid check (target_url is null or target_url ~ '^https?://')
);

create index if not exists advertisements_active_dates_idx
  on public.advertisements(status, starts_at, ends_at);

alter table public.advertisements enable row level security;

drop policy if exists "advertisements_public_active_read" on public.advertisements;
create policy "advertisements_public_active_read"
  on public.advertisements
  for select to anon, authenticated
  using (
    status = 'active'
    and starts_at <= now()
    and (ends_at is null or ends_at > now())
  );

-- No browser-side insert/update/delete policy is intentionally provided.
-- Campaign approval and management must be performed by a trusted admin
-- workflow or a secured server-side function, never with a service-role key
-- in frontend JavaScript.
