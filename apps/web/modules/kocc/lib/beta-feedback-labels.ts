import { betaFeedbackCategoryLabel, categoryFromKindAndContext } from './beta-feedback-categories';

/** Pure labels for beta_feedback.kind — shared by KOCC inbox UI + tests. */
export function betaFeedbackKindLabel(
  kind: string,
  pageContext?: Record<string, unknown> | null,
): string {
  const raw = pageContext && typeof pageContext.category === 'string' ? pageContext.category : '';
  if (raw) return betaFeedbackCategoryLabel(categoryFromKindAndContext(kind, pageContext));
  if (kind === 'bug' || kind === 'feedback' || kind === 'avaliacao' || kind === 'reclamacao') {
    return betaFeedbackCategoryLabel(categoryFromKindAndContext(kind, pageContext));
  }
  return kind;
}
