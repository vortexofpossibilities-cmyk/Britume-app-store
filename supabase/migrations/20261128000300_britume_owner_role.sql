-- BRITUME-APP-STORE: secure platform owner role.
-- Run after the foundation and advertisements migrations.
-- Owner assignments are made manually by a trusted project administrator in SQL Editor.

create table if not exists public.platform_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner')),
  created_at timestamptz not null default now()
);

alter table public.platform_roles enable row level security;

drop policy if exists "platform_roles_read_own" on public.platform_roles;
create policy "platform_roles_read_own"
  on public.platform_roles
  for select to authenticated
  using (auth.uid() = user_id);

-- SECURITY DEFINER prevents recursive RLS evaluation when policies consult the role table.
create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_roles pr
    where pr.user_id = (select auth.uid())
      and pr.role = 'owner'
  );
$$;

revoke all on function public.is_platform_owner() from public;
grant execute on function public.is_platform_owner() to authenticated;

-- Owner read access for the initial administration dashboard.
drop policy if exists "owner_read_all_profiles" on public.profiles;
create policy "owner_read_all_profiles" on public.profiles
  for select to authenticated using ((select public.is_platform_owner()));

drop policy if exists "owner_read_all_developer_profiles" on public.developer_profiles;
create policy "owner_read_all_developer_profiles" on public.developer_profiles
  for select to authenticated using ((select public.is_platform_owner()));

drop policy if exists "owner_read_all_apps" on public.apps;
create policy "owner_read_all_apps" on public.apps
  for select to authenticated using ((select public.is_platform_owner()));

drop policy if exists "owner_update_apps" on public.apps;
create policy "owner_update_apps" on public.apps
  for update to authenticated
  using ((select public.is_platform_owner()))
  with check ((select public.is_platform_owner()));

drop policy if exists "owner_read_all_reports" on public.reports;
create policy "owner_read_all_reports" on public.reports
  for select to authenticated using ((select public.is_platform_owner()));

drop policy if exists "owner_read_all_purchases" on public.purchases;
create policy "owner_read_all_purchases" on public.purchases
  for select to authenticated using ((select public.is_platform_owner()));

comment on table public.platform_roles is
  'Privileged BRITUME platform roles. Owner assignments must be made through trusted SQL, never by client signup.';
