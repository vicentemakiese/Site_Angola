-- 0054: Idempotência e tentativas da fila de email.
-- Requer 0052 (tabela) e 0053 (claim/mark). Não envia email. Não activa Pay.
-- Não atribui finance.manage nem payments.manage ao Super Admin.

do $$
begin
  if to_regclass('public.notification_email_outbox') is null then
    raise exception 'apply 0052 before 0054: notification_email_outbox missing';
  end if;
  if to_regprocedure('public.claim_notification_email_batch(integer)') is null then
    raise exception 'apply 0053 before 0054: claim_notification_email_batch missing';
  end if;
end;
$$;

alter table public.notification_email_outbox
  add column if not exists attempt_count integer not null default 0;

alter table public.notification_email_outbox
  add column if not exists max_attempts integer not null default 5;

alter table public.notification_email_outbox
  add column if not exists next_attempt_at timestamptz;

alter table public.notification_email_outbox
  add column if not exists provider_message_id text;

alter table public.notification_email_outbox
  add column if not exists idempotency_key text;

update public.notification_email_outbox
set idempotency_key = 'kuteka-outbox-' || id::text
where idempotency_key is null;

create unique index if not exists notification_email_outbox_idempotency_uidx
  on public.notification_email_outbox (idempotency_key)
  where idempotency_key is not null;

create unique index if not exists notification_email_outbox_provider_uidx
  on public.notification_email_outbox (provider_message_id)
  where provider_message_id is not null;

create or replace function public.claim_notification_email_batch(p_limit integer default 20)
returns setof public.notification_email_outbox
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Já entregue no provider: fecha sem reenviar.
  update public.notification_email_outbox
  set status = 'sent',
      sent_at = coalesce(sent_at, timezone('utc', now())),
      last_error = null
  where status in ('queued', 'sending', 'failed')
    and provider_message_id is not null;

  return query
  with picked as (
    select o.id
    from public.notification_email_outbox o
    where o.provider_message_id is null
      and (
        o.status = 'queued'
        or (
          o.status = 'failed'
          and o.attempt_count < o.max_attempts
          and coalesce(o.next_attempt_at, timezone('utc', now())) <= timezone('utc', now())
        )
        or (
          o.status = 'sending'
          and o.claimed_at < timezone('utc', now()) - interval '15 minutes'
        )
      )
    order by o.created_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 20), 50))
  )
  update public.notification_email_outbox o
  set status = 'sending',
      claimed_at = timezone('utc', now()),
      attempt_count = o.attempt_count + 1,
      last_error = null,
      idempotency_key = coalesce(o.idempotency_key, 'kuteka-outbox-' || o.id::text)
  from picked
  where o.id = picked.id
  returning o.*;
end;
$$;

drop function if exists public.mark_notification_email_sent(uuid);

create or replace function public.mark_notification_email_sent(
  p_id uuid,
  p_provider_message_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notification_email_outbox
  set status = 'sent',
      sent_at = timezone('utc', now()),
      last_error = null,
      provider_message_id = coalesce(nullif(trim(p_provider_message_id), ''), provider_message_id)
  where id = p_id
    and status in ('sending', 'queued', 'failed');
end;
$$;

create or replace function public.mark_notification_email_failed(p_id uuid, p_error text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempts integer;
  v_max integer;
begin
  select attempt_count, max_attempts
    into v_attempts, v_max
  from public.notification_email_outbox
  where id = p_id
    and status in ('sending', 'queued');

  if not found then
    return;
  end if;

  if v_attempts < v_max then
    update public.notification_email_outbox
    set status = 'failed',
        last_error = left(coalesce(p_error, 'delivery failed'), 500),
        next_attempt_at = timezone('utc', now())
          + make_interval(mins => least(60, greatest(2, v_attempts * 2)))
    where id = p_id;
  else
    update public.notification_email_outbox
    set status = 'failed',
        last_error = left(coalesce(p_error, 'delivery failed'), 500),
        next_attempt_at = null
    where id = p_id;
  end if;
end;
$$;

revoke all on function public.claim_notification_email_batch(integer) from public, anon, authenticated;
revoke all on function public.mark_notification_email_sent(uuid, text) from public, anon, authenticated;
revoke all on function public.mark_notification_email_failed(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_notification_email_batch(integer) to service_role;
grant execute on function public.mark_notification_email_sent(uuid, text) to service_role;
grant execute on function public.mark_notification_email_failed(uuid, text) to service_role;

comment on function public.claim_notification_email_batch(integer) is
  'Reserva lote da fila com tentativas e idempotency_key. Não reenvia se provider_message_id existir.';
