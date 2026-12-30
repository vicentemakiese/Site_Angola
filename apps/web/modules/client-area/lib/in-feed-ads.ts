/**
 * UX placement of the existing rotating Premium slot inside the Client feed.
 * This is not a commercial frequency. Duration, charging, and rotation stay
 * on the current Premium rules; the Founder still owns any official spacing.
 *
 * Landmarks already used by the feed:
 * - after the existing mid-page marker (listing index 5 when a page has more than 7)
 * - last listing of a short first page, so a short inventory still shows the slot
 * - first listing of later pages
 *
 * The first sponsored card on phones sits above the feed; desktop keeps the
 * existing right-rail card. Both reuse the same rotation.
 */
export type InFeedAdPlacement = 'mid' | 'page';

export function inFeedAdPlacement(args: {
  pageIndex: number;
  listingIndex: number;
  listingsInPage: number;
}): InFeedAdPlacement | null {
  if (args.listingIndex === 5 && args.listingsInPage > 7) return 'mid';
  if (
    args.pageIndex === 0 &&
    args.listingsInPage > 0 &&
    args.listingsInPage <= 7 &&
    args.listingIndex === args.listingsInPage - 1
  ) {
    return 'page';
  }
  if (args.pageIndex > 0 && args.listingIndex === 0) return 'page';
  return null;
}
