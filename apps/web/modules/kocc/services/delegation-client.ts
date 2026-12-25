'use client';

import { createBrowserClient } from '@/lib/supabase/client';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export type PermissionGrantRow = {
  id: string;
  user_id: string;
  permission_code: string;
  granted_by: string;
  reason: string;
  granted_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  revoke_reason: string | null;
};

function asObject(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

export async function listPermissionGrants(userId?: string): Promise<Result<PermissionGrantRow[]>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('founder_list_permission_grants', {
      p_user_id: userId ?? null,
    });
    if (error) return { ok: false, message: error.message };
    const rows = Array.isArray(data) ? data : [];
    return {
      ok: true,
      data: rows.map((row) => {
        const o = asObject(row);
        return {
          id: String(o.id),
          user_id: String(o.user_id),
          permission_code: String(o.permission_code),
          granted_by: String(o.granted_by),
          reason: String(o.reason ?? ''),
          granted_at: String(o.granted_at ?? ''),
          revoked_at: o.revoked_at != null ? String(o.revoked_at) : null,
          revoked_by: o.revoked_by != null ? String(o.revoked_by) : null,
          revoke_reason: o.revoke_reason != null ? String(o.revoke_reason) : null,
        };
      }),
    };
  } catch {
    return { ok: false, message: 'Não foi possível carregar as autorizações.' };
  }
}

export async function grantPermission(input: {
  userId: string;
  permissionCode: string;
  reason: string;
}): Promise<Result<Record<string, unknown>>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('founder_grant_permission', {
      p_user_id: input.userId,
      p_permission_code: input.permissionCode,
      p_reason: input.reason,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, data: asObject(data) };
  } catch {
    return { ok: false, message: 'Não foi possível atribuir a permissão.' };
  }
}

export async function revokePermission(input: {
  userId: string;
  permissionCode: string;
  reason: string;
}): Promise<Result<Record<string, unknown>>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('founder_revoke_permission', {
      p_user_id: input.userId,
      p_permission_code: input.permissionCode,
      p_reason: input.reason,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, data: asObject(data) };
  } catch {
    return { ok: false, message: 'Não foi possível retirar a permissão.' };
  }
}

export async function revokeRole(input: {
  userId: string;
  roleCode: string;
  reason: string;
}): Promise<Result<Record<string, unknown>>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('founder_revoke_role', {
      p_user_id: input.userId,
      p_role_code: input.roleCode,
      p_reason: input.reason,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, data: asObject(data) };
  } catch {
    return { ok: false, message: 'Não foi possível retirar o papel.' };
  }
}
