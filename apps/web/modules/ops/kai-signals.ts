import { listOperationalEscalations } from '@/modules/administracao/services/escalation-client';
import { listOpenPropertyInterestLeads } from '@/modules/agente/services/agent-client';
import { visitRequestState } from '@/modules/habitacao/lib/visit-request';
import { createBrowserClient } from '@/lib/supabase/client';
import type { ExperienceMode } from '@/modules/shell/role-experience';

export type KaiSignal = {
  title: string;
  body: string;
  href: string;
  label: string;
};

const GOVERNANCE: ExperienceMode[] = [
  'founder',
  'super_administrator',
  'administrator',
  'supervisor',
];

async function namesFor(ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  try {
    const client = createBrowserClient();
    const { data } = await client
      .from('profiles')
      .select('id, display_name')
      .in('id', ids)
      .limit(20);
    for (const row of data ?? []) {
      const name = typeof row.display_name === 'string' ? row.display_name.trim() : '';
      if (row.id && name) map.set(row.id as string, name);
    }
  } catch {
    /* o nome fica por dizer */
  }
  return map;
}

function labelOf(id: string, names: Map<string, string>): string {
  return names.get(id) ?? 'colaborador sem nome visível';
}

export async function loadKaiReadings(mode: ExperienceMode): Promise<KaiSignal[]> {
  if (!GOVERNANCE.includes(mode)) return [];
  const out: KaiSignal[] = [];
  const leads = await listOpenPropertyInterestLeads();
  if (!leads.ok) {
    out.push({
      title: 'Agentes: não consigo ler',
      body: 'Não há lista de interesses visível nesta conta. Não digo se alguém desvia clientes.',
      href: '/app/admin/utilizadores',
      label: 'Abrir pessoas',
    });
  } else {
    const byAgent = new Map<string, typeof leads.data>();
    for (const row of leads.data) {
      if (!row.assigned_agent_id) continue;
      const list = byAgent.get(row.assigned_agent_id) ?? [];
      list.push(row);
      byAgent.set(row.assigned_agent_id, list);
    }
    if (byAgent.size === 0) {
      out.push({
        title: 'Agentes: dados insuficientes',
        body: 'Não há interesse atribuído a um agente que eu consiga ler. Desvio fora da Kuteka não fica registado. Não acuso ninguém.',
        href: '/app/agente',
        label: 'Ver agentes',
      });
    } else {
      const names = await namesFor([...byAgent.keys()]);
      const now = Date.now();
      for (const [agentId, rows] of byAgent) {
        if (out.length >= 2) break;
        const cancelled = rows.filter((row) => visitRequestState(row.notes) === 'cancelled').length;
        const waiting = rows.filter((row) => {
          if (visitRequestState(row.notes) !== 'requested') return false;
          return now - new Date(row.created_at).getTime() > 3 * 86_400_000;
        }).length;
        const who = labelOf(agentId, names);
        if (rows.length < 2) {
          out.push({
            title: `${who}: dados insuficientes`,
            body: 'Há menos de dois interesses atribuídos. Não chega para falar de padrão, nem de desvio.',
            href: '/app/admin/utilizadores',
            label: 'Ver a pessoa',
          });
          continue;
        }
        if (cancelled >= 2) {
          out.push({
            title: `${who}: padrão a verificar`,
            body: `${cancelled} pedidos foram cancelados pelo cliente, em ${rows.length} interesses visíveis. Isto não prova desvio. Não suspendo ninguém.`,
            href: '/app/admin/utilizadores',
            label: 'Ver a pessoa',
          });
          continue;
        }
        if (waiting >= 2) {
          out.push({
            title: `${who}: visitas sem resposta`,
            body: `${waiting} pedidos de visita esperam há mais de três dias. É atraso, não uma acusação.`,
            href: '/app/agente#visitas',
            label: 'Ver visitas',
          });
        }
      }
    }
  }

  const escalations = await listOperationalEscalations(40);
  if (escalations.ok) {
    const open = escalations.data.filter((row) => row.status === 'open');
    const done = escalations.data.filter(
      (row) => row.resolved_by && (row.status === 'resolved' || row.status === 'acknowledged'),
    );
    if (open.length === 0) {
      out.push({
        title: 'Escalação: nada aberto',
        body: 'Não sugiro um nome. Não há escalação aberta para atribuir.',
        href: '/app/admin#escalacoes',
        label: 'Ver escalações',
      });
    } else if (done.length === 0) {
      out.push({
        title: 'Escalação: sem histórico',
        body: 'Há escalação aberta, mas ninguém tratou uma antes que eu consiga ler. A tarefa fica no cargo. Não escolho a pessoa.',
        href: '/app/admin#escalacoes',
        label: 'Abrir escalações',
      });
    } else {
      const target = open[0]?.target_level;
      const same = done.filter((row) => row.target_level === target);
      const pool = same.length > 0 ? same : done;
      const counts = new Map<string, number>();
      for (const row of pool) {
        if (!row.resolved_by) continue;
        counts.set(row.resolved_by, (counts.get(row.resolved_by) ?? 0) + 1);
      }
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (!best) {
        out.push({
          title: 'Escalação: sem histórico',
          body: 'Não há uma pessoa com tratos anteriores visíveis. Não atribuo.',
          href: '/app/admin#escalacoes',
          label: 'Abrir escalações',
        });
      } else {
        const names = await namesFor([best[0]]);
        out.push({
          title: 'Sugestão de escalação',
          body: `${labelOf(best[0], names)} tratou ${best[1]} caso(s) deste nível. É sugestão pelo histórico visível, não pelo carácter. Eu não atribuo.`,
          href: '/app/admin#escalacoes',
          label: 'Decidir eu mesmo',
        });
      }
    }
  }

  return out.slice(0, 3);
}
