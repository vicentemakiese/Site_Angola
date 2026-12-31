'use client';

import {
  reviewTrustDocumentSchema,
  submitTrustDocumentSchema,
  type ReviewTrustDocumentInput,
  type SubmitTrustDocumentInput,
} from '@kuteka/validation';
import { writeAuditLog } from '@kuteka/database';
import { compressImageFile } from '@/lib/media/compress-image';
import { createBrowserClient } from '@/lib/supabase/client';
import { resolveUiLocale } from '@/modules/i18n/resolve-locale';
import { getConfiancaCopy } from '../content';
import { buildTrustStoragePath, validateTrustUploadFile } from '../lib/trust-upload';

export type TrustDocumentRow = {
  id: string;
  user_id: string;
  property_id: string | null;
  doc_type: string;
  status: string;
  notes: string | null;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  front_storage_path?: string | null;
  back_storage_path?: string | null;
};

const TRUST_SELECT =
  'id, user_id, property_id, doc_type, status, notes, rejection_reason, reviewed_by, reviewed_at, created_at, updated_at';

const TRUST_SELECT_WITH_FILES = `${TRUST_SELECT}, front_storage_path, back_storage_path`;

async function selectTrustRows(
  client: ReturnType<typeof createBrowserClient>,
  build: (select: string) => PromiseLike<{ data: unknown; error: { message?: string } | null }>,
): Promise<{ data: TrustDocumentRow[] | null; error: { message?: string } | null }> {
  const withFiles = await build(TRUST_SELECT_WITH_FILES);
  if (!withFiles.error) {
    return { data: (withFiles.data as TrustDocumentRow[]) ?? [], error: null };
  }
  const fallback = await build(TRUST_SELECT);
  return {
    data: (fallback.data as TrustDocumentRow[]) ?? [],
    error: fallback.error,
  };
}

async function uploadTrustFile(
  userId: string,
  side: 'front' | 'back',
  file: File,
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  const copy = getConfiancaCopy(resolveUiLocale());
  const valid = validateTrustUploadFile(file);
  if (!valid.ok) {
    return {
      ok: false,
      message:
        valid.reason === 'size'
          ? copy.fileTooLarge
          : valid.reason === 'type'
            ? copy.fileTypeInvalid
            : copy.fileRequired,
    };
  }
  try {
    const client = createBrowserClient();
    const prepared =
      file.type === 'application/pdf'
        ? file
        : await compressImageFile(file, { maxWidth: 2000, maxHeight: 2000, quality: 0.88 });
    const path = buildTrustStoragePath(
      userId,
      side,
      prepared.type || file.type,
      crypto.randomUUID(),
    );
    if (!path) return { ok: false, message: copy.fileTypeInvalid };
    const { error } = await client.storage
      .from('identity-documents')
      .upload(path, prepared, { contentType: prepared.type || file.type, upsert: false });
    if (error) return { ok: false, message: copy.uploadError };
    return { ok: true, path };
  } catch {
    return { ok: false, message: copy.uploadError };
  }
}

export async function createTrustDocumentSignedUrl(
  path: string,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const copy = getConfiancaCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const { data, error } = await client.storage
      .from('identity-documents')
      .createSignedUrl(path, 120);
    if (error || !data?.signedUrl) return { ok: false, message: copy.loadError };
    return { ok: true, url: data.signedUrl };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

export async function listMyTrustDocuments(): Promise<
  { ok: true; data: TrustDocumentRow[] } | { ok: false; message: string }
> {
  const copy = getConfiancaCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();
    if (userError || !user) return { ok: false, message: copy.forbidden };

    const { data, error } = await selectTrustRows(client, (select) =>
      client
        .from('trust_documents')
        .select(select)
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(50),
    );

    if (error) return { ok: false, message: copy.loadError };
    return { ok: true, data: data ?? [] };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

export async function listPendingTrustDocuments(): Promise<
  { ok: true; data: TrustDocumentRow[] } | { ok: false; message: string }
> {
  const copy = getConfiancaCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const { data, error } = await selectTrustRows(client, (select) =>
      client
        .from('trust_documents')
        .select(select)
        .in('status', ['submitted', 'under_review'])
        .is('deleted_at', null)
        .order('created_at', { ascending: true })
        .limit(100),
    );

    if (error) {
      if (error.message?.toLowerCase().includes('admin.panel')) {
        return { ok: false, message: copy.reviewForbidden };
      }
      return { ok: false, message: copy.loadError };
    }
    return { ok: true, data: data ?? [] };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

export async function submitTrustDocument(
  input: SubmitTrustDocumentInput,
  files?: { front?: File | null; back?: File | null },
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const copy = getConfiancaCopy(resolveUiLocale());
  const parsed = submitTrustDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? copy.saveError };
  }

  try {
    const client = createBrowserClient();
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();
    if (userError || !user) return { ok: false, message: copy.forbidden };

    const v = parsed.data;
    let frontPath: string | null = null;
    let backPath: string | null = null;
    if (files?.front) {
      const frontUp = await uploadTrustFile(user.id, 'front', files.front);
      if (!frontUp.ok) return frontUp;
      frontPath = frontUp.path;
    }
    if (files?.back) {
      const backUp = await uploadTrustFile(user.id, 'back', files.back);
      if (!backUp.ok) return backUp;
      backPath = backUp.path;
    }

    const { data, error } = await client
      .from('trust_documents')
      .insert({
        user_id: user.id,
        doc_type: v.docType,
        notes: v.notes?.trim() ? v.notes.trim() : null,
        property_id: v.propertyId || null,
        status: 'submitted',
        front_storage_path: frontPath,
        back_storage_path: backPath,
        created_by: user.id,
        updated_by: user.id,
      })
      .select('id')
      .single();

    if (error || !data) {
      if (error?.code === '42501' || error?.message?.toLowerCase().includes('policy')) {
        return { ok: false, message: copy.forbidden };
      }
      return { ok: false, message: copy.saveError };
    }

    try {
      await writeAuditLog(client, {
        action: 'trust.document_submitted',
        entityType: 'trust_document',
        entityId: data.id,
        metadata: { doc_type: v.docType },
      });
    } catch {
      // best-effort
    }

    return { ok: true, id: data.id as string };
  } catch {
    return { ok: false, message: copy.saveError };
  }
}

export async function reviewTrustDocument(
  input: ReviewTrustDocumentInput,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const copy = getConfiancaCopy(resolveUiLocale());
  const parsed = reviewTrustDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? copy.saveError };
  }

  try {
    const client = createBrowserClient();
    const { error } = await client.rpc('review_trust_document', {
      p_document_id: parsed.data.documentId,
      p_status: parsed.data.status,
      p_rejection_reason: parsed.data.rejectionReason?.trim() || null,
    });

    if (error) {
      if (error.message?.toLowerCase().includes('admin.panel')) {
        return { ok: false, message: copy.reviewForbidden };
      }
      if (error.message?.toLowerCase().includes('rejection reason')) {
        return { ok: false, message: copy.rejectionReasonRequired };
      }
      return { ok: false, message: copy.saveError };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: copy.saveError };
  }
}
