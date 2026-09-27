import { createBrowserClient } from '@/lib/supabase/client';

/** Quem já publicou uma casa em seu nome. O papel sozinho não conta. */
export async function listPublishedPartnerIds(): Promise<string[]> {
  const client = createBrowserClient();
  const { data, error } = await client
    .from('properties')
    .select('owner_id, is_demo')
    .is('deleted_at', null)
    .eq('status', 'active')
    .limit(1000);
  if (error || !data) return [];
  const ids = new Set<string>();
  for (const row of data) {
    if (row.is_demo === true) continue;
    if (typeof row.owner_id === 'string' && row.owner_id) ids.add(row.owner_id);
  }
  return [...ids];
}
