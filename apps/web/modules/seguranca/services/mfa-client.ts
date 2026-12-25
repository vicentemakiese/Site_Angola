'use client';

import { createBrowserClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/modules/authentication/lib/supabase-config';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

function clientOrNull() {
  if (!isSupabaseConfigured()) return null;
  try {
    return createBrowserClient();
  } catch {
    return null;
  }
}

export async function enrollTotp(): Promise<
  Result<{ factorId: string; qr: string; secret: string }>
> {
  const client = clientOrNull();
  if (!client) return { ok: false, message: 'Autenticação indisponível.' };
  const { data, error } = await client.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'Kuteka',
  });
  if (error || !data)
    return { ok: false, message: error?.message || 'Não foi possível iniciar o 2FA.' };
  return {
    ok: true,
    data: {
      factorId: data.id,
      qr: data.totp.qr_code,
      secret: data.totp.secret,
    },
  };
}

export async function verifyTotpEnrollment(input: {
  factorId: string;
  code: string;
}): Promise<Result<{ ok: true }>> {
  const client = clientOrNull();
  if (!client) return { ok: false, message: 'Autenticação indisponível.' };
  const challenge = await client.auth.mfa.challenge({ factorId: input.factorId });
  if (challenge.error || !challenge.data) {
    return { ok: false, message: challenge.error?.message || 'Desafio 2FA falhou.' };
  }
  const verified = await client.auth.mfa.verify({
    factorId: input.factorId,
    challengeId: challenge.data.id,
    code: input.code,
  });
  if (verified.error) return { ok: false, message: verified.error.message };
  return { ok: true, data: { ok: true } };
}
