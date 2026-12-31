/** Pure inbox filter for beta_feedback.kind / status / category — migration 0046. */

import {
  categoryFromKindAndContext,
  isTechnicalFeedback,
  type BetaFeedbackCategory,
} from './beta-feedback-categories';

export type BetaInboxFilter =
  | 'all'
  | 'feedback'
  | 'bug'
  | 'avaliacao'
  | 'reclamacao'
  | 'open'
  | 'resolvido'
  | 'tecnico'
  | 'ux'
  | 'sugestao'
  | 'pedido'
  | 'tecnico_aberto';

const OPEN_STATUSES = new Set([
  'received',
  'em_analise',
  'classificado',
  'aceite',
  'em_desenvolvimento',
]);

const CLOSED_STATUSES = new Set([
  'resolvido',
  'duplicado',
  'nao_reproduzivel',
  'validado',
  'fechado',
  'rejeitado',
]);

export type BetaInboxRow = {
  kind: string;
  status?: string | null;
  page_context?: Record<string, unknown> | null;
};

export function isOpenBetaFeedbackStatus(status?: string | null): boolean {
  return !status || OPEN_STATUSES.has(status);
}

export function filterBetaInboxRows<T extends BetaInboxRow>(
  rows: T[],
  filter: BetaInboxFilter,
): T[] {
  if (filter === 'all') return rows;
  if (filter === 'open') {
    return rows.filter((row) => isOpenBetaFeedbackStatus(row.status));
  }
  if (filter === 'resolvido') {
    return rows.filter((row) => Boolean(row.status && CLOSED_STATUSES.has(row.status)));
  }
  if (filter === 'tecnico_aberto') {
    return rows.filter((row) => isTechnicalFeedback(row) && isOpenBetaFeedbackStatus(row.status));
  }
  if (
    filter === 'tecnico' ||
    filter === 'ux' ||
    filter === 'sugestao' ||
    filter === 'pedido' ||
    filter === 'avaliacao' ||
    filter === 'reclamacao'
  ) {
    return rows.filter((row) => categoryFromKindAndContext(row.kind, row.page_context) === filter);
  }
  if (filter === 'bug') {
    return rows.filter((row) => row.kind === 'bug' || isTechnicalFeedback(row));
  }
  if (filter === 'feedback') {
    return rows.filter((row) => {
      const category = categoryFromKindAndContext(row.kind, row.page_context);
      return category === 'sugestao' || category === 'ux' || category === 'pedido';
    });
  }
  return rows.filter((row) => row.kind === filter);
}

export type BetaInboxTotals = {
  total: number;
  open: number;
  closed: number;
  byCategory: Record<BetaFeedbackCategory, number>;
};

export function summarizeBetaInbox(rows: BetaInboxRow[]): BetaInboxTotals {
  const byCategory: Record<BetaFeedbackCategory, number> = {
    tecnico: 0,
    ux: 0,
    sugestao: 0,
    reclamacao: 0,
    avaliacao: 0,
    pedido: 0,
  };
  let open = 0;
  let closed = 0;
  for (const row of rows) {
    const category = categoryFromKindAndContext(row.kind, row.page_context);
    byCategory[category] += 1;
    if (isOpenBetaFeedbackStatus(row.status)) open += 1;
    else closed += 1;
  }
  return { total: rows.length, open, closed, byCategory };
}
