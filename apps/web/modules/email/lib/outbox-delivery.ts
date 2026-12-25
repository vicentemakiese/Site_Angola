export type OutboxMail = {
  to: string;
  subject: string;
  text: string;
};

export type DeliveryConfig = {
  resendApiKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  from: string;
};

export function resolveDeliveryMode(config: DeliveryConfig): 'resend' | 'smtp' | 'missing' {
  if (config.resendApiKey) return 'resend';
  if (config.smtpHost && config.smtpUser && config.smtpPass) return 'smtp';
  return 'missing';
}

export function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function buildIdempotencyKey(outboxId: string, existing?: string | null): string {
  const current = existing?.trim();
  if (current) return current;
  return `kuteka-outbox-${outboxId}`;
}

export function shouldSkipDuplicateSend(input: {
  status: string;
  providerMessageId?: string | null;
}): boolean {
  return input.status === 'sent' || Boolean(input.providerMessageId);
}

export function nextRetryDelayMinutes(attemptCount: number): number {
  return Math.min(60, Math.max(2, attemptCount * 2));
}

export function canRetry(attemptCount: number, maxAttempts = 5): boolean {
  return attemptCount < maxAttempts;
}

export function buildResendPayload(mail: OutboxMail, from: string) {
  return {
    from,
    to: [mail.to],
    subject: sanitizeHeaderValue(mail.subject),
    text: mail.text,
  };
}

export function assertDeliverable(mail: OutboxMail): void {
  if (!mail.to.includes('@')) throw new Error('valid recipient required');
  if (!mail.subject.trim()) throw new Error('subject required');
  if (!mail.text.trim()) throw new Error('body required');
}
