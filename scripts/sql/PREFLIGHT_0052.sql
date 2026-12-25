-- Preflight 0052 — só leitura. Não altera dados.
-- Correr no SQL editor ANTES de aplicar 0052.

select current_database() as database_name, now() as checked_at;

select code
from public.permissions
where code in ('finance.manage', 'finance.read', 'payments.manage', 'founder.manage')
order by code;

select r.code as role_code, p.code as permission_code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code in ('founder', 'co_founder', 'super_administrator')
  and p.code in ('finance.manage', 'finance.read', 'payments.manage', 'founder.manage')
order by r.code, p.code;

select to_regclass('public.user_permission_grants') as grants_table,
       to_regclass('public.notification_email_outbox') as email_outbox,
       to_regclass('public.operational_incidents') as incidents_table,
       to_regclass('public.reward_programs') as rewards_table;

select code, enabled, operational_status
from public.platform_feature_flags
where code = 'kuteka_pay';

select code, is_default, active
from public.finance_gateways
order by code;

select exists (
  select 1
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'is_platform_owner'
) as has_is_platform_owner;
