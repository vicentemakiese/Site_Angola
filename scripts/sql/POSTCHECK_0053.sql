-- Postcheck 0053 — só leitura. Correr DEPOIS de 0053 e ANTES de 0054.
-- Super Admin: admin.panel + finance.read; sem finance.manage nem payments.manage.

select to_regprocedure('public.claim_notification_email_batch(integer)') as claim_rpc,
       to_regprocedure('public.mark_notification_email_sent(uuid)') as mark_sent_0053,
       to_regprocedure('public.mark_notification_email_failed(uuid, text)') as mark_failed;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'super_administrator'
  and p.code in (
    'finance.manage', 'payments.manage', 'finance.read', 'admin.panel', 'platform.access'
  )
order by p.code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'client'
  and p.code in ('platform.access', 'housing.explore', 'trust.manage')
order by p.code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'patrimonial_partner'
  and p.code in ('platform.access', 'housing.explore', 'trust.manage')
order by p.code;

select code, is_default
from public.finance_gateways
where is_default;
