import { describe, expect, it } from 'vitest';
import {
  assertDeliverable,
  buildIdempotencyKey,
  buildResendPayload,
  canRetry,
  nextRetryDelayMinutes,
  resolveDeliveryMode,
  sanitizeHeaderValue,
  shouldSkipDuplicateSend,
} from './outbox-delivery';

describe('email outbox delivery', () => {
  it('prefers Resend API and falls back to SMTP', () => {
    expect(
      resolveDeliveryMode({ resendApiKey: 're_test', from: 'Kuteka <no-reply@kutekalink.com>' }),
    ).toBe('resend');
    expect(
      resolveDeliveryMode({
        smtpHost: 'smtp.resend.com',
        smtpUser: 'resend',
        smtpPass: 'secret',
        from: 'Kuteka <no-reply@kutekalink.com>',
      }),
    ).toBe('smtp');
    expect(resolveDeliveryMode({ from: 'Kuteka <no-reply@kutekalink.com>' })).toBe('missing');
  });

  it('builds a Resend payload without leaking extra fields', () => {
    expect(
      buildResendPayload(
        { to: 'user@kutekalink.com', subject: 'Kuteka', text: 'Olá' },
        'Kuteka <no-reply@kutekalink.com>',
      ),
    ).toEqual({
      from: 'Kuteka <no-reply@kutekalink.com>',
      to: ['user@kutekalink.com'],
      subject: 'Kuteka',
      text: 'Olá',
    });
  });

  it('rejects incomplete mail', () => {
    expect(() => assertDeliverable({ to: 'invalid', subject: 'x', text: 'y' })).toThrow();
  });

  it('keeps a stable idempotency key and skips already delivered rows', () => {
    expect(buildIdempotencyKey('abc')).toBe('kuteka-outbox-abc');
    expect(buildIdempotencyKey('abc', 'kuteka-outbox-abc')).toBe('kuteka-outbox-abc');
    expect(shouldSkipDuplicateSend({ status: 'sent' })).toBe(true);
    expect(shouldSkipDuplicateSend({ status: 'sending', providerMessageId: 're_123' })).toBe(true);
    expect(shouldSkipDuplicateSend({ status: 'queued' })).toBe(false);
  });

  it('retries failed deliveries with bounded backoff', () => {
    expect(canRetry(1, 5)).toBe(true);
    expect(canRetry(5, 5)).toBe(false);
    expect(nextRetryDelayMinutes(1)).toBe(2);
    expect(nextRetryDelayMinutes(10)).toBe(20);
    expect(sanitizeHeaderValue('Kuteka\r\nBcc: x@y.z')).toBe('Kuteka Bcc: x@y.z');
  });
});
