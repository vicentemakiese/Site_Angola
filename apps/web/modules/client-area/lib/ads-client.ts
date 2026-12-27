'use client';

import { createBrowserClient } from '@/lib/supabase/client';
import {
  adsFromCampaigns,
  fillAdSlots,
  type ClientAd,
  type ClientAdCampaignSource,
  type ClientAdCompanySource,
} from './ads';

function asMetadata(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export async function loadClientAds(
  placement: 'premium' | 'normal',
): Promise<{ ok: true; data: ClientAd[] } | { ok: false; message: string }> {
  try {
    const client = createBrowserClient();
    const [campaignsRes, providersRes] = await Promise.all([
      client
        .from('finance_campaigns')
        .select('id, code, name, description, active, starts_at, ends_at, created_by, metadata')
        .is('deleted_at', null),
      client
        .from('service_providers')
        .select('id, user_id, business_name, description, active, is_demo')
        .is('deleted_at', null)
        .eq('active', true)
        .eq('is_demo', false),
    ]);

    if (campaignsRes.error) {
      return { ok: true, data: fillAdSlots([], placement === 'premium' ? 2 : 1) };
    }
    if (providersRes.error) {
      return { ok: true, data: fillAdSlots([], placement === 'premium' ? 2 : 1) };
    }

    const campaigns: ClientAdCampaignSource[] = (campaignsRes.data ?? []).map((row) => ({
      id: String(row.id),
      code: (row.code as string | null) ?? null,
      name: String(row.name ?? ''),
      description: (row.description as string | null) ?? null,
      active: Boolean(row.active),
      starts_at: (row.starts_at as string | null) ?? null,
      ends_at: (row.ends_at as string | null) ?? null,
      created_by: (row.created_by as string | null) ?? null,
      metadata: asMetadata(row.metadata),
    }));

    return {
      ok: true,
      data: fillAdSlots(
        adsFromCampaigns(campaigns, (providersRes.data ?? []) as ClientAdCompanySource[], {
          placement,
        }),
        placement === 'premium' ? 2 : 1,
      ),
    };
  } catch {
    return { ok: true, data: fillAdSlots([], placement === 'premium' ? 2 : 1) };
  }
}
