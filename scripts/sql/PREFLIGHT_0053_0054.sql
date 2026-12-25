-- Preflight 0053/0054 — só leitura. Correr depois da 0052 e antes de 0053/0054.

select to_regclass('public.notification_email_outbox') as email_outbox,
       to_regclass('public.user_permission_grants') as grants_table,
       to_regprocedure('public.claim_notification_email_batch(integer)') as claim_rpc_0053;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'super_administrator'
  and p.code in ('finance.manage', 'payments.manage', 'finance.read', 'admin.panel')
order by p.code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'client'
  and p.code in ('platform.access', 'housing.explore', 'trust.manage')
order by p.code;
