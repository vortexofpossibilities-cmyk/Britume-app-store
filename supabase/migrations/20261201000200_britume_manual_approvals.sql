-- BRITUME APP STORE: manual owner approval for closed testing and public release.
-- Run after 20261201000100_britume_developer_testing.sql and owner-role migration.

alter table public.closed_tests
  add column if not exists approval_status text not null default 'pending'
  check (approval_status in ('pending','approved','rejected')),
  add column if not exists approval_note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id);

alter table public.release_requests
  add column if not exists approval_note text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id);

-- Only the owner can see and review all submissions.
drop policy if exists "owner_read_closed_tests" on public.closed_tests;
create policy "owner_read_closed_tests" on public.closed_tests
  for select to authenticated using ((select public.is_platform_owner()));
drop policy if exists "owner_update_closed_tests" on public.closed_tests;
create policy "owner_update_closed_tests" on public.closed_tests
  for update to authenticated using ((select public.is_platform_owner()))
  with check ((select public.is_platform_owner()));
drop policy if exists "owner_read_release_requests" on public.release_requests;
create policy "owner_read_release_requests" on public.release_requests
  for select to authenticated using ((select public.is_platform_owner()));
drop policy if exists "owner_update_release_requests" on public.release_requests;
create policy "owner_update_release_requests" on public.release_requests
  for update to authenticated using ((select public.is_platform_owner()))
  with check ((select public.is_platform_owner()));

-- A developer may not mark their own app published or otherwise change moderation status.
create or replace function public.britume_protect_app_publication()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.is_platform_owner() then
    if tg_op = 'INSERT' and new.status <> 'draft' then
      raise exception 'New apps must start as drafts and require BRITUME owner review.';
    end if;
    if tg_op = 'UPDATE' and new.status is distinct from old.status then
      raise exception 'Only the BRITUME owner can change an app publication status.';
    end if;
    if tg_op = 'UPDATE' and new.published_at is distinct from old.published_at then
      raise exception 'Only the BRITUME owner can publish an app.';
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists britume_protect_app_publication on public.apps;
create trigger britume_protect_app_publication
before insert or update on public.apps
for each row execute function public.britume_protect_app_publication();

-- The owner explicitly approves or rejects a closed test. Approval is required before join RPC works.
create or replace function public.britume_review_closed_test(p_test_id uuid, p_decision text, p_note text default null)
returns public.closed_tests language plpgsql security definer set search_path=public as $$
declare result public.closed_tests;
begin
  if not public.is_platform_owner() then raise exception 'Only the BRITUME owner can review closed testing.'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Choose approved or rejected.'; end if;
  update public.closed_tests
    set approval_status=p_decision, approval_note=nullif(trim(p_note),''), reviewed_at=now(), reviewed_by=auth.uid()
    where id=p_test_id and started_at is null
    returning * into result;
  if not found then raise exception 'Closed test was not found or has already started.'; end if;
  return result;
end; $$;
revoke all on function public.britume_review_closed_test(uuid,text,text) from public;
grant execute on function public.britume_review_closed_test(uuid,text,text) to authenticated;

-- Public release is never automatic. Owner approval publishes only after the 5-tester, 7-day test.
create or replace function public.britume_review_public_release(p_request_id uuid, p_decision text, p_note text default null)
returns public.release_requests language plpgsql security definer set search_path=public as $$
declare req public.release_requests; testrow public.closed_tests;
begin
  if not public.is_platform_owner() then raise exception 'Only the BRITUME owner can review public releases.'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Choose approved or rejected.'; end if;
  select * into req from public.release_requests where id=p_request_id for update;
  if not found then raise exception 'Release request not found.'; end if;
  if req.status <> 'pending' then raise exception 'This release request has already been reviewed.'; end if;
  if p_decision='approved' then
    select * into testrow from public.closed_tests where app_id=req.app_id and approval_status='approved' for update;
    if not found or testrow.started_at is null or testrow.ends_at is null or testrow.ends_at > now() then
      raise exception 'Public release cannot be approved until the approved closed test has completed its full 7 days.';
    end if;
    update public.apps set status='published', published_at=now(), updated_at=now() where id=req.app_id and developer_id=req.developer_id;
    if not found then raise exception 'The developer app could not be found.'; end if;
    update public.closed_tests set status='completed' where id=testrow.id;
  end if;
  update public.release_requests
    set status=p_decision, approval_note=nullif(trim(p_note),''), reviewed_at=now(), reviewed_by=auth.uid()
    where id=p_request_id returning * into req;
  return req;
