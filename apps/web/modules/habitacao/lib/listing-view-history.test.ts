import { describe, expect, it } from 'vitest';
import {
  hasListingBeenViewed,
  isFounderAccountEmail,
  listingViewHistoryKey,
  rememberListingViewed,
} from './listing-view-history';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem(key: string) {
      return data[key] ?? null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
    data,
  };
}

describe('listing view history', () => {
  it('marks a listing only after it is recorded as opened', () => {
    const storage = memoryStorage();
    expect(hasListingBeenViewed('user-1', 'home-a', storage)).toBe(false);
    rememberListingViewed({
      userId: 'user-1',
      email: 'vicentemakiesejb@yahoo.fr',
      listingId: 'home-a',
      storage,
    });
    expect(hasListingBeenViewed('user-1', 'home-a', storage)).toBe(true);
    expect(hasListingBeenViewed('user-1', 'home-b', storage)).toBe(false);
  });

  it('keeps history on the signed-in account and does not write the Founder account', () => {
    const storage = memoryStorage();
    rememberListingViewed({
      userId: 'founder-1',
      email: 'vicentemakiesejb81@gmail.com',
      listingId: 'home-a',
      storage,
    });
    expect(storage.data[listingViewHistoryKey('founder-1')]).toBeUndefined();
    expect(isFounderAccountEmail('vicentemakiesejb81@gmail.com')).toBe(true);
    rememberListingViewed({
      userId: 'client-1',
      email: 'vicentemakiesejb@yahoo.fr',
      listingId: 'home-a',
      storage,
    });
    expect(hasListingBeenViewed('client-1', 'home-a', storage)).toBe(true);
    expect(hasListingBeenViewed('founder-1', 'home-a', storage)).toBe(false);
  });
});
