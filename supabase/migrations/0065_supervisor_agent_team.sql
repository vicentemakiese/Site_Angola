-- Recuperado da branch origin/cursor/provider-network-accountant-pages (0062_supervisor_agent_team.sql).
-- Renumerado para nao colidir com 0052-0054 de Dezembro. Nao aplicar remotamente nesta auditoria.
-- Equipa real do supervisor. Sem esta linha, o agente não é da equipa.

create table if not exists public.supervisor_agents (
  supervisor_id uuid not null references auth.users (id) on delete cascade,
  agent_id uuid not null references auth.users (id) on delete cascade,
  assigned_by uuid not null references auth.users (id),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (supervisor_id, agent_id),
  check (supervisor_id <> agent_id)
);

alter table public.supervisor_agents enable row level security;
revoke all on public.supervisor_agents from public, anon, authenticated;

create or replace function public.user_is_supervisor_only(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user
      and r.code = 'supervisor'
  )
  and not exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user
      and r.code in ('administrator', 'super_administrator', 'founder', 'co_founder')
  );
$$;

create or replace function public.user_is_agent(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user
      and r.code = 'certified_agent'
  );
$$;

revoke all on function public.user_is_supervisor_only(uuid) from public;
revoke all on function public.user_is_agent(uuid) from public;
grant execute on function public.user_is_supervisor_only(uuid) to authenticated;
grant execute on function public.user_is_agent(uuid) to authenticated;

drop policy if exists profiles_select_admin on public.profiles;
create policy profiles_select_admin
  on public.profiles for select to authenticated
  using (
    deleted_at is null
    and public.user_has_permission(auth.uid(), 'admin.panel')
    and (
      not public.user_is_supervisor_only(auth.uid())
      or id = auth.uid()
      or not public.user_is_agent(id)
      or exists (
        select 1
        from public.supervisor_agents sa
        where sa.supervisor_id = auth.uid()
          and sa.agent_id = profiles.id
      )
    )
  );

drop policy if exists property_interests_select_related on public.property_interests;
create policy property_interests_select_related
  on public.property_interests for select to authenticated
  using (
    client_id = auth.uid()
    or assigned_agent_id = auth.uid()
    or (
      public.user_has_permission(auth.uid(), 'admin.panel')
      and (
        not public.user_is_supervisor_only(auth.uid())
        or assigned_agent_id is null
        or exists (
          select 1
          from public.supervisor_agents sa
          where sa.supervisor_id = auth.uid()
            and sa.agent_id = property_interests.assigned_agent_id
        )
      )
    )
    or exists (
      select 1 from public.properties p
      where p.id = property_id and p.owner_id = auth.uid()
    )
    or (
      public.user_has_permission(auth.uid(), 'agent.operate')
      and exists (
        select 1 from public.agent_assignments a
        where a.property_id = property_interests.property_id
          and a.agent_id = auth.uid()
          and a.status = 'active'
      )
    )
  );

create policy supervisor_agents_select
  on public.supervisor_agents for select to authenticated
  using (
    supervisor_id = auth.uid()
    or public.is_founder(auth.uid())
    or public.is_platform_owner(auth.uid())
    or exists (
      select 1
      from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = auth.uid()
        and r.code in ('administrator', 'super_administrator')
    )
  );

create or replace function public.set_supervisor_agent(
  p_supervisor_id uuid,
  p_agent_id uuid,
  p_assign boolean
)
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
  if not (
    public.is_founder(v_actor)
    or public.is_platform_owner(v_actor)
    or exists (
      select 1
      from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      where ur.user_id = v_actor
        and r.code in ('administrator', 'super_administrator')
    )
  ) then
    raise exception 'not allowed';
  end if;
  if p_supervisor_id is null or p_agent_id is null or p_supervisor_id = p_agent_id then
    raise exception 'invalid pair';
  end if;
  if not exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_supervisor_id
      and r.code = 'supervisor'
  ) then
    raise exception 'supervisor required';
  end if;
  if not public.user_is_agent(p_agent_id) then
    raise exception 'agent required';
  end if;
  if p_assign then
    insert into public.supervisor_agents (supervisor_id, agent_id, assigned_by)
    values (p_supervisor_id, p_agent_id, v_actor)
    on conflict do nothing;
  else
    delete from public.supervisor_agents
    where supervisor_id = p_supervisor_id
      and agent_id = p_agent_id;
  end if;
end;
$$;

revoke all on function public.set_supervisor_agent(uuid, uuid, boolean) from public;
grant execute on function public.set_supervisor_agent(uuid, uuid, boolean) to authenticated;
