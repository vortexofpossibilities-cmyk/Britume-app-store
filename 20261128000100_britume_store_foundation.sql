-- BRITUME-APP-STORE — Step 4 database foundation
-- Apply this migration to the intended Supabase project after reviewing it.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  country_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.developer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  developer_name text not null,
  contact_email text,
  website_url text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  developer_id uuid not null references public.developer_profiles(user_id) on delete cascade,
  name text not null,
  slug text not null unique,
  short_description text,
  description text,
  category text,
  icon_path text,
  banner_path text,
  package_name text,
  price_amount numeric(12,2) not null default 0 check (price_amount >= 0),
  price_currency char(3) not null default 'USD',
  status text not null default 'draft'
    check (status in ('draft','submitted','in_review','published','rejected','suspended')),
  age_rating text,
  privacy_policy_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists apps_developer_id_idx on public.apps(developer_id);
create index if not exists apps_status_category_idx on public.apps(status, category);

create table if not exists public.app_versions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  version_name text not null,
  version_code bigint not null check (version_code > 0),
  platform text not null default 'android' check (platform in ('android','ios','web','other')),
  artifact_path text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  release_notes text,
  review_status text not null default 'pending'
    check (review_status in ('pending','approved','rejected')),
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique(app_id, version_code)
);
create index if not exists app_versions_app_id_idx on public.app_versions(app_id);

