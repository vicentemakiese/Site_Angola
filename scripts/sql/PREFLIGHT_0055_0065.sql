-- Preflight 0055-0065 — só leitura. Não aplica migrations.
-- Correr ANTES de qualquer aplicação futura. Recusa seguir se 0052-0054 não estiverem presentes
-- ou se os números 0055-0065 já existirem com outro conteúdo no histórico local.

-- 1. Funções e tabelas de que 0055-0065 dependem
select 'dep_function' as check_kind, p.proname as name,
       case when p.oid is null then 'MISSING' else 'ok' end as status
from (values
  ('is_platform_owner'),
  ('is_founder'),
  ('user_has_permission'),
  ('user_has_founder_or_permission'),
  ('user_can_manage_payments'),
  ('user_can_operate_finance'),
  ('record_user_activity'),
  ('write_audit_event'),
  ('write_audit_log'),
  ('express_property_interest'),
  ('notify_user'),
  ('set_feature_flag'),
  ('property_is_publicly_visible')
) as needed(proname)
left join pg_proc p
  on p.proname = needed.proname
 and p.pronamespace = 'public'::regnamespace
order by needed.proname;

select 'dep_table' as check_kind, needed.relname as name,
       case when c.oid is null then 'MISSING' else 'ok' end as status
from (values
  ('roles'),
  ('role_permissions'),
  ('user_roles'),
  ('permissions'),
  ('user_notifications'),
  ('service_providers'),
  ('properties'),
  ('property_interests'),
  ('platform_feature_flags'),
  ('beta_feedback'),
  ('profiles'),
  ('trust_documents')
) as needed(relname)
left join pg_class c
  on c.relname = needed.relname
 and c.relnamespace = 'public'::regnamespace
order by needed.relname;

-- 2. 0052 tem de estar presente: payments.manage e o gate de kuteka_pay
select '0052_permission' as check_kind, code,
       case when code is null then 'MISSING' else 'ok' end as status
from public.permissions
where code = 'payments.manage';

select '0052_set_feature_flag_payments' as check_kind,
       pg_get_functiondef('public.set_feature_flag(text,boolean)'::regprocedure) as definition;

-- 3. Objectos que 0055-0065 vão criar ainda não devem existir, ou podem ser reaplicados
select 'new_object' as check_kind, needed.name,
       case
         when needed.kind = 'table' and to_regclass('public.' || needed.name) is not null then 'already_present'
         when needed.kind = 'function' and exists (
           select 1 from pg_proc p
           where p.proname = needed.name and p.pronamespace = 'public'::regnamespace
         ) then 'already_present'
         when needed.kind = 'column' and exists (
           select 1 from information_schema.columns
           where table_schema = 'public'
             and table_name = split_part(needed.name, '.', 1)
             and column_name = split_part(needed.name, '.', 2)
         ) then 'already_present'
         else 'absent'
       end as status
from (values
  ('table', 'institutional_document_reviews'),
  ('table', 'operational_task_terms'),
  ('table', 'supervisor_agents'),
  ('function', 'archive_my_notifications'),
  ('function', 'request_property_visit'),
  ('function', 'founder_revoke_operational_task'),
  ('function', 'can_regulate_opening'),
  ('column', 'user_notifications.archived_at'),
  ('column', 'property_interests.visit_on')
) as needed(kind, name)
order by needed.name;

-- 4. Papel contabilista: pode ainda não existir
select 'role_accountant' as check_kind,
       coalesce((select code from public.roles where code = 'accountant'), 'absent') as status;

-- 5. Visibilidade actual de imóveis demo (0042 exclui demo; 0058 passa a incluir)
select 'property_visibility_fn' as check_kind,
       pg_get_functiondef('public.property_is_publicly_visible(public.properties)'::regprocedure) as definition;

-- 6. Política actual de escrita das flags (0020: finance.manage). 0062 corrigida não a substitui.
select 'flag_write_policy' as check_kind, polname, pg_get_expr(polqual, polrelid) as using_expr
from pg_policy
where polrelid = 'public.platform_feature_flags'::regclass
order by polname;

-- 7. Colunas exigidas pelos índices 0063
select 'column' as check_kind, table_name || '.' || column_name as name,
       case when column_name is null then 'MISSING' else 'ok' end as status
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'properties' and column_name in ('is_demo', 'expected_available_on', 'deleted_at'))
    or (table_name = 'service_providers' and column_name = 'category')
  )
order by name;
