'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Heading, Text, buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import { useAppSession } from '@/modules/authentication/components/app-session';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { EmptyState } from '@/modules/shell/components/EmptyState';
import { SessionStatusGate } from '@/modules/shell/components/SessionStatusGate';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import { getAdministracaoCopy } from '../content';
import { listPublishedPartnerIds } from '@/modules/ops/published-partners';
import {
  assignCertifiedAgent,
  fetchPlatformStats,
  listAdminUsers,
  listSupervisorLinks,
  setSupervisorAgent,
  type AdminUserRow,
} from '../services/admin-client';
import { createBrowserClient } from '@/lib/supabase/client';
import {
  listMyAssignments,
  listOpenPropertyInterestLeads,
  type AgentAssignmentRow,
  type PropertyInterestLeadRow,
} from '@/modules/agente/services/agent-client';
import { visitRequestState } from '@/modules/habitacao/lib/visit-request';
import { listOperationalEscalations } from '../services/escalation-client';
import { rememberWorkerPerformance } from '@/modules/ops/kai-ask';

export function AdminUsersClient() {
  const { locale } = useLocale();
  const copy = getAdministracaoCopy(locale);
  const { session, status: sessionStatus, error: sessionError } = useAppSession();
  const allowed = sessionStatus === 'ready' && !!session?.permissions.includes('admin.panel');
  const accessPending = sessionStatus === 'loading';
  const denied = sessionStatus === 'ready' && !allowed;

  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [publishedPartners, setPublishedPartners] = useState<string[]>([]);
  const [platformUsers, setPlatformUsers] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [agentWork, setAgentWork] = useState<AgentAssignmentRow[]>([]);
  const [agentLeads, setAgentLeads] = useState<PropertyInterestLeadRow[]>([]);
  const [workNote, setWorkNote] = useState<string | null>(null);
  const [handledEscalations, setHandledEscalations] = useState<number | null>(null);
  const [teamLinks, setTeamLinks] = useState<{ supervisor_id: string; agent_id: string }[]>([]);
  const [teamNote, setTeamNote] = useState<string | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [supervisorPick, setSupervisorPick] = useState('');
  const roles = session?.roles ?? [];
  const supervisorOnly =
    roles.includes('supervisor') &&
    !roles.some((role) =>
      ['administrator', 'super_administrator', 'founder', 'co_founder'].includes(role),
    );
  const canAssignTeam = roles.some((role) =>
    ['administrator', 'super_administrator', 'founder', 'co_founder'].includes(role),
  );

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    void (async () => {
      const client = createBrowserClient();
      const { data } = await client.auth.getUser();
      if (!cancelled) setViewerId(data.user?.id ?? null);
      const links = await listSupervisorLinks();
      if (cancelled) return;
      if (!links.ok) {
        setTeamLinks([]);
        setTeamNote(
          'A equipa ainda não está na base. Um supervisor não vê agentes até isso estar gravado.',
        );
        return;
      }
      setTeamLinks(links.data);
      setTeamNote(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [allowed, message]);

  useEffect(() => {
    try {
      const papel = new URLSearchParams(window.location.search).get('papel');
      if (papel) setRole(papel);
    } catch {
      /* ignore */
    }
  }, []);

  async function reload() {
    const result = await listAdminUsers();
    if (!result.ok) {
      setError(result.message);
      setRows([]);
      return;
    }
    setError(null);
    setRows(result.data);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!allowed) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const result = await listAdminUsers();
      const partners = await listPublishedPartnerIds();
      if (cancelled) return;
      setPublishedPartners(partners);
      if (!result.ok) {
        setError(result.message);
        setRows([]);
      } else {
        setError(null);
        setRows(result.data);
      }
      setLoading(false);
    }
    if (sessionStatus === 'ready') void load();
    return () => {
      cancelled = true;
    };
  }, [allowed, sessionStatus]);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    void fetchPlatformStats().then((result) => {
      if (!cancelled && result.ok) setPlatformUsers(result.data.profiles);
    });
    return () => {
      cancelled = true;
    };
  }, [allowed]);

  async function onAssign(userId: string) {
    setBusyId(userId);
    setMessage(null);
    setError(null);
    const result = await assignCertifiedAgent({ userId });
    setBusyId(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage(result.already ? copy.alreadyAgent : copy.assigned);
    await reload();
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (role === 'patrimonial_partner') {
        if (!row.roles.includes('patrimonial_partner') || !publishedPartners.includes(row.id))
          return false;
      } else if (role === 'partner_intent') {
        if (!row.roles.includes('patrimonial_partner') || publishedPartners.includes(row.id))
          return false;
      } else if (role && !row.roles.includes(role)) return false;
      if (supervisorOnly && row.roles.includes('certified_agent')) {
        const mine = teamLinks.some(
          (link) => link.supervisor_id === viewerId && link.agent_id === row.id,
        );
        if (!mine) return false;
      }
      if (!q) return true;
      const name = (row.display_name ?? '').toLowerCase();
      return name.includes(q) || row.id.toLowerCase().includes(q);
    });
  }, [publishedPartners, query, role, rows, supervisorOnly, teamLinks, viewerId]);

  function partnerLabel(code: string, userId: string): string {
    if (code === 'patrimonial_partner' && !publishedPartners.includes(userId)) {
      return 'Intenção de parceiro';
    }
    return copy.roleLabels[code as keyof typeof copy.roleLabels] ?? code;
  }

  function roleText(row: AdminUserRow): string {
    if (row.roles.length === 0) return 'Sem papel';
    return row.roles.map((code) => partnerLabel(code, row.id)).join(', ');
  }

  const openRow = shown.find((row) => row.id === openId) ?? null;
  const openAgentId = openRow?.roles.includes('certified_agent') ? openRow.id : null;
  const visitCounts = {
    waiting: agentLeads.filter((row) => visitRequestState(row.notes) === 'requested').length,
    accepted: agentLeads.filter((row) => visitRequestState(row.notes) === 'accepted').length,
    cancelled: agentLeads.filter((row) => visitRequestState(row.notes) === 'cancelled').length,
  };

  useEffect(() => {
    if (!openRow) return;
    const name = openRow.display_name || 'Trabalhador sem nome';
    const agentLine = openRow.roles.includes('certified_agent')
      ? `Imóveis atribuídos: ${agentWork.length}. Interesses: ${agentLeads.length}. Visitas por aceitar: ${visitCounts.waiting}. Aceites: ${visitCounts.accepted}. Canceladas pelo cliente: ${visitCounts.cancelled}.`
      : 'Não é agente. Não há imóveis nem visitas atribuídos a este papel.';
    const escalationLine =
      handledEscalations == null
        ? 'Escalações: não consegui ler.'
        : `Escalações que tratou: ${handledEscalations}.`;
    rememberWorkerPerformance({
      name,
      reply: `${name}. ${agentLine} ${escalationLine} Avaliações, reclamações e tempo médio não têm registo. Não dou uma nota e não puno.`,
    });
  }, [
    openRow,
    agentWork.length,
    agentLeads.length,
    visitCounts.waiting,
    visitCounts.accepted,
    visitCounts.cancelled,
    handledEscalations,
  ]);

  useEffect(() => {
    if (!openAgentId) {
      setAgentWork([]);
      setAgentLeads([]);
      setWorkNote(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const [work, leads] = await Promise.all([
        listMyAssignments(),
        listOpenPropertyInterestLeads(),
      ]);
      if (cancelled) return;
      if (!work.ok) {
        setAgentWork([]);
        setWorkNote(work.message);
      } else {
        setAgentWork(work.data.filter((row) => row.agent_id === openAgentId));
        setWorkNote(null);
      }
      setAgentLeads(
        leads.ok ? leads.data.filter((row) => row.assigned_agent_id === openAgentId) : [],
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [openAgentId]);

  useEffect(() => {
    if (!openId) {
      setHandledEscalations(null);
      return;
    }
    let cancelled = false;
    void listOperationalEscalations(40).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setHandledEscalations(null);
        return;
      }
      setHandledEscalations(
        result.data.filter(
          (row) =>
            row.resolved_by === openId &&
            (row.status === 'resolved' || row.status === 'acknowledged'),
        ).length,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [openId]);

  return (
    <SessionStatusGate status={sessionStatus} error={sessionError}>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
              Operação
            </p>
            <Heading level={1}>{copy.usersTitle}</Heading>
            <Text className="text-slate-600">{copy.usersHint}</Text>
            {allowed ? (
              <p className="text-sm font-medium text-slate-800">
                {platformUsers != null
                  ? `${platformUsers} pessoas reais na plataforma.`
                  : 'A contar as pessoas reais…'}
                {rows.length > 0
                  ? ` Esta lista mostra ${shown.length} de ${rows.length} carregadas (últimas 100). Parceiro só é quem já publicou uma casa activa em seu nome.`
                  : ''}
              </p>
            ) : null}
          </div>
          {allowed ? (
            <Link
              href="/app/confianca/revisao"
              className={cn(buttonVariants({ variant: 'secondary' }), 'w-fit shrink-0')}
            >
              Rever Confiança
            </Link>
          ) : null}
        </header>

        {accessPending ? <SoftListSlot pending /> : null}
        {denied ? (
          <div className="rounded-kuteka border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {copy.forbidden}
          </div>
        ) : null}

        {allowed ? (
          <SoftListSlot pending={loading && rows.length === 0}>
            {message ? (
              <div className="rounded-kuteka border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
                {message}
              </div>
            ) : null}
            {error ? (
              <div className="rounded-kuteka border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                {error}
              </div>
            ) : null}

            {!loading && rows.length === 0 ? (
              <EmptyState title={copy.emptyUsersTitle} description={copy.emptyUsers} />
            ) : null}

            {rows.length > 0 ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Procurar nome ou identificador"
                    aria-label="Procurar pessoa"
                    className="kuteka-ops-input w-full"
                  />
                  <select
                    value={role}
                    aria-label="Filtrar por papel"
                    onChange={(event) => setRole(event.target.value)}
                    className="kuteka-ops-input sm:max-w-xs"
                  >
                    <option value="">Todos os papéis</option>
                    <option value="client">Cliente</option>
                    <option value="patrimonial_partner">Parceiro com casa publicada</option>
                    <option value="partner_intent">Intenção de parceiro</option>
                    <option value="certified_agent">Agente</option>
                    <option value="service_provider">Prestador</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="administrator">Administrador</option>
                    <option value="accountant">Contabilista</option>
                  </select>
                </div>
                {shown.length === 0 ? (
                  <EmptyState
                    title="Nenhuma pessoa neste filtro"
                    description={
                      supervisorOnly
                        ? 'A sua equipa não tem agentes atribuídos, ou o filtro não encontra ninguém.'
                        : 'Mude a pesquisa ou o papel.'
                    }
                  />
                ) : null}
                {supervisorOnly ? (
                  <p className="text-sm text-slate-700">
                    {teamNote ??
                      'Só vê os agentes da sua equipa. Os outros não aparecem, mesmo que mude o endereço.'}
                  </p>
                ) : null}
                {openRow ? (
                  <section className="kuteka-detail-panel flex flex-col gap-3 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Perfil operacional
                    </p>
                    <h2 className="text-base font-semibold text-slate-900">
                      {openRow.display_name || 'Utilizador sem nome'}
                    </h2>
                    <dl className="grid gap-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs uppercase text-slate-500">Identificador</dt>
                        <dd className="break-all font-mono text-xs">{openRow.id}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-slate-500">Entrada</dt>
                        <dd>{new Date(openRow.created_at).toLocaleDateString('pt-PT')}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-slate-500">Papéis</dt>
                        <dd>{roleText(openRow)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase text-slate-500">Estado</dt>
                        <dd>Conta presente na lista operacional</dd>
                      </div>
                    </dl>
                    <p className="text-sm text-slate-600">
                      Zona, sanções e tempo de resposta só aparecem quando houver registo. Esta
                      ficha não inventa esses números e não muda papéis sensíveis.
                    </p>
                    {openRow.roles.includes('certified_agent') ? (
                      <div className="rounded-kuteka border border-slate-200 bg-white px-3 py-3 text-sm">
                        <p className="font-semibold text-slate-900">Equipa do supervisor</p>
                        {teamLinks.filter((link) => link.agent_id === openRow.id).length === 0 ? (
                          <p className="mt-1 text-slate-600">Ainda sem supervisor atribuído.</p>
                        ) : (
                          <ul className="mt-1">
                            {teamLinks
                              .filter((link) => link.agent_id === openRow.id)
                              .map((link) => (
                                <li key={link.supervisor_id}>
                                  {rows.find((row) => row.id === link.supervisor_id)
                                    ?.display_name || 'Supervisor'}
                                </li>
                              ))}
                          </ul>
                        )}
                        {canAssignTeam ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <select
                              aria-label="Supervisor da equipa"
                              className="kuteka-ops-input"
                              value={supervisorPick}
                              onChange={(event) => setSupervisorPick(event.target.value)}
                            >
                              <option value="">Escolher supervisor</option>
                              {rows
                                .filter((row) => row.roles.includes('supervisor'))
                                .map((row) => (
                                  <option key={row.id} value={row.id}>
                                    {row.display_name || row.id.slice(0, 8)}
                                  </option>
                                ))}
                            </select>
                            <Button
                              type="button"
                              disabled={!supervisorPick || busyId === openRow.id}
                              onClick={() => {
                                const agentId = openRow.id;
                                const supervisorId = supervisorPick;
                                if (!supervisorId) return;
                                setBusyId(agentId);
                                void setSupervisorAgent({
                                  supervisorId,
                                  agentId,
                                  assign: true,
                                }).then(async (result) => {
                                  setBusyId(null);
                                  if (!result.ok) {
                                    setError(result.message);
                                    return;
                                  }
                                  setMessage('Agente colocado na equipa do supervisor.');
                                  const links = await listSupervisorLinks();
                                  if (links.ok) setTeamLinks(links.data);
                                });
                              }}
                            >
                              Atribuir à equipa
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="rounded-kuteka border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800">
                      <p className="font-semibold text-slate-900">Desempenho visível</p>
                      {openRow.roles.includes('certified_agent') ? (
                        <p className="mt-1">
                          Imóveis atribuídos: {agentWork.length}. Interesses: {agentLeads.length}.
                          Visitas por aceitar: {visitCounts.waiting}. Aceites:{' '}
                          {visitCounts.accepted}. Canceladas pelo cliente: {visitCounts.cancelled}.
                        </p>
                      ) : (
                        <p className="mt-1">Este papel não tem imóveis nem visitas atribuídos.</p>
                      )}
                      <p className="mt-1">
                        {handledEscalations == null
                          ? 'Escalações: ainda não li, ou esta conta não pode ler.'
                          : `Escalações que tratou: ${handledEscalations}.`}
                      </p>
                      <p className="mt-1 text-slate-600">
                        Avaliações, reclamações e tempo médio: sem registo. Não há nota. Abra a KAI
                        e pergunte o desempenho desta pessoa.
                      </p>
                    </div>
                    {openRow.roles.includes('certified_agent') ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Imóveis atribuídos ({agentWork.length})
                          </p>
                          {workNote ? <p className="text-sm text-amber-800">{workNote}</p> : null}
                          {agentWork.length === 0 && !workNote ? (
                            <p className="text-sm text-slate-600">
                              Nenhum acompanhamento visível para esta pessoa.
                            </p>
                          ) : (
                            <ul className="mt-2 flex flex-col gap-2">
                              {agentWork.map((item) => (
                                <li key={item.id}>
                                  <Link
                                    href={`/app/agente/detalhe?id=${encodeURIComponent(item.property_id)}`}
                                    className="text-sm font-semibold text-brand-700 underline"
                                  >
                                    {item.property?.title ?? item.property_id}
                                  </Link>
                                  <p className="text-xs text-slate-500">
                                    {item.status} ·{' '}
                                    {new Date(item.created_at).toLocaleDateString('pt-PT')}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Interesses atribuídos ({agentLeads.length})
                          </p>
                          {agentLeads.length === 0 ? (
                            <p className="text-sm text-slate-600">
                              Sem interesses atribuídos visíveis.
                            </p>
                          ) : (
                            <ul className="mt-2 flex flex-col gap-2">
                              {agentLeads.map((item) => (
                                <li key={item.id}>
                                  <Link
                                    href={`/app/habitacao/detalhe?id=${encodeURIComponent(item.property_id)}`}
                                    className="text-sm font-semibold text-brand-700 underline"
                                  >
                                    {item.property?.title ?? item.property_id}
                                  </Link>
                                  <p className="text-xs text-slate-500">{item.status}</p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href="/app/contratos"
                        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                      >
                        Contratos
                      </Link>
                      <Link
                        href="/app/confianca/revisao"
                        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                      >
                        Confiança
                      </Link>
                      <Link
                        href="/app/mensagens"
                        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                      >
                        Mensagens
                      </Link>
                      {openRow.roles.includes('certified_agent') ? (
                        <Link
                          href="/app/agente"
                          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                        >
                          Trabalho do agente
                        </Link>
                      ) : null}
                      <Link
                        href="/app/fundador?tab=pessoas"
                        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                      >
                        Papéis institucionais
                      </Link>
                    </div>
                  </section>
                ) : null}
                <ul className="flex flex-col gap-3">
                  {shown.map((row) => {
                    const isAgent = row.roles.includes('certified_agent');
                    return (
                      <li
                        key={row.id}
                        className="flex flex-col gap-3 rounded-kuteka border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <button
                          type="button"
                          className="min-w-0 text-left"
                          onClick={() => setOpenId(row.id)}
                        >
                          <p className="font-medium text-slate-900">
                            {row.display_name || 'Utilizador sem nome'}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">{row.id}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {row.roles.length > 0 ? (
                              row.roles.map((code) => (
                                <Badge key={code} variant="brand">
                                  {partnerLabel(code, row.id)}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-sm text-slate-500">Sem papéis</span>
                            )}
                          </div>
                        </button>
                        <Button
                          type="button"
                          disabled={isAgent || busyId === row.id}
                          onClick={() => void onAssign(row.id)}
                          className="w-fit shrink-0"
                        >
                          {busyId === row.id
                            ? copy.assigning
                            : isAgent
                              ? copy.alreadyAgent
                              : copy.assignAgent}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </SoftListSlot>
        ) : null}
      </div>
    </SessionStatusGate>
  );
}
