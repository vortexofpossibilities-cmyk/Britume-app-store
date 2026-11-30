-- BRITUME APP STORE: assign the existing login as the single platform owner.
-- Run this in Supabase SQL Editor for project msorkakhtpxhthapnies.
-- This does not create a new Auth account or change the password.

do $$
declare
  target_user_id uuid;
begin
  select u.id
    into target_user_id
  from auth.users as u
  where lower(u.email) = lower('Heavenlyaltarministry@gmail.com')
  limit 1;

  if target_user_id is null then
    raise exception 'No existing Supabase Auth account was found for Heavenlyaltarministry@gmail.com. Sign in or register with that email first, then run this SQL again.';
  end if;

  -- Ensure the profile row exists because platform_roles references profiles(id).
  insert into public.profiles (id)
  values (target_user_id)
  on conflict (id) do nothing;

  insert into public.platform_roles (user_id, role)
  values (target_user_id, 'owner')
  on conflict (user_id) do update
    set role = excluded.role;
end;
$$;

-- Verification: this should return Heavenlyaltarministry@gmail.com | owner.
select u.email, pr.role, pr.created_at
from public.platform_roles as pr
join auth.users as u on u.id = pr.user_id
where lower(u.email) = lower('Heavenlyaltarministry@gmail.com');
