-- Run this in the Supabase SQL Editor AFTER applying migration
-- 20261128000300_britume_owner_role.sql.
-- Replace the email below with the exact email used by your existing BRITUME login.
-- This does not create a new account or change the user's password.

insert into public.platform_roles (user_id, role)
select p.id, 'owner'
from auth.users u
join public.profiles p on p.id = u.id
where lower(u.email) = lower('YOUR_EXISTING_LOGIN_EMAIL')
on conflict (user_id) do update set role = excluded.role;

-- Confirm that exactly your intended account has the owner role:
select u.email, pr.role, pr.created_at
from public.platform_roles pr
join auth.users u on u.id = pr.user_id;
