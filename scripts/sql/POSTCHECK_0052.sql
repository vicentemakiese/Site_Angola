-- Postcheck 0052 — só leitura. Correr DEPOIS de aplicar 0052.
-- Não activa Pay. Confirma segregação financeira.

select p.code
from public.permissions p
where p.code in ('payments.manage', 'incidents.manage', 'rewards.configure')
order by p.code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'super_administrator'
  and p.code in ('finance.manage', 'payments.manage', 'finance.read')
order by p.code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'founder'
  and p.code in ('finance.manage', 'payments.manage', 'finance.read', 'rewards.configure')
order by p.code;

select code, enabled
from public.reward_programs
order by code;

select code, is_default
from public.finance_gateways
where is_default;

select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.properties'::regclass
  and conname ilike '%type%';
