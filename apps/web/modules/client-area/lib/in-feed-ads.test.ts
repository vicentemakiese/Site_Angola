import { describe, expect, it } from 'vitest';
import {
  adIndexForFeedSlot,
  inFeedAdAfterOrganicCount,
  inFeedAdOrganicPositions,
  inFeedAdPlacement,
} from './in-feed-ads';

describe('in-feed ad placement', () => {
  it('places the first ad after two organic listings, then every four further listings', () => {
    expect(inFeedAdOrganicPositions(10)).toEqual([2, 6, 10]);
    expect(inFeedAdPlacement({ organicListingCount: 2 })).toBe('cadence');
    expect(inFeedAdPlacement({ organicListingCount: 6 })).toBe('cadence');
    expect(inFeedAdPlacement({ organicListingCount: 10 })).toBe('cadence');
  });

  it('uses one intermediate slot for five listings and does not add an end-only ad', () => {
    expect(inFeedAdOrganicPositions(5)).toEqual([2]);
    expect(inFeedAdAfterOrganicCount(1)).toBe(false);
    expect(inFeedAdAfterOrganicCount(5)).toBe(false);
    expect(inFeedAdPlacement({ organicListingCount: 5 })).toBeNull();
  });

  it('keeps the cadence through larger inventories without inventing extra slots', () => {
    expect(inFeedAdOrganicPositions(20)).toEqual([2, 6, 10, 14, 18]);
    expect(inFeedAdOrganicPositions(50)).toEqual([
      2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50,
    ]);
    expect(inFeedAdPlacement({ organicListingCount: 4 })).toBeNull();
    expect(inFeedAdPlacement({ organicListingCount: 7 })).toBeNull();
  });

  it('balances several campaigns and allows repetition when only one is active', () => {
    expect(adIndexForFeedSlot(0, 1)).toBe(0);
    expect(adIndexForFeedSlot(1, 1)).toBe(0);
    expect(adIndexForFeedSlot(2, 1)).toBe(0);
    expect([0, 1, 2, 3].map((slot) => adIndexForFeedSlot(slot, 3))).toEqual([0, 1, 2, 0]);
    expect(adIndexForFeedSlot(0, 3, 1)).toBe(1);
    expect(adIndexForFeedSlot(1, 3, 1)).toBe(2);
  });
});
