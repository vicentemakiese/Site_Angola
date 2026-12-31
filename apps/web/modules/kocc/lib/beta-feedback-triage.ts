import { sanitizeBetaPageContext } from './beta-feedback-status';
import { betaFeedbackCategoryLabel } from './beta-feedback-categories';

const CONTEXT_LABELS: Record<string, string> = {
  locale: 'Idioma',
  viewport: 'Ecrã',
  path: 'Caminho',
  route: 'Rota',
  category: 'Categoria',
  feature: 'Funcionalidade',
  signedIn: 'Sessão',
};

export type BetaPageContextLine = {
  key: string;
  label: string;
  value: string;
};

function formatContextValue(key: string, value: unknown): string {
  if (key === 'category' && typeof value === 'string') {
    return betaFeedbackCategoryLabel(value);
  }
  if (key === 'signedIn') {
    return value === true || value === 'true' ? 'Autenticado' : 'Sem sessão';
  }
  return String(value);
}

/** Ops-facing lines for page_context. Screenshot and secret keys never survive sanitize. */
export function formatBetaPageContextLines(
  raw: Record<string, unknown> | null | undefined,
): BetaPageContextLine[] {
  const clean = sanitizeBetaPageContext(raw);
  if (!clean) return [];
  return Object.entries(clean).map(([key, value]) => ({
    key,
    label: CONTEXT_LABELS[key] ?? key,
    value: formatContextValue(key, value),
  }));
}