create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  version_id uuid references public.app_versions(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  downloaded_at timestamptz not null default now()
);
create index if not exists downloads_app_id_idx on public.downloads(app_id);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  amount numeric(12,2) not null check (amount >= 0),
  currency char(3) not null,
  payment_provider text,
  provider_reference text unique,
  status text not null default 'pending'
    check (status in ('pending','paid','failed','refunded','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists purchases_buyer_id_idx on public.purchases(buyer_id);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  moderation_status text not null default 'visible'
    check (moderation_status in ('visible','hidden','under_review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(app_id, user_id)
);

create table if not exists public.wishlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, app_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'general',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  app_id uuid references public.apps(id) on delete cascade,
  review_id uuid references public.reviews(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  constraint reports_target_required check (app_id is not null or review_id is not null)
);

-- Keep timestamps consistent.
do $$
declare t text;
begin
  foreach t in array array['profiles','developer_profiles','apps','purchases','reviews'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Create a basic profile automatically for each new Auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Enable RLS on all user-facing tables.
alter table public.profiles enable row level security;
alter table public.developer_profiles enable row level security;
alter table public.apps enable row level security;
alter table public.app_versions enable row level security;
alter table public.downloads enable row level security;
alter table public.purchases enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- Profiles: users can read and update only their own profile.
drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Developer profile ownership.
drop policy if exists "developer_profiles_read_own" on public.developer_profiles;
create policy "developer_profiles_read_own" on public.developer_profiles for select to authenticated using (auth.uid() = user_id);
drop policy if exists "developer_profiles_insert_own" on public.developer_profiles;
create policy "developer_profiles_insert_own" on public.developer_profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "developer_profiles_update_own" on public.developer_profiles;
create policy "developer_profiles_update_own" on public.developer_profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Published apps are visible to everyone; developers can manage their own apps.
drop policy if exists "apps_public_published_read" on public.apps;
create policy "apps_public_published_read" on public.apps for select to anon, authenticated using (status = 'published');
drop policy if exists "apps_owner_read" on public.apps;
create policy "apps_owner_read" on public.apps for select to authenticated using (auth.uid() = developer_id);
drop policy if exists "apps_owner_insert" on public.apps;
create policy "apps_owner_insert" on public.apps for insert to authenticated with check (auth.uid() = developer_id);
drop policy if exists "apps_owner_update" on public.apps;
create policy "apps_owner_update" on public.apps for update to authenticated using (auth.uid() = developer_id) with check (auth.uid() = developer_id);
drop policy if exists "apps_owner_delete" on public.apps;
create policy "apps_owner_delete" on public.apps for delete to authenticated using (auth.uid() = developer_id);

-- Version rows follow visibility/ownership of their parent app.
drop policy if exists "versions_public_approved_read" on public.app_versions;
create policy "versions_public_approved_read" on public.app_versions for select to anon, authenticated
using (review_status = 'approved' and exists (select 1 from public.apps a where a.id = app_id and a.status = 'published'));
drop policy if exists "versions_owner_read" on public.app_versions;
create policy "versions_owner_read" on public.app_versions for select to authenticated
using (exists (select 1 from public.apps a where a.id = app_id and a.developer_id = auth.uid()));
drop policy if exists "versions_owner_insert" on public.app_versions;
create policy "versions_owner_insert" on public.app_versions for insert to authenticated
with check (exists (select 1 from public.apps a where a.id = app_id and a.developer_id = auth.uid()));
drop policy if exists "versions_owner_update" on public.app_versions;
create policy "versions_owner_update" on public.app_versions for update to authenticated
using (exists (select 1 from public.apps a where a.id = app_id and a.developer_id = auth.uid()))
with check (exists (select 1 from public.apps a where a.id = app_id and a.developer_id = auth.uid()));

-- Download history: users see their own rows; inserts are restricted to authenticated users.
drop policy if exists "downloads_read_own" on public.downloads;
create policy "downloads_read_own" on public.downloads for select to authenticated using (auth.uid() = user_id);
drop policy if exists "downloads_insert_self" on public.downloads;
create policy "downloads_insert_self" on public.downloads for insert to authenticated with check (auth.uid() = user_id);

-- Purchases are created/updated by trusted server/payment functions only; buyers can read their own.
drop policy if exists "purchases_read_own" on public.purchases;
create policy "purchases_read_own" on public.purchases for select to authenticated using (auth.uid() = buyer_id);

-- Reviews: public can read visible reviews; signed-in users manage only their own.
drop policy if exists "reviews_public_visible_read" on public.reviews;
create policy "reviews_public_visible_read" on public.reviews for select to anon, authenticated using (moderation_status = 'visible');
drop policy if exists "reviews_owner_read" on public.reviews;
create policy "reviews_owner_read" on public.reviews for select to authenticated using (auth.uid() = user_id);
drop policy if exists "reviews_owner_insert" on public.reviews;
create policy "reviews_owner_insert" on public.reviews for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "reviews_owner_update" on public.reviews;
create policy "reviews_owner_update" on public.reviews for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "reviews_owner_delete" on public.reviews;
create policy "reviews_owner_delete" on public.reviews for delete to authenticated using (auth.uid() = user_id);

-- Wishlists and notifications are private to their owner.
drop policy if exists "wishlists_owner_all" on public.wishlists;
create policy "wishlists_owner_all" on public.wishlists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "notifications_owner_read" on public.notifications;
create policy "notifications_owner_read" on public.notifications for select to authenticated using (auth.uid() = user_id);
drop policy if exists "notifications_owner_update" on public.notifications;
create policy "notifications_owner_update" on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Reports: authenticated users can submit and read their own reports. Moderation is server/admin-side.
drop policy if exists "reports_submit_self" on public.reports;
create policy "reports_submit_self" on public.reports for insert to authenticated with check (auth.uid() = reporter_id);
drop policy if exists "reports_read_own" on public.reports;
create policy "reports_read_own" on public.reports for select to authenticated using (auth.uid() = reporter_id);

-- Storage buckets: listing media is public; installable build files are private.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('app-media', 'app-media', true, 10485760, array['image/png','image/jpeg','image/webp','image/svg+xml']),
  ('app-builds', 'app-builds', false, 2147483648, array['application/vnd.android.package-archive','application/octet-stream','application/zip'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "app_media_public_read" on storage.objects;
create policy "app_media_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'app-media');
drop policy if exists "app_media_owner_insert" on storage.objects;
create policy "app_media_owner_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "app_media_owner_update" on storage.objects;
create policy "app_media_owner_update" on storage.objects for update to authenticated
using (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "app_media_owner_delete" on storage.objects;
create policy "app_media_owner_delete" on storage.objects for delete to authenticated
using (bucket_id = 'app-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Private build files: developers may upload only under their own user-id folder.
drop policy if exists "app_builds_owner_read" on storage.objects;
create policy "app_builds_owner_read" on storage.objects for select to authenticated
using (bucket_id = 'app-builds' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "app_builds_owner_insert" on storage.objects;
create policy "app_builds_owner_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'app-builds' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "app_builds_owner_update" on storage.objects;
create policy "app_builds_owner_update" on storage.objects for update to authenticated
using (bucket_id = 'app-builds' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'app-builds' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "app_builds_owner_delete" on storage.objects;
create policy "app_builds_owner_delete" on storage.objects for delete to authenticated
using (bucket_id = 'app-builds' and (storage.foldername(name))[1] = auth.uid()::text);

-- No anon/authenticated direct write policy is provided for purchases or moderation decisions.
