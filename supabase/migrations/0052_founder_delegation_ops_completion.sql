-- 0052: Founder granular delegation, financial segregation, lodging types,
-- incidents, configurable rewards (off), transactional email outbox.
-- Additive. Does not activate real Pay, custody, Growth, Board or AGT.
-- Does not invent commission rates or reward percentages.

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. Permission catalog + financial segregation
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.permissions (code, description)
values
  ('payments.manage', 'Activar, desactivar ou modificar Kuteka Pay e gateways'),
  ('incidents.manage', 'Registar e tratar incidentes operacionais'),
  ('rewards.configure', 'Configurar regras de recompensas (sem activar produto público)')
on conflict (code) do update
set description = excluded.description,
    updated_at = timezone('utc', now());

-- Super Admin keeps finance.read (consulta) and loses automatic finance.manage.
delete from public.role_permissions rp
using public.roles r, public.permissions p
where rp.role_id = r.id
  and rp.permission_id = p.id
  and r.code = 'super_administrator'
  and p.code = 'finance.manage';

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'founder'
  and p.code in ('payments.manage', 'incidents.manage', 'rewards.configure', 'finance.manage', 'finance.read')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code in ('administrator', 'super_administrator', 'supervisor')
  and p.code = 'incidents.manage'
on conflict do nothing;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. Per-user grants (reversible delegation)
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.user_permission_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  permission_code text not null references public.permissions (code),
  granted_by uuid not null references auth.users (id),
  reason text not null,
  granted_at timestamptz not null default timezone('utc', now()),
  revoked_at timestamptz,
  revoked_by uuid references auth.users (id),
  revoke_reason text
);

create unique index if not exists user_permission_grants_active_uidx
  on public.user_permission_grants (user_id, permission_code)
  where revoked_at is null;

create index if not exists user_permission_grants_user_idx
  on public.user_permission_grants (user_id);

alter table public.user_permission_grants enable row level security;

drop policy if exists user_permission_grants_select on public.user_permission_grants;
create policy user_permission_grants_select
  on public.user_permission_grants for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_platform_owner(auth.uid())
    or public.user_has_permission(auth.uid(), 'founder.manage')
    or public.user_has_permission(auth.uid(), 'audit.read')
  );

revoke all on public.user_permission_grants from public, anon, authenticated;
grant select on public.user_permission_grants to authenticated;
grant all on public.user_permission_grants to service_role;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. Permission resolution includes active grants
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.user_has_permission(p_user_id uuid, p_permission_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    inner join public.roles r on r.id = ur.role_id
    inner join public.role_permissions rp on rp.role_id = r.id
    inner join public.permissions p on p.id = rp.permission_id
    where ur.user_id = p_user_id
      and p.code = p_permission_code
      and r.deleted_at is null
      and p.deleted_at is null
  )
  or exists (
    select 1
    from public.user_permission_grants g
    join public.permissions p on p.code = g.permission_code
    where g.user_id = p_user_id
      and g.permission_code = p_permission_code
      and g.revoked_at is null
      and p.deleted_at is null
  );
$$;

create or replace function public.get_user_permission_codes(p_user_id uuid)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and auth.uid() is distinct from p_user_id
     and not public.user_has_permission(auth.uid(), 'admin.panel') then
    return '{}'::text[];
  end if;

  return coalesce(
    (
      select array_agg(distinct code order by code)
      from (
        select p.code
        from public.user_roles ur
        inner join public.roles r on r.id = ur.role_id
        inner join public.role_permissions rp on rp.role_id = r.id
        inner join public.permissions p on p.id = rp.permission_id
        where ur.user_id = p_user_id
          and r.deleted_at is null
          and p.deleted_at is null
        union
        select g.permission_code
        from public.user_permission_grants g
        join public.permissions p on p.code = g.permission_code
        where g.user_id = p_user_id
          and g.revoked_at is null
          and p.deleted_at is null
      ) codes
    ),
    '{}'::text[]
  );
end;
$$;

