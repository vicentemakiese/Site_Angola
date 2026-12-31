/** Beta feedback status workflow — live schema mirrors migrations 0046 / 0059. */

export const LIVE_BETA_FEEDBACK_STATUSES = [
  'received',
  'em_analise',
  'classificado',
  'em_desenvolvimento',
  'resolvido',
  'duplicado',
  'nao_reproduzivel',
] as const;

export const INTENDED_BETA_FEEDBACK_STATUSES = [
  'received',
  'em_analise',
  'classificado',
  'aceite',
  'em_desenvolvimento',
  'resolvido',
  'validado',
  'fechado',
  'duplicado',
  'nao_reproduzivel',
  'rejeitado',
] as const;

/** Statuses the live check constraint currently accepts. */
export const BETA_FEEDBACK_STATUSES = LIVE_BETA_FEEDBACK_STATUSES;

export type LiveBetaFeedbackStatus = (typeof LIVE_BETA_FEEDBACK_STATUSES)[number];
export type IntendedBetaFeedbackStatus = (typeof INTENDED_BETA_FEEDBACK_STATUSES)[number];
export type BetaFeedbackStatus = LiveBetaFeedbackStatus;

export const BETA_FEEDBACK_KINDS = ['feedback', 'bug', 'avaliacao', 'reclamacao'] as const;

export type BetaFeedbackKind = (typeof BETA_FEEDBACK_KINDS)[number];

export const PENDING_MIGRATION_STATUSES: ReadonlySet<string> = new Set([
  'aceite',
  'validado',
  'fechado',
  'rejeitado',
]);

export function isBetaFeedbackStatus(value: string): value is BetaFeedbackStatus {
  return (LIVE_BETA_FEEDBACK_STATUSES as readonly string[]).includes(value);
}

export function isIntendedBetaFeedbackStatus(value: string): value is IntendedBetaFeedbackStatus {
  return (INTENDED_BETA_FEEDBACK_STATUSES as readonly string[]).includes(value);
}

export function isLivePersistableBetaFeedbackStatus(
  value: string,
): value is LiveBetaFeedbackStatus {
  return isBetaFeedbackStatus(value);
}

export function isValidBetaFeedbackKindExpanded(kind: string): kind is BetaFeedbackKind {
  return (BETA_FEEDBACK_KINDS as readonly string[]).includes(kind);
}

export function statusRequiresJustification(status: string): boolean {
  return status === 'rejeitado';
}

/** Allowed transitions (ops triage). Terminals reopen only to em_analise or received. */
const TERMINAL: ReadonlySet<string> = new Set([
  'resolvido',
  'duplicado',
  'nao_reproduzivel',
  'fechado',
  'rejeitado',
  'validado',
]);

export function canTransitionBetaFeedbackStatus(from: string, to: string): boolean {
  if (!isIntendedBetaFeedbackStatus(from) || !isIntendedBetaFeedbackStatus(to)) return false;
  if (from === to) return true;
  if (TERMINAL.has(from)) {
    return to === 'em_analise' || to === 'received';
  }
  return true;
}

export function betaFeedbackStatusLabel(status: string): string {
  switch (status) {
    case 'received':
      return 'NOVO';
    case 'em_analise':
      return 'EM ANÁLISE';
    case 'classificado':
      return 'CLASSIFICADO';
    case 'aceite':
      return 'ACEITE';
    case 'em_desenvolvimento':
      return 'EM DESENVOLVIMENTO';
    case 'resolvido':
      return 'RESOLVIDO';
    case 'validado':
      return 'VALIDADO';
    case 'fechado':
      return 'FECHADO';
    case 'duplicado':
      return 'DUPLICADO';
    case 'nao_reproduzivel':
      return 'NÃO REPRODUZÍVEL';
    case 'rejeitado':
      return 'REJEITADO';
    default:
      return status;
  }
}

const BLOCKED_CONTEXT_KEYS = new Set([
  'screenshot',
  'screenshot_url',
  'image',
  'imageBase64',
  'blob',
  'password',
  'passwd',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'credential',
  'credentials',
  'authorization',
  'cookie',
  'apiKey',
  'api_key',
]);

function isBlockedContextKey(key: string): boolean {
  if (BLOCKED_CONTEXT_KEYS.has(key)) return true;
  const lower = key.toLowerCase();
  return (
    lower.includes('password') ||
    lower.includes('token') ||
    lower.includes('secret') ||
    lower.includes('credential')
  );
}

/** Sanitize optional page_context — strips screenshot and secret keys; caps size. */
export function sanitizeBetaPageContext(
  raw: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isBlockedContextKey(key)) continue;
    if (value == null) continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      out[key] = typeof value === 'string' && value.length > 500 ? value.slice(0, 500) : value;
    }
  }
  const encoded = JSON.stringify(out);
  if (encoded.length > 3500) return null;
  return Object.keys(out).length > 0 ? out : null;
}
