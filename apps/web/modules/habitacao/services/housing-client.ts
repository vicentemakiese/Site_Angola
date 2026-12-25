'use client';

import {
  clientPreferencesSchema,
  expressInterestSchema,
  type ClientPreferencesInput,
  type ExpressInterestInput,
} from '@kuteka/validation';
import { writeAuditLog } from '@kuteka/database';
import { createBrowserClient } from '@/lib/supabase/client';
import { resolveUiLocale } from '@/modules/i18n/resolve-locale';
import { getHabitacaoCopy } from '../content';
import { openingAllows } from '@/modules/kocc/lib/opening-settings';

import { HOUSING_ENRICHED_SELECT, HOUSING_ENRICHED_SELECT_V13 } from '@/modules/listings/types';

export type HousingPropertyRow = {
  id: string;
  code: string;
  title: string;
  owner_id?: string | null;
  property_type: string;
  purpose: string;
  province: string | null;
  city: string | null;
  address_line: string | null;
  status: string;
  notes: string | null;
  price_aoa: number | null;
  bedrooms: number | null;
  cover_image_url: string | null;
  is_demo: boolean;
  created_at: string;
  description?: string | null;
  video_url?: string | null;
  virtual_tour_url?: string | null;
  floor_plan_url?: string | null;
  documents_url?: string | null;
  year_built?: number | null;
  renovated_year?: number | null;
  area_useful_m2?: number | null;
  area_total_m2?: number | null;
  floors?: number | null;
  bathrooms?: number | null;
  parking_spaces?: number | null;
  monthly_condo_aoa?: number | null;
  condo_rules?: string | null;
  amenities?: unknown;
  latitude?: number | null;
  longitude?: number | null;
  location_exact?: boolean | null;
  neighborhood?: string | null;
  nearby_notes?: string | null;
  expected_available_on?: string | null;
  availability_note?: string | null;
  kuteka_score?: number | null;
  review_status?: string | null;
  general_visible_at?: string | null;
  premium_visible_at?: string | null;
  lifecycle_status?: string | null;
};

const MARKET_LIFECYCLES = new Set([
  'publicado',
  'janela_premium',
  'em_negociacao',
  'disponivel_novamente',
]);

/**
 * Mercado Kuteka (D3): inventário DEMO não é oferta pública.
 * Dados `is_demo` permanecem na BD (KOCC / contas internas). Não apagar.
 * Listagens reais precisam de aprovação + janela de visibilidade.
 */
export function isHousingRowPubliclyVisible(row: HousingPropertyRow, now = Date.now()): boolean {
  if (row.is_demo) return false;
  if (row.status !== 'active') return false;
  const review = row.review_status ?? 'approved';
  if (review !== 'approved') return false;
  if (row.premium_visible_at) {
    const premiumAt = Date.parse(row.premium_visible_at);
    if (!Number.isNaN(premiumAt) && premiumAt > now) return false;
  }
  if (row.lifecycle_status && !MARKET_LIFECYCLES.has(row.lifecycle_status)) return false;
  return true;
}

/** CTA “avisar-me” só em contexto de disponibilidade futura (KUT-REQ-011). */
export function shouldOfferAvailabilityNotify(row: HousingPropertyRow, now = Date.now()): boolean {
  if (row.is_demo) return false;
  const life = row.lifecycle_status;
  if (
    life === 'libertacao_prevista' ||
    life === 'temporariamente_indisponivel' ||
    life === 'em_manutencao'
  ) {
    return true;
  }
  if (row.expected_available_on) {
    const availableAt = Date.parse(row.expected_available_on);
    if (!Number.isNaN(availableAt) && availableAt > now) return true;
  }
  return false;
}

export type ClientPreferencesRow = {
  user_id: string;
  purpose: string | null;
  province: string | null;
  city: string | null;
  updated_at: string;
};

const PROPERTY_SELECT = HOUSING_ENRICHED_SELECT;

export async function getClientPreferences(): Promise<
  { ok: true; data: ClientPreferencesRow | null } | { ok: false; message: string }
> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();
    if (userError || !user) return { ok: false, message: copy.forbidden };

    const { data, error } = await client
      .from('client_preferences')
      .select('user_id, purpose, province, city, updated_at')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) return { ok: false, message: copy.loadError };
    return { ok: true, data: (data as ClientPreferencesRow | null) ?? null };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

