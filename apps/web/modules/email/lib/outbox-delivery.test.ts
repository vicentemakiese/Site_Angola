import { describe, expect, it } from 'vitest';
import { assertDeliverable, buildResendPayload, resolveDeliveryMode } from './outbox-delivery';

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
});
