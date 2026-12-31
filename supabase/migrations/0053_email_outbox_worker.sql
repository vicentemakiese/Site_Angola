-- 0053: Worker da fila de email transaccional.
-- Additive. Não envia email por si. Não activa pagamentos reais.
-- Confirmação de conta e recuperação de password continuam no Supabase Auth + SMTP Resend.
-- Repara a matriz baseline se o remoto perdeu mapeamentos (Cliente só com
-- platform.access; Super Admin sem admin.panel). Não atribui payments.manage
-- nem devolve finance.manage ao Super Admin.

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'client'
  and p.code in ('platform.access', 'housing.explore', 'trust.manage', 'contracts.manage', 'reputation.manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'patrimonial_partner'
  and p.code in ('platform.access', 'properties.manage', 'trust.manage', 'contracts.manage', 'reputation.manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'certified_agent'
  and p.code in ('platform.access', 'agent.operate', 'housing.explore', 'trust.manage', 'contracts.manage', 'reputation.manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'administrator'
  and p.code in (
    'platform.access', 'admin.panel', 'properties.manage', 'properties.review',
    'housing.explore', 'agent.operate', 'trust.manage', 'contracts.manage',
    'reputation.manage', 'audit.read', 'moderation.manage'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'supervisor'
  and p.code in (
    'platform.access', 'admin.panel', 'properties.review', 'housing.explore',
    'agent.operate', 'trust.manage', 'contracts.manage', 'audit.read', 'moderation.manage'
  )
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code = 'super_administrator'
  and p.code in (
    'platform.access', 'admin.panel', 'executive.panel', 'properties.review',
    'housing.explore', 'agent.operate', 'trust.manage', 'contracts.manage',
    'reputation.manage', 'audit.read', 'moderation.manage', 'finance.read'
  )
on conflict do nothing;

alter table public.notification_email_outbox
  drop constraint if exists notification_email_outbox_status_check;

alter table public.notification_email_outbox
  add constraint notification_email_outbox_status_check
  check (status in ('queued', 'sending', 'sent', 'failed', 'cancelled'));

alter table public.notification_email_outbox
  add column if not exists claimed_at timestamptz;

create or replace function public.claim_notification_email_batch(p_limit integer default 20)
returns setof public.notification_email_outbox
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with picked as (
    select o.id
    from public.notification_email_outbox o
    where o.status = 'queued'
       or (o.status = 'sending' and o.claimed_at < timezone('utc', now()) - interval '15 minutes')
    order by o.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 20), 50))
  )
  update public.notification_email_outbox o
  set status = 'sending',
      claimed_at = timezone('utc', now()),
      last_error = null
  from picked
  where o.id = picked.id
  returning o.*;
end;
$$;

create or replace function public.mark_notification_email_sent(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notification_email_outbox
  set status = 'sent',
      sent_at = timezone('utc', now()),
      last_error = null
  where id = p_id
    and status in ('sending', 'queued');
end;
$$;

create or replace function public.mark_notification_email_failed(p_id uuid, p_error text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notification_email_outbox
  set status = 'failed',
      last_error = left(coalesce(p_error, 'delivery failed'), 500)
  where id = p_id
    and status in ('sending', 'queued');
end;
$$;

revoke all on function public.claim_notification_email_batch(integer) from public, anon, authenticated;
revoke all on function public.mark_notification_email_sent(uuid) from public, anon, authenticated;
revoke all on function public.mark_notification_email_failed(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_notification_email_batch(integer) to service_role;
grant execute on function public.mark_notification_email_sent(uuid) to service_role;
grant execute on function public.mark_notification_email_failed(uuid, text) to service_role;

-- 0052 substituiu a função; o GRANT original de 0018 mantém-se com CREATE OR REPLACE.
-- Reafirmar para aplicação segura.
grant execute on function public.review_trust_document(uuid, text, text) to authenticated;

comment on function public.claim_notification_email_batch(integer) is
  'Reserva um lote da fila para o worker SMTP/Resend. Apenas service_role.';