export async function saveClientPreferences(
  input: ClientPreferencesInput,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  const parsed = clientPreferencesSchema.safeParse(input);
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
    const row = {
      user_id: user.id,
      purpose: v.purpose ?? null,
      province: v.province || null,
      city: v.city || null,
      created_by: user.id,
      updated_by: user.id,
    };

    const { error } = await client.from('client_preferences').upsert(row, {
      onConflict: 'user_id',
    });

    if (error) {
      if (error.code === '42501' || error.message?.toLowerCase().includes('policy')) {
        return { ok: false, message: copy.forbidden };
      }
      return { ok: false, message: copy.saveError };
    }

    try {
      await writeAuditLog(client, {
        action: 'housing.preferences_saved',
        entityType: 'client_preferences',
        entityId: user.id,
        metadata: {
          purpose: row.purpose,
          province: row.province,
          city: row.city,
        },
      });
    } catch {
      // best-effort
    }

    return { ok: true };
  } catch {
    return { ok: false, message: copy.saveError };
  }
}

export type ExploreFilters = {
  purpose?: string | null;
  province?: string | null;
  city?: string | null;
  propertyType?: string | null;
  query?: string | null;
  /** Marketplace futuro — expected_available_on. */
  futureAvailability?: boolean | null;
};

export type ExploreCursor = { at: string; id: string };

export type ExplorePageParams = ExploreFilters & {
  /** Zero-based row offset (Supabase range). */
  offset?: number;
  /** Page size — keep small for feed fluidity (default 12). */
  limit?: number;
  /** Continues after the last row already shown. */
  cursor?: ExploreCursor | null;
};

export type ExplorePageResult = {
  rows: HousingPropertyRow[];
  offset: number;
  limit: number;
  hasMore: boolean;
  nextOffset: number;
  nextCursor: ExploreCursor | null;
};

const DEFAULT_EXPLORE_LIMIT = 12;
/** Legacy callers that still want a bounded one-shot list. */
const LEGACY_EXPLORE_CAP = 48;

function filterByQuery(rows: HousingPropertyRow[], query?: string | null): HousingPropertyRow[] {
  const q = query?.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (r) =>
      r.title.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      (r.city ?? '').toLowerCase().includes(q) ||
      (r.province ?? '').toLowerCase().includes(q) ||
      (r.address_line ?? '').toLowerCase().includes(q),
  );
}

const PROPERTY_SELECT_CORE =
  'id, code, title, property_type, purpose, province, city, address_line, status, notes, price_aoa, bedrooms, cover_image_url, is_demo, created_at, kuteka_score, review_status, general_visible_at, premium_visible_at, lifecycle_status';

const PROPERTY_SELECT_CORE_GEO = `${PROPERTY_SELECT_CORE}, latitude, longitude, location_exact, neighborhood`;

const PROPERTY_SELECT_FUTURE =
  'id, code, title, property_type, purpose, province, city, address_line, status, notes, price_aoa, bedrooms, cover_image_url, is_demo, created_at, expected_available_on, availability_note, kuteka_score, review_status, general_visible_at, premium_visible_at, lifecycle_status';

const PROPERTY_SELECT_FUTURE_GEO = `${PROPERTY_SELECT_FUTURE}, latitude, longitude, location_exact, neighborhood`;

/**
 * Paginated explore — foundation for infinite feed at scale.
 * Uses Supabase `.range(from, to)` instead of loading hundreds of rows.
 * List/feed uses core columns (lighter + works before migration 0013).
 */
