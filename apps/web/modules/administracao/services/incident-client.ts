'use client';

import { createBrowserClient } from '@/lib/supabase/client';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'acknowledged' | 'mitigating' | 'resolved' | 'closed';
export type IncidentCategory =
  'operations' | 'security' | 'payments' | 'trust' | 'availability' | 'other';

export type OperationalIncident = {
  id: string;
  created_by: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  category: IncidentCategory;
  property_id: string | null;
  assigned_to: string | null;
  resolution: string | null;
  created_at: string;
  resolved_at: string | null;
};

function asObject(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function mapIncident(raw: unknown): OperationalIncident {
  const o = asObject(raw);
  return {
    id: String(o.id),
    created_by: String(o.created_by ?? ''),
    title: String(o.title ?? ''),
    description: String(o.description ?? ''),
    severity: (o.severity as IncidentSeverity) ?? 'medium',
    status: (o.status as IncidentStatus) ?? 'open',
    category: (o.category as IncidentCategory) ?? 'operations',
    property_id: o.property_id != null ? String(o.property_id) : null,
    assigned_to: o.assigned_to != null ? String(o.assigned_to) : null,
    resolution: o.resolution != null ? String(o.resolution) : null,
    created_at: String(o.created_at ?? ''),
    resolved_at: o.resolved_at != null ? String(o.resolved_at) : null,
  };
}

export async function listOperationalIncidents(): Promise<Result<OperationalIncident[]>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('list_operational_incidents', { p_limit: 50 });
    if (error) return { ok: false, message: error.message };
    const rows = Array.isArray(data) ? data : [];
    return { ok: true, data: rows.map(mapIncident) };
  } catch {
    return { ok: false, message: 'Não foi possível carregar os incidentes.' };
  }
}

export async function createOperationalIncident(input: {
  title: string;
  description: string;
  severity: IncidentSeverity;
  category: IncidentCategory;
}): Promise<Result<OperationalIncident>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('create_operational_incident', {
      p_title: input.title,
      p_description: input.description,
      p_severity: input.severity,
      p_category: input.category,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, data: mapIncident(data) };
  } catch {
    return { ok: false, message: 'Não foi possível registar o incidente.' };
  }
}

export async function updateOperationalIncident(input: {
  id: string;
  status: IncidentStatus;
  resolution?: string;
}): Promise<Result<OperationalIncident>> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client.rpc('update_operational_incident', {
      p_id: input.id,
      p_status: input.status,
      p_resolution: input.resolution ?? null,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, data: mapIncident(data) };
  } catch {
    return { ok: false, message: 'Não foi possível actualizar o incidente.' };
  }
}
