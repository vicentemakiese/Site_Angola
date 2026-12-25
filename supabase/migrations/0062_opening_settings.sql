-- Recuperado da branch origin/cursor/provider-network-accountant-pages (0059_opening_settings.sql).
-- Renumerado para nao colidir com 0052-0054 de Dezembro. Nao aplicar remotamente nesta auditoria.
-- Abertura regulável. Não cria cobrança nova.
-- Compatível com 0052: payments_open e kuteka_pay só mudam com payments.manage.
-- Não substitui a política de escrita das flags nem abre escrita directa na tabela.

insert into public.platform_feature_flags (code, label, description, enabled) values
  ('payments_open', 'Cobrança', 'Abre o pagamento que já existe. Fechado, ninguém cobra.', false),
  ('visits_open', 'Pedidos de visita', 'O cliente pode indicar o dia da visita.', true),
  ('reviews_open', 'Avaliações', 'Quem teve contrato concluído pode avaliar.', true),
  ('providers_open', 'Registo de prestadores', 'Uma empresa pode pedir para entrar. A aprovação continua.', true),
  ('publications_open', 'Registo de imóveis', 'O parceiro pode registar imóvel, mesmo ainda indisponível.', true)
on conflict (code) do nothing;

create or replace function public.can_regulate_opening(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_user_id is not null and (
    public.user_has_permission(p_user_id, 'finance.manage')
    or public.user_has_permission(p_user_id, 'founder.manage')
    or public.user_has_permission(p_user_id, 'admin.panel')
    or exists (
      select 1
      from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = p_user_id
        and r.code in ('founder', 'co_founder', 'super_administrator', 'administrator', 'accountant')
    )
  );
$$;

revoke all on function public.can_regulate_opening(uuid) from public;
grant execute on function public.can_regulate_opening(uuid) to authenticated;

create or replace function public.set_feature_flag(p_code text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_opening boolean := p_code in (
    'visits_open', 'reviews_open', 'providers_open', 'publications_open'
  );
begin
  if v_actor is null then
    raise exception 'authentication required';
  end if;
  if p_code in ('kuteka_pay', 'payments_open') then
    if not public.user_can_manage_payments(v_actor) then
      raise exception 'payments.manage required';
    end if;
  elsif v_opening then
    if not (
      public.can_regulate_opening(v_actor)
      or public.user_can_operate_finance(v_actor)
      or public.user_has_permission(v_actor, 'founder.manage')
    ) then
      raise exception 'opening regulation required';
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

revoke all on function public.set_feature_flag(text, boolean) from public;
grant execute on function public.set_feature_flag(text, boolean) to authenticated;