end; $$;
revoke all on function public.britume_review_public_release(uuid,text,text) from public;
grant execute on function public.britume_review_public_release(uuid,text,text) to authenticated;

-- Replace the earlier join function so testers cannot join before owner approval.
create or replace function public.join_britume_closed_test(p_test_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare t public.closed_tests; n integer;
begin
 if auth.uid() is null then raise exception 'Sign in to join this test.'; end if;
 select * into t from public.closed_tests where id=p_test_id for update;
 if not found then raise exception 'Testing invitation not found.'; end if;
 if t.approval_status <> 'approved' then raise exception 'This closed test is waiting for BRITUME owner approval.'; end if;
 if t.developer_id=auth.uid() then raise exception 'The developer cannot join their own test.'; end if;
 if t.status in ('completed','cancelled') then raise exception 'This test is no longer accepting testers.'; end if;
 insert into public.closed_testers(test_id,tester_id) values(p_test_id,auth.uid()) on conflict(test_id,tester_id) do nothing;
 select count(*) into n from public.closed_testers where test_id=p_test_id;
 if n>=5 and t.started_at is null then
   update public.closed_tests set status='running',started_at=now(),ends_at=now()+interval '7 days' where id=p_test_id;
 end if;
 return jsonb_build_object('testers',n,'required',5,'started_at',(select started_at from public.closed_tests where id=p_test_id),'ends_at',(select ends_at from public.closed_tests where id=p_test_id));
end; $$;
revoke all on function public.join_britume_closed_test(uuid) from public;
grant execute on function public.join_britume_closed_test(uuid) to authenticated;

comment on column public.closed_tests.approval_status is 'Manual BRITUME owner approval is required before closed testing begins.';
comment on table public.release_requests is 'Public release requests require explicit BRITUME owner approval.';

-- Protect review fields on initial inserts as well as later updates.
create or replace function public.britume_protect_review_fields()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if not public.is_platform_owner() then
    if tg_table_name='closed_tests' then
      if tg_op='INSERT' then
        new.approval_status := 'pending'; new.approval_note := null; new.reviewed_at := null; new.reviewed_by := null;
      elsif new.approval_status is distinct from old.approval_status
         or new.approval_note is distinct from old.approval_note
         or new.reviewed_at is distinct from old.reviewed_at
         or new.reviewed_by is distinct from old.reviewed_by then
        raise exception 'Only the BRITUME owner can review a closed test.';
      end if;
    elsif tg_table_name='release_requests' then
      if tg_op='INSERT' then
        new.status := 'pending'; new.approval_note := null; new.reviewed_at := null; new.reviewed_by := null;
      elsif new.status is distinct from old.status
         or new.approval_note is distinct from old.approval_note
         or new.reviewed_at is distinct from old.reviewed_at
         or new.reviewed_by is distinct from old.reviewed_by then
        raise exception 'Only the BRITUME owner can review a public release.';
      end if;
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists britume_protect_closed_test_review on public.closed_tests;
create trigger britume_protect_closed_test_review before insert or update on public.closed_tests
for each row execute function public.britume_protect_review_fields();
drop trigger if exists britume_protect_release_review on public.release_requests;
create trigger britume_protect_release_review before insert or update on public.release_requests
for each row execute function public.britume_protect_review_fields();

-- Tighten the developer insert policy: clients cannot create pre-approved or pre-started tests.
drop policy if exists "developer creates own tests" on public.closed_tests;
create policy "developer creates own tests" on public.closed_tests
for insert to authenticated
with check (
  auth.uid()=developer_id
  and approval_status='pending'
  and status='collecting'
  and started_at is null
  and ends_at is null
  and exists(select 1 from public.apps a where a.id=app_id and a.developer_id=auth.uid())
);
