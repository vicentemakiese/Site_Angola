/**
 * Account-scoped listing view history for the VISTO mark.
 * No existing view-history table is reused: this stays on the signed-in
 * account in the browser, without a new migration or permission change.
 * The Founder account is never written.
 */

export const LISTING_VIEW_HISTORY_PREFIX = 'kuteka.listingViews.v1.';
export const LISTING_VIEW_HISTORY_EVENT = 'kuteka-listing-viewed';
export const FOUNDER_TESTING_BLOCKED_EMAIL = 'vicentemakiesejb81@gmail.com';
const MAX_VIEWED_IDS = 200;

export function listingViewHistoryKey(userId: string): string {
  return `${LISTING_VIEW_HISTORY_PREFIX}${userId}`;
}

export function isFounderAccountEmail(email: string | null | undefined): boolean {
  return (email ?? '').trim().toLowerCase() === FOUNDER_TESTING_BLOCKED_EMAIL;
}

export function parseListingViewHistory(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function readListingViewHistory(
  userId: string,
  storage?: Pick<Storage, 'getItem'>,
): string[] {
  if (!userId) return [];
  const store = storage ?? (typeof window === 'undefined' ? null : window.localStorage);
  if (!store) return [];
  return parseListingViewHistory(store.getItem(listingViewHistoryKey(userId)));
}

export function hasListingBeenViewed(
  userId: string,
  listingId: string,
  storage?: Pick<Storage, 'getItem'>,
): boolean {
  if (!listingId) return false;
  return readListingViewHistory(userId, storage).includes(listingId);
}

export function rememberListingViewed(args: {
  userId: string;
  email?: string | null;
  listingId: string;
  storage?: Pick<Storage, 'getItem' | 'setItem'>;
}): string[] {
  const { userId, email, listingId } = args;
  if (!userId || !listingId) return [];
  if (isFounderAccountEmail(email)) return readListingViewHistory(userId, args.storage);
  const store = args.storage ?? (typeof window === 'undefined' ? null : window.localStorage);
  if (!store) return [];
  const current = readListingViewHistory(userId, store);
  if (current.includes(listingId)) return current;
  const next = [listingId, ...current].slice(0, MAX_VIEWED_IDS);
  store.setItem(listingViewHistoryKey(userId), JSON.stringify(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LISTING_VIEW_HISTORY_EVENT, { detail: { listingId } }));
  }
  return next;
}