create or replace function public.user_can_manage_payments(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_owner(p_user_id)
      or public.user_has_permission(p_user_id, 'payments.manage');
$$;

create or replace function public.user_can_operate_finance(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_owner(p_user_id)
      or public.user_has_permission(p_user_id, 'finance.manage');
$$;

revoke all on function public.user_can_manage_payments(uuid) from public;
revoke all on function public.user_can_operate_finance(uuid) from public;
grant execute on function public.user_can_manage_payments(uuid) to authenticated, service_role;
grant execute on function public.user_can_operate_finance(uuid) to authenticated, service_role;

-- Co-Founder remains institutional (is_founder) but is not a payment authority.
create or replace function public.user_is_institutional_founder(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_owner(p_user_id)
      or exists (
        select 1
        from public.user_roles ur
        join public.roles r on r.id = ur.role_id
        where ur.user_id = p_user_id
          and r.code = 'founder'
          and r.deleted_at is null
      );
$$;

revoke all on function public.user_is_institutional_founder(uuid) from public;
grant execute on function public.user_is_institutional_founder(uuid) to authenticated, service_role;

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. Grant / revoke RPCs + role revoke
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.founder_grant_permission(
  p_user_id uuid,
  p_permission_code text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_code text := trim(coalesce(p_permission_code, ''));
  v_financial boolean;
  v_id uuid;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if not (
    public.is_platform_owner(v_actor)
    or public.user_is_institutional_founder(v_actor)
  ) then
    raise exception 'founder required';
  end if;
  if exists (
    select 1 from auth.users u where u.id = p_user_id and u.email ilike 'demo.%@kuteka.local'
  ) then
    raise exception 'cannot grant permissions to system demo accounts';
  end if;
  if not exists (select 1 from public.permissions where code = v_code and deleted_at is null) then
    raise exception 'unknown permission';
  end if;

  v_financial := v_code in ('finance.manage', 'payments.manage', 'rewards.configure');
  if v_financial and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can grant financial permissions';
  end if;
  if v_code = 'founder.manage' and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can grant founder.manage';
  end if;

  insert into public.user_permission_grants (user_id, permission_code, granted_by, reason)
  values (p_user_id, v_code, v_actor, trim(p_reason))
  on conflict do nothing;

  select id into v_id
  from public.user_permission_grants
  where user_id = p_user_id and permission_code = v_code and revoked_at is null
  order by granted_at desc
  limit 1;

  perform public.write_audit_event(
    'delegation.grant',
    'user_permission_grant',
    coalesce(v_id::text, p_user_id::text),
    jsonb_build_object('userId', p_user_id, 'permission', v_code),
    trim(p_reason),
    null,
    jsonb_build_object('permission', v_code, 'userId', p_user_id),
    null,
    null
  );

  return jsonb_build_object('ok', true, 'grantId', v_id, 'permission', v_code);
end;
$$;

create or replace function public.founder_revoke_permission(
  p_user_id uuid,
  p_permission_code text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_code text := trim(coalesce(p_permission_code, ''));
  v_financial boolean;
  v_id uuid;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if not (
    public.is_platform_owner(v_actor)
    or public.user_is_institutional_founder(v_actor)
  ) then
    raise exception 'founder required';
  end if;

  v_financial := v_code in ('finance.manage', 'payments.manage', 'rewards.configure');
  if v_financial and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can revoke financial permissions';
  end if;

  update public.user_permission_grants
  set revoked_at = timezone('utc', now()),
      revoked_by = v_actor,
      revoke_reason = trim(p_reason)
  where user_id = p_user_id
    and permission_code = v_code
    and revoked_at is null
  returning id into v_id;

  if v_id is null then
    raise exception 'active grant not found';
  end if;

  perform public.write_audit_event(
    'delegation.revoke',
    'user_permission_grant',
    v_id::text,
    jsonb_build_object('userId', p_user_id, 'permission', v_code),
    trim(p_reason),
    jsonb_build_object('permission', v_code, 'active', true),
    jsonb_build_object('permission', v_code, 'active', false),
    null,
    null
  );

  return jsonb_build_object('ok', true, 'grantId', v_id, 'permission', v_code);
end;
$$;

create or replace function public.founder_list_permission_grants(p_user_id uuid default null)
returns table (
  id uuid,
  user_id uuid,
  permission_code text,
  granted_by uuid,
  reason text,
  granted_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if not (
    public.is_platform_owner(auth.uid())
    or public.is_founder(auth.uid())
    or public.user_has_permission(auth.uid(), 'audit.read')
    or public.user_has_permission(auth.uid(), 'founder.manage')
  ) then
    raise exception 'founder or audit.read required';
  end if;

  return query
  select g.id, g.user_id, g.permission_code, g.granted_by, g.reason,
         g.granted_at, g.revoked_at, g.revoked_by, g.revoke_reason
  from public.user_permission_grants g
  where p_user_id is null or g.user_id = p_user_id
  order by g.granted_at desc
  limit 200;
end;
$$;

create or replace function public.founder_revoke_role(
  p_user_id uuid,
  p_role_code text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_role text := trim(coalesce(p_role_code, ''));
  v_before text[];
  v_after text[];
  v_role_id uuid;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if v_role not in (
    'founder', 'co_founder', 'super_administrator', 'administrator', 'supervisor', 'auditor'
  ) then
    raise exception 'invalid role';
  end if;
  if public.is_platform_owner(p_user_id) and v_role in ('founder', 'super_administrator') then
    raise exception 'cannot revoke owner institutional roles';
  end if;
  if v_role in ('founder', 'co_founder') and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can revoke founder roles';
  end if;
  if not (
    public.is_platform_owner(v_actor)
    or public.user_is_institutional_founder(v_actor)
  ) then
    raise exception 'founder required';
  end if;

  select coalesce(array_agg(r.code order by r.code), '{}') into v_before
  from public.user_roles ur join public.roles r on r.id = ur.role_id
  where ur.user_id = p_user_id;

  select id into v_role_id from public.roles where code = v_role;
  delete from public.user_roles where user_id = p_user_id and role_id = v_role_id;

  if v_role = 'co_founder' then
    update public.founders
    set is_founder = exists (
      select 1 from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = p_user_id and r.code = 'founder'
    )
    where user_id = p_user_id and is_owner = false;
  end if;
  if v_role = 'founder' then
    update public.founders
    set is_founder = false
    where user_id = p_user_id and is_owner = false;
  end if;

  select coalesce(array_agg(r.code order by r.code), '{}') into v_after
  from public.user_roles ur join public.roles r on r.id = ur.role_id
  where ur.user_id = p_user_id;

  perform public.write_audit_event(
    'institutional.revoke_role',
    'user',
    p_user_id::text,
    jsonb_build_object('role', v_role),
    trim(p_reason),
    jsonb_build_object('roles', v_before),
    jsonb_build_object('roles', v_after),
    null,
    null
  );

  return jsonb_build_object('userId', p_user_id, 'role', v_role, 'rolesBefore', v_before, 'rolesAfter', v_after);
end;
$$;

revoke all on function public.founder_grant_permission(uuid, text, text) from public;
revoke all on function public.founder_revoke_permission(uuid, text, text) from public;
revoke all on function public.founder_list_permission_grants(uuid) from public;
revoke all on function public.founder_revoke_role(uuid, text, text) from public;
grant execute on function public.founder_grant_permission(uuid, text, text) to authenticated;
grant execute on function public.founder_revoke_permission(uuid, text, text) to authenticated;
grant execute on function public.founder_list_permission_grants(uuid) to authenticated;
grant execute on function public.founder_revoke_role(uuid, text, text) to authenticated;

-- Unique grant insert: ON CONFLICT DO NOTHING needs a matching constraint.
-- Partial unique index cannot be used as ON CONFLICT target in older PG without
-- inference; handle duplicates explicitly.
create or replace function public.founder_grant_permission(
  p_user_id uuid,
  p_permission_code text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_code text := trim(coalesce(p_permission_code, ''));
  v_financial boolean;
  v_id uuid;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if not (
    public.is_platform_owner(v_actor)
    or public.user_is_institutional_founder(v_actor)
  ) then
    raise exception 'founder required';
  end if;
  if exists (
    select 1 from auth.users u where u.id = p_user_id and u.email ilike 'demo.%@kuteka.local'
  ) then
    raise exception 'cannot grant permissions to system demo accounts';
  end if;
  if not exists (select 1 from public.permissions where code = v_code and deleted_at is null) then
    raise exception 'unknown permission';
  end if;

  v_financial := v_code in ('finance.manage', 'payments.manage', 'rewards.configure');
  if v_financial and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can grant financial permissions';
  end if;
  if v_code = 'founder.manage' and not public.is_platform_owner(v_actor) then
    raise exception 'only platform owner can grant founder.manage';
  end if;

  select id into v_id
  from public.user_permission_grants
  where user_id = p_user_id and permission_code = v_code and revoked_at is null;

  if v_id is null then
    insert into public.user_permission_grants (user_id, permission_code, granted_by, reason)
    values (p_user_id, v_code, v_actor, trim(p_reason))
    returning id into v_id;
  end if;

  perform public.write_audit_event(
    'delegation.grant',
    'user_permission_grant',
    v_id::text,
    jsonb_build_object('userId', p_user_id, 'permission', v_code),
    trim(p_reason),
    null,
    jsonb_build_object('permission', v_code, 'userId', p_user_id),
    null,
    null
  );

  return jsonb_build_object('ok', true, 'grantId', v_id, 'permission', v_code);
end;
$$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. Payment / flag / commission gates
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.set_feature_flag(p_code text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;
  if p_code = 'kuteka_pay' then
    if not public.user_can_manage_payments(v_actor) then
      raise exception 'payments.manage required';
    end if;
  elsif not (
    public.user_can_operate_finance(v_actor)
    or public.user_has_permission(v_actor, 'founder.manage')
  ) then
    raise exception 'finance.manage required';
  end if;

  update public.platform_feature_flags
  set enabled = p_enabled,
      updated_at = timezone('utc', now()),
      updated_by = v_actor
  where code = p_code;
  if not found then
    raise exception 'flag not found';
  end if;
  perform public.write_audit_log(
    'feature_flag.updated',
    'platform_feature_flag',
    p_code,
    jsonb_build_object('enabled', p_enabled)
  );
end;
$$;

create or replace function public.kuteka_pay_set_default_gateway(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_id uuid;
  v_code text := lower(trim(coalesce(p_code, '')));
begin
  if v_actor is null or not public.user_can_manage_payments(v_actor) then
    raise exception 'payments.manage required';
  end if;

  if v_code is distinct from 'sandbox' then
    raise exception 'beta sandbox only: default gateway must remain sandbox';
  end if;

  select id into v_id
  from public.finance_gateways
  where code = v_code and deleted_at is null;
  if not found then
    raise exception 'gateway % not found', p_code;
  end if;

  update public.finance_gateways set is_default = false where is_default;
  update public.finance_gateways
  set is_default = true, active = true, updated_by = v_actor
  where id = v_id;

  perform public.write_audit_log(
    'kuteka_pay.default_gateway_set',
    'finance_gateway',
    v_id::text,
    jsonb_build_object('code', v_code, 'betaLock', true)
  );

  return jsonb_build_object('ok', true, 'gatewayCode', v_code);
end;
$$;

create or replace function public.finance_set_commission(
  p_code text,
  p_label text,
  p_category text,
  p_take_rate_pct numeric default null,
  p_fixed_amount numeric default null,
  p_payer_side text default 'provider',
  p_currency text default 'AOA',
  p_active boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_id uuid;
begin
  if v_actor is null or not public.user_can_operate_finance(v_actor) then
    raise exception 'finance.manage required';
  end if;

  insert into public.finance_commission_rules (
    code, label, category, take_rate_pct, fixed_amount, currency, payer_side, active,
    created_by, updated_by
  )
  values (
    trim(p_code), p_label, p_category, p_take_rate_pct, p_fixed_amount,
    coalesce(p_currency, 'AOA'), coalesce(p_payer_side, 'provider'),
    coalesce(p_active, true), v_actor, v_actor
  )
  on conflict (code) do update
  set label = excluded.label,
      category = excluded.category,
      take_rate_pct = excluded.take_rate_pct,
      fixed_amount = excluded.fixed_amount,
      currency = excluded.currency,
      payer_side = excluded.payer_side,
      active = excluded.active,
      updated_by = v_actor,
      updated_at = timezone('utc', now()),
      deleted_at = null
  returning id into v_id;

  perform public.write_audit_log(
    'finance.commission_set',
    'finance_commission_rule',
    v_id::text,
    jsonb_build_object('code', p_code, 'takeRate', p_take_rate_pct)
  );

  return jsonb_build_object('ok', true, 'commissionId', v_id, 'code', p_code);
end;
$$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. Lodging / condo property types (Inventário + Mercado)
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.properties drop constraint if exists properties_property_type_check;
alter table public.properties
  add constraint properties_property_type_check
  check (property_type in (
    'apartment', 'house', 'land', 'commercial',
    'hotel', 'motel', 'lodging', 'condominium'
  ));

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. Operational incidents
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.operational_incidents (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id),
  title text not null,
  description text not null,
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'mitigating', 'resolved', 'closed')),
  category text not null default 'operations'
    check (category in ('operations', 'security', 'payments', 'trust', 'availability', 'other')),
  property_id uuid references public.properties (id) on delete set null,
  assigned_to uuid references auth.users (id),
  resolution text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id)
);

create index if not exists operational_incidents_status_idx
  on public.operational_incidents (status, created_at desc);

drop trigger if exists operational_incidents_set_updated_at on public.operational_incidents;
create trigger operational_incidents_set_updated_at
before update on public.operational_incidents
for each row execute function public.set_updated_at();

alter table public.operational_incidents enable row level security;

drop policy if exists operational_incidents_select on public.operational_incidents;
create policy operational_incidents_select
  on public.operational_incidents for select to authenticated
  using (
    created_by = auth.uid()
    or assigned_to = auth.uid()
    or public.user_has_permission(auth.uid(), 'incidents.manage')
    or public.user_has_permission(auth.uid(), 'admin.panel')
    or public.is_founder(auth.uid())
  );

revoke all on public.operational_incidents from public, anon, authenticated;
grant select on public.operational_incidents to authenticated;
grant all on public.operational_incidents to service_role;

create or replace function public.create_operational_incident(
  p_title text,
  p_description text,
  p_severity text default 'medium',
  p_category text default 'operations',
  p_property_id uuid default null
)
returns public.operational_incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.operational_incidents;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not (
    public.user_has_permission(v_actor, 'incidents.manage')
    or public.user_has_permission(v_actor, 'admin.panel')
    or public.is_founder(v_actor)
  ) then
    raise exception 'incidents.manage required';
  end if;
  if p_title is null or char_length(trim(p_title)) < 3 then
    raise exception 'title required';
  end if;
  if p_description is null or char_length(trim(p_description)) < 3 then
    raise exception 'description required';
  end if;

  insert into public.operational_incidents (
    created_by, title, description, severity, category, property_id
  )
  values (
    v_actor, trim(p_title), trim(p_description),
    coalesce(nullif(trim(p_severity), ''), 'medium'),
    coalesce(nullif(trim(p_category), ''), 'operations'),
    p_property_id
  )
  returning * into v_row;

  perform public.write_audit_event(
    'incident.created', 'operational_incident', v_row.id::text,
    jsonb_build_object('severity', v_row.severity, 'category', v_row.category),
    v_row.title, null, to_jsonb(v_row), null, null
  );
  return v_row;
end;
$$;

create or replace function public.list_operational_incidents(p_limit integer default 50)
returns setof public.operational_incidents
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  return query
  select i.*
  from public.operational_incidents i
  where i.created_by = auth.uid()
     or i.assigned_to = auth.uid()
     or public.user_has_permission(auth.uid(), 'incidents.manage')
     or public.user_has_permission(auth.uid(), 'admin.panel')
     or public.is_founder(auth.uid())
  order by i.created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 200));
end;
$$;

create or replace function public.update_operational_incident(
  p_id uuid,
  p_status text,
  p_resolution text default null,
  p_assigned_to uuid default null
)
returns public.operational_incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_before public.operational_incidents;
  v_row public.operational_incidents;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not (
    public.user_has_permission(v_actor, 'incidents.manage')
    or public.user_has_permission(v_actor, 'admin.panel')
    or public.is_founder(v_actor)
  ) then
    raise exception 'incidents.manage required';
  end if;

  select * into v_before from public.operational_incidents where id = p_id;
  if not found then raise exception 'incident not found'; end if;

  update public.operational_incidents
  set status = coalesce(nullif(trim(p_status), ''), status),
      resolution = coalesce(p_resolution, resolution),
      assigned_to = coalesce(p_assigned_to, assigned_to),
      resolved_at = case
        when coalesce(nullif(trim(p_status), ''), status) in ('resolved', 'closed')
          then timezone('utc', now())
        else resolved_at
      end,
      resolved_by = case
        when coalesce(nullif(trim(p_status), ''), status) in ('resolved', 'closed')
          then v_actor
        else resolved_by
      end
  where id = p_id
  returning * into v_row;

  perform public.write_audit_event(
    'incident.updated', 'operational_incident', v_row.id::text,
    jsonb_build_object('status', v_row.status),
    coalesce(p_resolution, v_row.title),
    to_jsonb(v_before), to_jsonb(v_row), null, null
  );
  return v_row;
end;
$$;

revoke all on function public.create_operational_incident(text, text, text, text, uuid) from public;
revoke all on function public.list_operational_incidents(integer) from public;
revoke all on function public.update_operational_incident(uuid, text, text, uuid) from public;
grant execute on function public.create_operational_incident(text, text, text, text, uuid) to authenticated;
grant execute on function public.list_operational_incidents(integer) to authenticated;
grant execute on function public.update_operational_incident(uuid, text, text, uuid) to authenticated;

-- ═══════════════════════════════════════════════════════════════════════════
-- 8. Configurable rewards — catalog only, product remains off
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.reward_programs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  label text not null,
  description text,
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists reward_programs_set_updated_at on public.reward_programs;
create trigger reward_programs_set_updated_at
before update on public.reward_programs
for each row execute function public.set_updated_at();

alter table public.reward_programs enable row level security;

drop policy if exists reward_programs_select on public.reward_programs;
create policy reward_programs_select
  on public.reward_programs for select to authenticated
  using (
    public.is_founder(auth.uid())
    or public.user_has_permission(auth.uid(), 'rewards.configure')
    or public.user_has_permission(auth.uid(), 'finance.read')
  );

revoke all on public.reward_programs from public, anon, authenticated;
grant select on public.reward_programs to authenticated;
grant all on public.reward_programs to service_role;

insert into public.reward_programs (code, label, description, enabled, config)
values
  ('referral', 'Referral', 'Programa de indicação. Sem percentagens até decisão do Founder.', false, '{}'::jsonb),
  ('loyalty', 'Fidelização', 'Pontos / créditos de fidelização. Sem valores até decisão do Founder.', false, '{}'::jsonb),
  ('campaign_bonus', 'Bónus de campanha', 'Bónus operacional de campanha. Sem valores até decisão do Founder.', false, '{}'::jsonb)
on conflict (code) do nothing;

create or replace function public.list_reward_programs()
returns setof public.reward_programs
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if not (
    public.is_founder(auth.uid())
    or public.user_has_permission(auth.uid(), 'rewards.configure')
    or public.user_has_permission(auth.uid(), 'finance.read')
  ) then
    raise exception 'rewards.configure or finance.read required';
  end if;
  return query select * from public.reward_programs order by code;
end;
$$;

create or replace function public.founder_configure_reward_program(
  p_code text,
  p_label text,
  p_description text,
  p_enabled boolean,
  p_config jsonb,
  p_reason text
)
returns public.reward_programs
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_before public.reward_programs;
  v_row public.reward_programs;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not (
    public.is_platform_owner(v_actor)
    or public.user_has_permission(v_actor, 'rewards.configure')
  ) then
    raise exception 'rewards.configure required';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 3 then
    raise exception 'reason required';
  end if;
  if coalesce(p_enabled, false) then
    raise exception 'reward programs stay disabled until Founder + legal activation';
  end if;

  select * into v_before from public.reward_programs where code = trim(p_code);

  insert into public.reward_programs (code, label, description, enabled, config, updated_by)
  values (
    trim(p_code),
    coalesce(nullif(trim(p_label), ''), trim(p_code)),
    p_description,
    false,
    coalesce(p_config, '{}'::jsonb),
    v_actor
  )
  on conflict (code) do update
  set label = excluded.label,
      description = excluded.description,
      enabled = false,
      config = excluded.config,
      updated_by = v_actor
  returning * into v_row;

  perform public.write_audit_event(
    'rewards.configured', 'reward_program', v_row.code,
    jsonb_build_object('enabled', false),
    trim(p_reason),
    to_jsonb(v_before), to_jsonb(v_row), null, null
  );
  return v_row;
end;
$$;

revoke all on function public.list_reward_programs() from public;
revoke all on function public.founder_configure_reward_program(text, text, text, boolean, jsonb, text) from public;
grant execute on function public.list_reward_programs() to authenticated;
grant execute on function public.founder_configure_reward_program(text, text, text, boolean, jsonb, text) to authenticated;

-- ═══════════════════════════════════════════════════════════════════════════
-- 9. Transactional email outbox (enqueue only — delivery stays with SMTP)
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.notification_email_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  to_email text not null,
  template_code text not null,
  subject text not null,
  body_text text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'failed', 'cancelled')),
  last_error text,
  created_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz
);

create index if not exists notification_email_outbox_status_idx
  on public.notification_email_outbox (status, created_at);

alter table public.notification_email_outbox enable row level security;

drop policy if exists notification_email_outbox_select on public.notification_email_outbox;
create policy notification_email_outbox_select
  on public.notification_email_outbox for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_founder(auth.uid())
    or public.user_has_permission(auth.uid(), 'admin.panel')
  );

revoke all on public.notification_email_outbox from public, anon, authenticated;
grant select on public.notification_email_outbox to authenticated;
grant all on public.notification_email_outbox to service_role;

create table if not exists public.notification_email_templates (
  code text primary key,
  subject text not null,
  body_text text not null,
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.notification_email_templates (code, subject, body_text)
values
  ('payment_intent_created', 'Kuteka — pedido de pagamento registado',
   'O seu pedido de pagamento foi registado. O estado permanece pendente até confirmação. A Kuteka não confirma sucesso sem rasto no ledger.'),
  ('payment_intent_failed', 'Kuteka — pagamento não concluído',
   'O pagamento não foi concluído. O pedido ficou em estado explícito de falha ou pendente. Contacte o suporte se precisar de ajuda.'),
  ('kyc_status', 'Kuteka — actualização de confiança',
   'O estado do seu processo de confiança foi actualizado. Consulte o Centro de Confiança na plataforma.'),
  ('contract_update', 'Kuteka — actualização de contrato',
   'Há uma actualização no seu contrato Kuteka. Abra Contratos na plataforma para o detalhe.'),
  ('incident_update', 'Kuteka — incidente operacional',
   'Um incidente operacional associado à sua conta foi actualizado. Acompanhe o estado na plataforma.')
on conflict (code) do nothing;

alter table public.notification_email_templates enable row level security;
drop policy if exists notification_email_templates_select on public.notification_email_templates;
create policy notification_email_templates_select
  on public.notification_email_templates for select to authenticated
  using (true);
grant select on public.notification_email_templates to authenticated;

create or replace function public.enqueue_notification_email(
  p_user_id uuid,
  p_to_email text,
  p_template_code text,
  p_payload jsonb default '{}'::jsonb
)
returns public.notification_email_outbox
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_tpl public.notification_email_templates;
  v_row public.notification_email_outbox;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not (
    public.is_founder(v_actor)
    or public.user_has_permission(v_actor, 'admin.panel')
    or public.user_has_permission(v_actor, 'finance.manage')
  ) then
    raise exception 'admin.panel required';
  end if;
  if p_to_email is null or position('@' in p_to_email) = 0 then
    raise exception 'valid email required';
  end if;

  select * into v_tpl from public.notification_email_templates where code = p_template_code;
  if not found then raise exception 'template not found'; end if;

  insert into public.notification_email_outbox (
    user_id, to_email, template_code, subject, body_text, payload, status
  )
  values (
    p_user_id, trim(p_to_email), v_tpl.code, v_tpl.subject, v_tpl.body_text,
    coalesce(p_payload, '{}'::jsonb), 'queued'
  )
  returning * into v_row;

  perform public.write_audit_log(
    'notification.email_enqueued',
    'notification_email_outbox',
    v_row.id::text,
    jsonb_build_object('template', v_tpl.code, 'to', v_row.to_email)
  );
  return v_row;
end;
$$;

create or replace function public.list_notification_email_outbox(p_limit integer default 50)
returns setof public.notification_email_outbox
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if not (
    public.is_founder(auth.uid())
    or public.user_has_permission(auth.uid(), 'admin.panel')
  ) then
    raise exception 'admin.panel required';
  end if;
  return query
  select *
  from public.notification_email_outbox
  order by created_at desc
  limit greatest(1, least(coalesce(p_limit, 50), 200));
end;
$$;

revoke all on function public.enqueue_notification_email(uuid, text, text, jsonb) from public;
revoke all on function public.list_notification_email_outbox(integer) from public;
grant execute on function public.enqueue_notification_email(uuid, text, text, jsonb) to authenticated;
grant execute on function public.list_notification_email_outbox(integer) to authenticated;

create or replace function public.kocc_upsert_flag(
  p_code text,
  p_label text,
  p_description text default null,
  p_enabled boolean default true,
  p_operational_status text default 'beta_public',
  p_module_version text default null,
  p_notes text default null,
  p_allowed_roles text[] default '{}',
  p_allowed_countries text[] default '{}',
  p_environments text[] default '{production}'
)
returns public.platform_feature_flags
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_before jsonb;
  v_after public.platform_feature_flags;
  v_enabled boolean;
  v_activated_at timestamptz;
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;
  if p_code = 'kuteka_pay' then
    if not public.user_can_manage_payments(v_actor) then
      raise exception 'payments.manage required';
    end if;
  elsif not (
    public.user_can_operate_finance(v_actor)
    or public.user_has_permission(v_actor, 'founder.manage')
  ) then
    raise exception 'finance.manage required';
  end if;

  if p_code is null or length(trim(p_code)) = 0 then
    raise exception 'code is required';
  end if;
  if p_label is null or length(trim(p_label)) = 0 then
    raise exception 'label is required';
  end if;

  if p_operational_status in ('disabled', 'maintenance', 'admin_only', 'preparing') then
    v_enabled := false;
  else
    v_enabled := coalesce(p_enabled, true);
  end if;

  select to_jsonb(f) into v_before from public.platform_feature_flags f where code = p_code;

  select case
    when p_operational_status = 'commercial_active' then coalesce(f.activated_at, timezone('utc', now()))
    else f.activated_at
  end into v_activated_at
  from public.platform_feature_flags f
  where f.code = p_code;

  if v_activated_at is null and p_operational_status = 'commercial_active' then
    v_activated_at := timezone('utc', now());
  end if;

  insert into public.platform_feature_flags (
    code, label, description, enabled, operational_status, module_version,
    notes, allowed_roles, allowed_countries, environments, activated_at,
    updated_at, updated_by
  ) values (
    p_code, p_label, p_description, v_enabled, p_operational_status, p_module_version,
    p_notes, coalesce(p_allowed_roles, '{}'), coalesce(p_allowed_countries, '{}'),
    coalesce(nullif(p_environments, '{}'), '{production}'), v_activated_at,
    timezone('utc', now()), v_actor
  )
  on conflict (code) do update
  set
    label = excluded.label,
    description = excluded.description,
    enabled = excluded.enabled,
    operational_status = excluded.operational_status,
    module_version = excluded.module_version,
    notes = excluded.notes,
    allowed_roles = excluded.allowed_roles,
    allowed_countries = excluded.allowed_countries,
    environments = excluded.environments,
    activated_at = excluded.activated_at,
    updated_at = timezone('utc', now()),
    updated_by = v_actor
  returning * into v_after;

  insert into public.platform_feature_flag_audit (flag_code, actor_id, action, before_state, after_state)
  values (
    p_code,
    v_actor,
    case when v_before is null then 'create' else 'update' end,
    v_before,
    to_jsonb(v_after)
  );

  return v_after;
end;
$$;

comment on table public.user_permission_grants is
  'Delegação granular e reversível. Grants activos entram em user_has_permission.';
comment on function public.user_can_manage_payments(uuid) is
  'Somente Owner ou payments.manage explícito. Super Admin e Co-Founder não herdam este poder.';
comment on table public.reward_programs is
  'Catálogo configurável. enabled permanece false até activação Founder + legal.';
comment on table public.notification_email_outbox is
  'Fila transaccional. O envio real depende do SMTP/Resend já usado pelo Auth.';

-- ═══════════════════════════════════════════════════════════════════════════
-- 11. Wire existing events into the email outbox (enqueue only)
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.enqueue_notification_email_internal(
  p_user_id uuid,
  p_to_email text,
  p_template_code text,
  p_payload jsonb default '{}'::jsonb
)
returns public.notification_email_outbox
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tpl public.notification_email_templates;
  v_row public.notification_email_outbox;
begin
  if p_to_email is null or position('@' in p_to_email) = 0 then
    return null;
  end if;

  select * into v_tpl from public.notification_email_templates where code = p_template_code;
  if not found then
    return null;
  end if;

  insert into public.notification_email_outbox (
    user_id, to_email, template_code, subject, body_text, payload, status
  )
  values (
    p_user_id, trim(p_to_email), v_tpl.code, v_tpl.subject, v_tpl.body_text,
    coalesce(p_payload, '{}'::jsonb), 'queued'
  )
  returning * into v_row;

  perform public.write_audit_log(
    'notification.email_enqueued',
    'notification_email_outbox',
    v_row.id::text,
    jsonb_build_object('template', v_tpl.code, 'to', v_row.to_email, 'internal', true)
  );
  return v_row;
end;
$$;

revoke all on function public.enqueue_notification_email_internal(uuid, text, text, jsonb) from public;
revoke all on function public.enqueue_notification_email_internal(uuid, text, text, jsonb) from anon, authenticated;

create or replace function public.create_operational_incident(
  p_title text,
  p_description text,
  p_severity text default 'medium',
  p_category text default 'operations',
  p_property_id uuid default null
)
returns public.operational_incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.operational_incidents;
  v_email text;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not (
    public.user_has_permission(v_actor, 'incidents.manage')
    or public.user_has_permission(v_actor, 'admin.panel')
    or public.is_founder(v_actor)
  ) then
    raise exception 'incidents.manage required';
  end if;
  if p_title is null or char_length(trim(p_title)) < 3 then
    raise exception 'title required';
  end if;
  if p_description is null or char_length(trim(p_description)) < 3 then
    raise exception 'description required';
  end if;

  insert into public.operational_incidents (
    created_by, title, description, severity, category, property_id
  )
  values (
    v_actor, trim(p_title), trim(p_description),
    coalesce(nullif(trim(p_severity), ''), 'medium'),
    coalesce(nullif(trim(p_category), ''), 'operations'),
    p_property_id
  )
  returning * into v_row;

  perform public.write_audit_event(
    'incident.created', 'operational_incident', v_row.id::text,
    jsonb_build_object('severity', v_row.severity, 'category', v_row.category),
    v_row.title, null, to_jsonb(v_row), null, null
  );

  select email into v_email from auth.users where id = v_actor;
  begin
    perform public.enqueue_notification_email_internal(
      v_actor,
      v_email,
      'incident_update',
      jsonb_build_object('incident_id', v_row.id, 'status', v_row.status)
    );
  exception when others then
    null;
  end;

  return v_row;
end;
$$;

create or replace function public.review_trust_document(
  p_document_id uuid,
  p_status text,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_user_id uuid;
  v_doc_type text;
  v_email text;
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;

  if not public.user_has_permission(v_actor, 'admin.panel') then
    raise exception 'admin.panel required';
  end if;

  if p_status not in ('accepted', 'rejected', 'under_review') then
    raise exception 'invalid review status';
  end if;

  if p_status = 'rejected' and (p_rejection_reason is null or length(trim(p_rejection_reason)) = 0) then
    raise exception 'rejection reason required';
  end if;

  update public.trust_documents
  set status = p_status,
      rejection_reason = case when p_status = 'rejected' then trim(p_rejection_reason) else null end,
      reviewed_by = v_actor,
      reviewed_at = timezone('utc', now()),
      updated_by = v_actor
  where id = p_document_id
    and deleted_at is null
  returning user_id, doc_type into v_user_id, v_doc_type;

  if not found then
    raise exception 'document not found';
  end if;

  if v_doc_type = 'identity' then
    update public.identity_id_documents
    set status = case
          when p_status = 'accepted' then 'accepted'
          when p_status = 'rejected' then 'rejected'
          else 'under_review'
        end,
        rejection_reason = case when p_status = 'rejected' then trim(p_rejection_reason) else null end,
        reviewed_by = v_actor,
        reviewed_at = timezone('utc', now()),
        updated_by = v_actor
    where trust_document_id = p_document_id
      and deleted_at is null;
  end if;

  if v_doc_type = 'proof_of_address' and p_status = 'accepted' then
    update public.identity_addresses
    set verification_status = 'verified',
        updated_by = v_actor
    where user_id = v_user_id
      and deleted_at is null;
  end if;

  perform public.recompute_profile_kyc(v_user_id);

  perform public.write_audit_log(
    'trust.document_reviewed',
    'trust_document',
    p_document_id::text,
    jsonb_build_object('status', p_status, 'user_id', v_user_id)
  );

  select email into v_email from auth.users where id = v_user_id;
  begin
    perform public.enqueue_notification_email_internal(
      v_user_id,
      v_email,
      'kyc_status',
      jsonb_build_object('document_id', p_document_id, 'status', p_status)
    );
  exception when others then
    null;
  end;
end;
$$;
