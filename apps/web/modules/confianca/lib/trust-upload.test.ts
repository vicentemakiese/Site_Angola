import { describe, expect, it } from 'vitest';
import {
  buildTrustStoragePath,
  isAllowedTrustUploadMime,
  TRUST_UPLOAD_MAX_BYTES,
  validateTrustUploadFile,
} from './trust-upload';

describe('trust upload guards', () => {
  it('accepts identity-documents mime types within 10MB', () => {
    expect(isAllowedTrustUploadMime('image/jpeg')).toBe(true);
    expect(isAllowedTrustUploadMime('application/pdf')).toBe(true);
    expect(validateTrustUploadFile({ type: 'image/png', size: 1200 }).ok).toBe(true);
  });

  it('rejects unknown types and oversized files', () => {
    expect(validateTrustUploadFile({ type: 'text/plain', size: 10 })).toEqual({
      ok: false,
      reason: 'type',
    });
    expect(
      validateTrustUploadFile({ type: 'application/pdf', size: TRUST_UPLOAD_MAX_BYTES + 1 }),
    ).toEqual({ ok: false, reason: 'size' });
  });

  it('stores files under the owner folder', () => {
    expect(buildTrustStoragePath('user-1', 'front', 'application/pdf', 'abc')).toBe(
      'user-1/trust-front-abc.pdf',
    );
    expect(buildTrustStoragePath('user-1', 'back', 'image/webp', 'xyz')).toBe(
      'user-1/trust-back-xyz.webp',
    );
  });
});
