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

export function buildResendPayload(mail: OutboxMail, from: string) {
  return {
    from,
    to: [mail.to],
    subject: mail.subject,
    text: mail.text,
  };
}

export function assertDeliverable(mail: OutboxMail): void {
  if (!mail.to.includes('@')) throw new Error('valid recipient required');
  if (!mail.subject.trim()) throw new Error('subject required');
  if (!mail.text.trim()) throw new Error('body required');
}
