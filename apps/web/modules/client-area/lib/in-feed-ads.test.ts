import { describe, expect, it } from 'vitest';
import { inFeedAdPlacement } from './in-feed-ads';

describe('in-feed ad placement', () => {
  it('places the existing Premium slot at feed landmarks after the opening card', () => {
    expect(inFeedAdPlacement({ pageIndex: 0, listingIndex: 5, listingsInPage: 12 })).toBe('mid');
    expect(inFeedAdPlacement({ pageIndex: 1, listingIndex: 0, listingsInPage: 12 })).toBe('page');
  });

  it('does not invent extra slots on short pages or between landmarks', () => {
    expect(inFeedAdPlacement({ pageIndex: 0, listingIndex: 0, listingsInPage: 12 })).toBeNull();
    expect(inFeedAdPlacement({ pageIndex: 0, listingIndex: 4, listingsInPage: 6 })).toBeNull();
    expect(inFeedAdPlacement({ pageIndex: 0, listingIndex: 5, listingsInPage: 6 })).toBe('page');
    expect(inFeedAdPlacement({ pageIndex: 0, listingIndex: 2, listingsInPage: 12 })).toBeNull();
    expect(inFeedAdPlacement({ pageIndex: 1, listingIndex: 3, listingsInPage: 12 })).toBeNull();
  });
});
