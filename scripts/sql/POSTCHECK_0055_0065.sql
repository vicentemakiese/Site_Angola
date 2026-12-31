-- Postcheck 0055-0065 — só leitura. Correr DEPOIS de uma aplicação futura.
-- Confirma objectos novos e que o gate de pagamentos de 0052 continua.

select 'role' as check_kind, code
from public.roles
where code = 'accountant';

select 'accountant_permission' as check_kind, p.code
from public.role_permissions rp
join public.roles r on r.id = rp.role_id
join public.permissions p on p.id = rp.permission_id
where r.code = 'accountant'
order by p.code;

select 'table' as check_kind, relname
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('institutional_document_reviews', 'operational_task_terms', 'supervisor_agents')
order by relname;

select 'column' as check_kind, table_name || '.' || column_name as name
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'user_notifications' and column_name = 'archived_at')
    or (table_name = 'property_interests' and column_name in ('visit_on', 'visit_window'))
  )
order by name;

select 'function' as check_kind, proname
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in (
    'archive_my_notifications',
    'request_property_visit',
    'founder_revoke_operational_task',
    'founder_set_operational_task_end',
    'list_operational_task_terms',
    'can_regulate_opening',
    'retire_demo_publication',
    'activate_service_provider'
  )
order by proname;

-- O gate de Dezembro tem de continuar: kuteka_pay e payments_open exigem payments.manage
select 'set_feature_flag_gate' as check_kind,
       pg_get_functiondef('public.set_feature_flag(text,boolean)'::regprocedure) as definition;

-- A política de escrita das flags não pode ter sido alargada a accountant/admin
select 'flag_write_policy' as check_kind, polname, pg_get_expr(polqual, polrelid) as using_expr
from pg_policy
where polrelid = 'public.platform_feature_flags'::regclass
order by polname;

select 'opening_flag' as check_kind, code, enabled
from public.platform_feature_flags
where code in (
  'payments_open', 'visits_open', 'reviews_open', 'providers_open', 'publications_open', 'kuteka_pay'
)
order by code;

-- payments_open tem de nascer fechado
select 'payments_open_default' as check_kind, enabled
from public.platform_feature_flags
where code = 'payments_open';

-- 0058: confirmar se a função passou a incluir demo. Isto é mudança de comportamento, não apagamento.
select 'property_visibility_fn' as check_kind,
       pg_get_functiondef('public.property_is_publicly_visible(public.properties)'::regprocedure) as definition;

select 'index' as check_kind, indexname
from pg_indexes
where schemaname = 'public'
  and indexname in (
    'properties_public_feed_idx',
    'properties_future_feed_idx',
    'property_interests_feed_idx',
    'profiles_created_feed_idx'
  )
order by indexname;

select 'provider_category_check' as check_kind, pg_get_constraintdef(oid) as definition
from pg_constraint
where conname = 'service_providers_category_check';