export async function exploreActivePropertiesPage(
  params: ExplorePageParams = {},
): Promise<{ ok: true; data: ExplorePageResult } | { ok: false; message: string }> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  const offset = Math.max(0, params.offset ?? 0);
  const limit = Math.min(48, Math.max(1, params.limit ?? DEFAULT_EXPLORE_LIMIT));
  const futureOnly = Boolean(params.futureAvailability);

  try {
    const client = createBrowserClient();
    const runQuery = (select: string) => {
      let query = client.from('properties').select(select).is('deleted_at', null);

      if (futureOnly) {
        const today = new Date().toISOString().slice(0, 10);
        query = query
          .eq('is_demo', false)
          .not('expected_available_on', 'is', null)
          .gte('expected_available_on', today)
          .order('expected_available_on', { ascending: true });
      } else {
        query = query
          .eq('status', 'active')
          .eq('is_demo', false)
          .order('created_at', { ascending: false });
      }

      if (params.purpose && params.purpose !== 'both') {
        query = query.in('purpose', [params.purpose, 'both']);
      }
      if (params.province?.trim()) {
        query = query.ilike('province', `%${params.province.trim()}%`);
      }
      if (params.city?.trim()) {
        query = query.ilike('city', `%${params.city.trim()}%`);
      }
      if (params.propertyType?.trim()) {
        query = query.eq('property_type', params.propertyType.trim());
      }
      if (params.cursor?.at && params.cursor.id) {
        const at = `"${params.cursor.at}"`;
        const id = `"${params.cursor.id}"`;
        const column = futureOnly ? 'expected_available_on' : 'created_at';
        const older = futureOnly
          ? `${column}.gt.${at},and(${column}.eq.${at},id.gt.${id})`
          : `${column}.lt.${at},and(${column}.eq.${at},id.lt.${id})`;
        query = query.or(older);
      }

      // Fetch one extra row to detect hasMore without a separate count query.
      const from = params.cursor ? 0 : offset;
      const to = from + limit; // inclusive end → limit+1 rows when available
      return query.range(from, to);
    };

    const geoSelect = futureOnly ? PROPERTY_SELECT_FUTURE_GEO : PROPERTY_SELECT_CORE_GEO;
    const coreSelect = futureOnly ? PROPERTY_SELECT_FUTURE : PROPERTY_SELECT_CORE;
    let { data, error } = await runQuery(geoSelect);
    if (error) {
      ({ data, error } = await runQuery(coreSelect));
    }
    if (error) return { ok: false, message: copy.loadError };

    let rows = filterByQuery((data as unknown as HousingPropertyRow[]) ?? [], params.query).filter(
      (row) => {
        if (futureOnly) {
          return !row.is_demo && Boolean(row.expected_available_on);
        }
        return isHousingRowPubliclyVisible(row);
      },
    );
    const hasMore = rows.length > limit;
    if (hasMore) rows = rows.slice(0, limit);
    const last = rows[rows.length - 1];
    const cursorAt = futureOnly ? last?.expected_available_on : last?.created_at;
    const nextCursor = hasMore && last && cursorAt ? { at: cursorAt, id: last.id } : null;

    return {
      ok: true,
      data: {
        rows,
        offset,
        limit,
        hasMore,
        nextOffset: offset + rows.length,
        nextCursor,
      },
    };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

/** @deprecated Prefer exploreActivePropertiesPage for scalable UIs. */
export async function exploreActiveProperties(
  filters: ExploreFilters = {},
): Promise<{ ok: true; data: HousingPropertyRow[] } | { ok: false; message: string }> {
  const page = await exploreActivePropertiesPage({
    ...filters,
    offset: 0,
    limit: LEGACY_EXPLORE_CAP,
  });
  if (!page.ok) return page;
  return { ok: true, data: page.data.rows };
}

export async function listDemoPublications(): Promise<HousingPropertyRow[]> {
  try {
    const client = createBrowserClient();
    const { data, error } = await client
      .from('properties')
      .select(PROPERTY_SELECT_CORE)
      .eq('is_demo', true)
      .eq('status', 'active')
      .is('deleted_at', null)
      .order('code', { ascending: true })
      .limit(8);
    if (error || !data) return [];
    return data as unknown as HousingPropertyRow[];
  } catch {
    return [];
  }
}

export async function retireDemoPublication(id: string): Promise<{ ok: boolean }> {
  try {
    const client = createBrowserClient();
    const rpc = await client.rpc('retire_demo_publication', { p_id: id });
    if (!rpc.error) return { ok: true };
    const fallback = await client
      .from('properties')
      .update({ deleted_at: new Date().toISOString(), status: 'archived' })
      .eq('id', id)
      .eq('is_demo', true);
    return { ok: !fallback.error };
  } catch {
    return { ok: false };
  }
}

export async function getActiveProperty(
  id: string,
): Promise<{ ok: true; data: HousingPropertyRow } | { ok: false; message: string }> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const enriched = await client
      .from('properties')
      .select(PROPERTY_SELECT)
      .eq('id', id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .maybeSingle();

    if (!enriched.error && enriched.data) {
      const row = enriched.data as unknown as HousingPropertyRow;
      if (row.is_demo || isHousingRowPubliclyVisible(row)) return { ok: true, data: row };
      return { ok: false, message: copy.loadError };
    }

    const v13 = await client
      .from('properties')
      .select(HOUSING_ENRICHED_SELECT_V13)
      .eq('id', id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .maybeSingle();

    if (!v13.error && v13.data) {
      const row = v13.data as unknown as HousingPropertyRow;
      if (row.is_demo || isHousingRowPubliclyVisible(row)) return { ok: true, data: row };
      return { ok: false, message: copy.loadError };
    }

    const core = await client
      .from('properties')
      .select(PROPERTY_SELECT_CORE)
      .eq('id', id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .maybeSingle();

    if (core.error || !core.data) return { ok: false, message: copy.loadError };
    const row = core.data as unknown as HousingPropertyRow;
    if (row.is_demo || isHousingRowPubliclyVisible(row)) return { ok: true, data: row };
    return { ok: false, message: copy.loadError };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}

export async function expressInterest(
  input: ExpressInterestInput & { visitOn?: string | null; visitWindow?: string | null },
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  const parsed = expressInterestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? copy.interestError };
  }

  const visitOn = input.visitOn?.trim() || '';
  if (visitOn) {
    const gate = await openingAllows('visits_open');
    if (!gate.ok) return gate;
  }
  const visitWindow =
    input.visitWindow === 'manha' || input.visitWindow === 'tarde' ? input.visitWindow : 'qualquer';
  const windowLabel =
    visitWindow === 'manha' ? 'manhã' : visitWindow === 'tarde' ? 'tarde' : 'qualquer hora';
  const visitNote = visitOn ? `Pedido de visita: ${visitOn} · ${windowLabel}` : null;
  const notes = [visitNote, parsed.data.notes].filter(Boolean).join('\n') || null;

  try {
    const client = createBrowserClient();
    if (visitOn) {
      const visit = await client.rpc('request_property_visit', {
        p_property_id: parsed.data.propertyId,
        p_visit_on: visitOn,
        p_window: visitWindow,
      });
      if (!visit.error && visit.data) return { ok: true, id: visit.data as string };
      const visitMessage = visit.error?.message?.toLowerCase() ?? '';
      if (visitMessage.includes('property not available')) {
        return {
          ok: false,
          message:
            'Este imóvel ainda não está publicado para pedido. O interesse só entra quando a ficha estiver activa.',
        };
      }
    }
    const { data, error } = await client.rpc('express_property_interest', {
      p_property_id: parsed.data.propertyId,
      p_notes: notes,
    });
    if (error) {
      const message = error.message?.toLowerCase() ?? '';
      if (message.includes('housing.explore')) {
        return { ok: false, message: copy.forbidden };
      }
      if (message.includes('property not available')) {
        return {
          ok: false,
          message:
            'Este imóvel ainda não está publicado para pedido. O interesse só entra quando a ficha estiver activa.',
        };
      }
      return { ok: false, message: copy.interestError };
    }
    return { ok: true, id: data as string };
  } catch {
    return { ok: false, message: copy.interestError };
  }
}

export async function cancelMyVisitRequest(
  propertyId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const { error } = await client.rpc('express_property_interest', {
      p_property_id: propertyId,
      p_notes: 'Pedido de visita cancelado pelo cliente.',
    });
    if (error) return { ok: false, message: copy.interestError };
    return { ok: true };
  } catch {
    return { ok: false, message: copy.interestError };
  }
}

export async function listMyInterests(): Promise<
  | {
      ok: true;
      data: Array<{ id: string; property_id: string; status: string; created_at: string }>;
    }
  | { ok: false; message: string }
> {
  const copy = getHabitacaoCopy(resolveUiLocale());
  try {
    const client = createBrowserClient();
    const {
      data: { user },
      error: userError,
    } = await client.auth.getUser();
    if (userError || !user) return { ok: false, message: copy.forbidden };

    const { data, error } = await client
      .from('property_interests')
      .select('id, property_id, status, created_at')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false });
    if (error) return { ok: false, message: copy.loadError };
    return { ok: true, data: data ?? [] };
  } catch {
    return { ok: false, message: copy.loadError };
  }
}
