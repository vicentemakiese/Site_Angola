'use client';

import { createBrowserClient } from '@/lib/supabase/client';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export type RewardProgramRow = {
  id: string;
  code: string;
  label: string;
  description: string | null;
  enabled: boolean;
  config: Record<string, unknown>;
};

export type EmailOutboxRow = {
  id: string;
  to_email: string;
  template_code: string;
  subject: string;
  status: string;
  created_at: string;
  last_error: string | null;
};

function asObject(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

export async function listRewardPrograms(): Promise<Result<RewardProgramRow[]>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('list_reward_programs');
    if (error) return { ok: false, message: error.message };
    const rows = Array.isArray(data) ? data : [];
    return {
      ok: true,
      data: rows.map((row) => {
        const o = asObject(row);
        return {
          id: String(o.id),
          code: String(o.code),
          label: String(o.label ?? o.code),
          description: o.description != null ? String(o.description) : null,
          enabled: Boolean(o.enabled),
          config: asObject(o.config),
        };
      }),
    };
  } catch {
    return { ok: false, message: 'Não foi possível carregar as recompensas.' };
  }
}

export async function configureRewardProgram(input: {
  code: string;
  label: string;
  description: string;
  config: Record<string, unknown>;
  reason: string;
}): Promise<Result<RewardProgramRow>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('founder_configure_reward_program', {
      p_code: input.code,
      p_label: input.label,
      p_description: input.description,
      p_enabled: false,
      p_config: input.config,
      p_reason: input.reason,
    });
    if (error) return { ok: false, message: error.message };
    const o = asObject(data);
    return {
      ok: true,
      data: {
        id: String(o.id ?? ''),
        code: String(o.code ?? input.code),
        label: String(o.label ?? input.label),
        description: o.description != null ? String(o.description) : input.description,
        enabled: Boolean(o.enabled),
        config: asObject(o.config),
      },
    };
  } catch {
    return { ok: false, message: 'Não foi possível guardar a configuração.' };
  }
}

export async function listEmailOutbox(): Promise<Result<EmailOutboxRow[]>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('list_notification_email_outbox', { p_limit: 50 });
    if (error) return { ok: false, message: error.message };
    const rows = Array.isArray(data) ? data : [];
    return {
      ok: true,
      data: rows.map((row) => {
        const o = asObject(row);
        return {
          id: String(o.id),
          to_email: String(o.to_email ?? ''),
          template_code: String(o.template_code ?? ''),
          subject: String(o.subject ?? ''),
          status: String(o.status ?? ''),
          created_at: String(o.created_at ?? ''),
          last_error: o.last_error != null ? String(o.last_error) : null,
        };
      }),
    };
  } catch {
    return { ok: false, message: 'Não foi possível carregar a fila de emails.' };
  }
}
