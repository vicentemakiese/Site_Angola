-- Preflight 0054 — só leitura. Correr depois da 0053 e antes da 0054.

select to_regclass('public.notification_email_outbox') as email_outbox,
       to_regprocedure('public.claim_notification_email_batch(integer)') as claim_rpc_0053,
       to_regprocedure('public.mark_notification_email_sent(uuid)') as mark_sent_0053;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'super_administrator'
  and p.code in ('finance.manage', 'payments.manage', 'finance.read', 'admin.panel')
order by p.code;
