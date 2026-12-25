-- Postcheck 0053/0054 — só leitura. Super Admin não pode ter finance.manage nem payments.manage.

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'super_administrator'
  and p.code in ('finance.manage', 'payments.manage', 'finance.read', 'admin.panel', 'platform.access')
order by p.code;

select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'notification_email_outbox'
  and column_name in (
    'attempt_count', 'max_attempts', 'next_attempt_at',
    'provider_message_id', 'idempotency_key', 'claimed_at'
  )
order by column_name;

select p.proname, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'claim_notification_email_batch',
    'mark_notification_email_sent',
    'mark_notification_email_failed'
  )
order by p.proname;

select code, is_default
from public.finance_gateways
where is_default;
