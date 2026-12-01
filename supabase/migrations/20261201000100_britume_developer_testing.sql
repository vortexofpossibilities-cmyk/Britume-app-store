-- BRITUME Developer Console: onboarding, screenshots, closed testing and release requests.
create table if not exists public.developer_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  completed boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.developer_onboarding enable row level security;
drop policy if exists "developer onboarding own rows" on public.developer_onboarding;
create policy "developer onboarding own rows" on public.developer_onboarding for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);

create table if not exists public.app_screenshots (
 id uuid primary key default gen_random_uuid(), app_id uuid not null references public.apps(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, storage_path text not null,
 display_order integer not null default 0, created_at timestamptz not null default now()
);
alter table public.app_screenshots enable row level security;
drop policy if exists "screenshots owner manage" on public.app_screenshots;
create policy "screenshots owner manage" on public.app_screenshots for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
drop policy if exists "screenshots public read" on public.app_screenshots;
create policy "screenshots public read" on public.app_screenshots for select to anon, authenticated using (true);

create table if not exists public.closed_tests (
 id uuid primary key default gen_random_uuid(), app_id uuid not null unique references public.apps(id) on delete cascade,
 developer_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'collecting' check(status in ('collecting','running','completed','cancelled')),
 started_at timestamptz, ends_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.closed_testers (
 id uuid primary key default gen_random_uuid(), test_id uuid not null references public.closed_tests(id) on delete cascade,
 tester_id uuid not null references auth.users(id) on delete cascade, joined_at timestamptz not null default now(),
 unique(test_id,tester_id)
);
alter table public.closed_tests enable row level security;
alter table public.closed_testers enable row level security;
drop policy if exists "developer sees own tests" on public.closed_tests;
create policy "developer sees own tests" on public.closed_tests for select to authenticated using (auth.uid()=developer_id);
drop policy if exists "developer creates own tests" on public.closed_tests;
create policy "developer creates own tests" on public.closed_tests for insert to authenticated with check (auth.uid()=developer_id and exists(select 1 from public.apps a where a.id=app_id and a.developer_id=auth.uid()));
drop policy if exists "testers see counts" on public.closed_testers;
create policy "testers see counts" on public.closed_testers for select to authenticated using (true);

create or replace function public.join_britume_closed_test(p_test_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare t public.closed_tests; n integer;
begin
 if auth.uid() is null then raise exception 'Sign in to join this test.'; end if;
 select * into t from public.closed_tests where id=p_test_id for update;
 if not found then raise exception 'Testing invitation not found.'; end if;
 if t.developer_id=auth.uid() then raise exception 'The developer cannot join their own test.'; end if;
 if t.status in ('completed','cancelled') then raise exception 'This test is no longer accepting testers.'; end if;
 insert into public.closed_testers(test_id,tester_id) values(p_test_id,auth.uid()) on conflict(test_id,tester_id) do nothing;
 select count(*) into n from public.closed_testers where test_id=p_test_id;
 if n>=5 and t.started_at is null then
   update public.closed_tests set status='running',started_at=now(),ends_at=now()+interval '7 days' where id=p_test_id;
 elsif n<5 then
   update public.closed_tests set status='collecting' where id=p_test_id;
 end if;
 return jsonb_build_object('testers',n,'required',5,'started_at',(select started_at from public.closed_tests where id=p_test_id),'ends_at',(select ends_at from public.closed_tests where id=p_test_id));
end; $$;
grant execute on function public.join_britume_closed_test(uuid) to authenticated;

create table if not exists public.release_requests (
 id uuid primary key default gen_random_uuid(), app_id uuid not null references public.apps(id) on delete cascade,
 developer_id uuid not null references auth.users(id) on delete cascade, answers jsonb not null default '{}'::jsonb,
 status text not null default 'pending' check(status in ('pending','approved','rejected')), requested_at timestamptz not null default now()
);
alter table public.release_requests enable row level security;
drop policy if exists "developer submits release requests" on public.release_requests;
create policy "developer submits release requests" on public.release_requests for insert to authenticated with check(auth.uid()=developer_id and exists(select 1 from public.apps a where a.id=app_id and a.developer_id=auth.uid()));
drop policy if exists "developer views own release requests" on public.release_requests;
create policy "developer views own release requests" on public.release_requests for select to authenticated using(auth.uid()=developer_id);
