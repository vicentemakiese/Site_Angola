/** Client-side guards for Confiança document uploads — mirrors bucket identity-documents (0018). */

export const TRUST_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

export const TRUST_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export type TrustUploadMime = (typeof TRUST_UPLOAD_MIME_TYPES)[number];

export function isAllowedTrustUploadMime(mime: string): mime is TrustUploadMime {
  return (TRUST_UPLOAD_MIME_TYPES as readonly string[]).includes(mime);
}

export function trustUploadExtension(mime: string): string | null {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'application/pdf') return 'pdf';
  return null;
}

export function validateTrustUploadFile(
  file: { type: string; size: number } | null | undefined,
): { ok: true } | { ok: false; reason: 'missing' | 'type' | 'size' } {
  if (!file) return { ok: false, reason: 'missing' };
  if (!isAllowedTrustUploadMime(file.type)) return { ok: false, reason: 'type' };
  if (file.size <= 0 || file.size > TRUST_UPLOAD_MAX_BYTES) return { ok: false, reason: 'size' };
  return { ok: true };
}

export function buildTrustStoragePath(
  userId: string,
  side: 'front' | 'back',
  mime: string,
  id: string,
): string | null {
  const ext = trustUploadExtension(mime);
  if (!ext || !userId.trim() || !id.trim()) return null;
  return `${userId}/trust-${side}-${id}.${ext}`;
}
