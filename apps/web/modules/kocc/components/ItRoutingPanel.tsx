'use client';

import { filterBetaInboxRows } from '../lib/beta-feedback-inbox';
import { kaiMayMutateBetaFeedback } from '../lib/beta-feedback-kai';
import type { KoccBetaFeedbackRow } from '../services/kocc-client';
import { BetaFeedbackInboxItem } from './BetaFeedbackInboxItem';

type ItRoutingPanelProps = {
  inbox: KoccBetaFeedbackRow[];
};

/**
 * Fila operacional de problemas técnicos.
 * Reutiliza a inbox beta_feedback e o acesso ops já existente.
 * Não cria papel de TI, tickets paralelos, nem permissões novas.
 */
export function ItRoutingPanel({ inbox }: ItRoutingPanelProps) {
  const technical = filterBetaInboxRows(inbox, 'tecnico_aberto');
  void kaiMayMutateBetaFeedback();

  return (
    <section
      id="it-routing"
      className="flex flex-col gap-2 rounded-kuteka border border-slate-200 bg-white p-4"
      aria-labelledby="it-routing-heading"
    >
      <h2 id="it-routing-heading" className="text-sm font-semibold text-slate-800">
        Encaminhamento técnico
      </h2>
      <p className="text-xs text-slate-500">
        Problemas técnicos abertos da inbox de feedback. Visível só com o acesso ops já existente
        (`admin.panel`, `finance.manage` ou Founder). Não há papel de Técnico de TI. Atribuir uma
        tarefa não concede permissões. O cockpit completo, tickets próprios e ajudantes ficam
        bloqueados até autorização de RBAC.
      </p>
      <p className="text-xs text-slate-500">
        A KAI não apaga feedback, não rejeita reclamações e não fecha incidentes críticos.
      </p>
      {technical.length === 0 ? (
        <p className="text-sm text-slate-500">Sem problemas técnicos abertos nesta leitura.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {technical.map((row) => (
            <BetaFeedbackInboxItem key={row.id} row={row} canEdit={false} />
          ))}
        </ul>
      )}
    </section>
  );
}
