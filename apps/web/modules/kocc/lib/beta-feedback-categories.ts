/** User-facing feedback categories mapped onto live beta_feedback.kind values. */

import type { BetaFeedbackKind } from './beta-feedback-status';

export const BETA_FEEDBACK_CATEGORIES = [
  'tecnico',
  'ux',
  'sugestao',
  'reclamacao',
  'avaliacao',
  'pedido',
] as const;

export type BetaFeedbackCategory = (typeof BETA_FEEDBACK_CATEGORIES)[number];

/** Live schema kinds from migration 0046. New kinds wait for migration 0066. */
export const LIVE_KIND_BY_CATEGORY: Record<BetaFeedbackCategory, BetaFeedbackKind> = {
  tecnico: 'bug',
  ux: 'feedback',
  sugestao: 'feedback',
  reclamacao: 'reclamacao',
  avaliacao: 'avaliacao',
  pedido: 'feedback',
};

export const INTENDED_KIND_BY_CATEGORY: Record<BetaFeedbackCategory, string> = {
  tecnico: 'bug',
  ux: 'ux',
  sugestao: 'feedback',
  reclamacao: 'reclamacao',
  avaliacao: 'avaliacao',
  pedido: 'pedido',
};

export function isBetaFeedbackCategory(value: string): value is BetaFeedbackCategory {
  return (BETA_FEEDBACK_CATEGORIES as readonly string[]).includes(value);
}

export function liveKindForCategory(category: BetaFeedbackCategory): BetaFeedbackKind {
  return LIVE_KIND_BY_CATEGORY[category];
}

export function categoryFromKindAndContext(
  kind: string,
  pageContext?: Record<string, unknown> | null,
): BetaFeedbackCategory {
  const raw = pageContext && typeof pageContext.category === 'string' ? pageContext.category : '';
  if (isBetaFeedbackCategory(raw)) return raw;
  if (kind === 'bug') return 'tecnico';
  if (kind === 'reclamacao') return 'reclamacao';
  if (kind === 'avaliacao') return 'avaliacao';
  if (kind === 'ux') return 'ux';
  if (kind === 'pedido') return 'pedido';
  return 'sugestao';
}

export function isTechnicalFeedback(row: {
  kind: string;
  page_context?: Record<string, unknown> | null;
}): boolean {
  return categoryFromKindAndContext(row.kind, row.page_context) === 'tecnico';
}

export function betaFeedbackCategoryLabel(category: string): string {
  switch (category) {
    case 'tecnico':
      return 'Erro ou problema técnico';
    case 'ux':
      return 'Problema de utilização ou navegação';
    case 'sugestao':
      return 'Sugestão de melhoria';
    case 'reclamacao':
      return 'Reclamação';
    case 'avaliacao':
      return 'Avaliação da experiência';
    case 'pedido':
      return 'Pedido de funcionalidade, produto ou serviço';
    default:
      return category;
  }
}

export function categoriesForKinds(
  kinds?: readonly string[] | null,
): readonly BetaFeedbackCategory[] {
  if (!kinds?.length) return BETA_FEEDBACK_CATEGORIES;
  const mapped = new Set<BetaFeedbackCategory>();
  for (const kind of kinds) {
    if (kind === 'bug') mapped.add('tecnico');
    else if (kind === 'reclamacao') mapped.add('reclamacao');
    else if (kind === 'avaliacao') mapped.add('avaliacao');
    else if (kind === 'feedback') mapped.add('sugestao');
    else if (isBetaFeedbackCategory(kind)) mapped.add(kind);
  }
  return mapped.size > 0
    ? BETA_FEEDBACK_CATEGORIES.filter((item) => mapped.has(item))
    : BETA_FEEDBACK_CATEGORIES;
}
