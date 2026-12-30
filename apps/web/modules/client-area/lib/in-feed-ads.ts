/**
 * UX placement of the existing Premium slot inside the Client feed.
 * This is not a commercial frequency, campaign duration, or impression billing.
 * Duration, charging, and the 90-second display rotation stay on the current
 * Premium rules; the Founder still owns any official commercial spacing.
 *
 * Mobile / below the desktop rail:
 * - first ad after 2 organic listings
 * - then an ad after every 4 further organic listings
 * - short inventories get one intermediate ad, never an extra card only at the end
 *
 * Desktop keeps the reserved right rail and does not repeat the ad in the inventory.
 */
export type InFeedAdPlacement = 'cadence';

export const IN_FEED_AD_FIRST_AFTER = 2;
export const IN_FEED_AD_THEN_EVERY = 4;

export function inFeedAdAfterOrganicCount(organicListingCount: number): boolean {
  if (!Number.isFinite(organicListingCount) || organicListingCount < IN_FEED_AD_FIRST_AFTER) {
    return false;
  }
  return (organicListingCount - IN_FEED_AD_FIRST_AFTER) % IN_FEED_AD_THEN_EVERY === 0;
}

export function inFeedAdPlacement(args: {
  organicListingCount: number;
}): InFeedAdPlacement | null {
  return inFeedAdAfterOrganicCount(args.organicListingCount) ? 'cadence' : null;
}

export function inFeedAdOrganicPositions(listingCount: number): number[] {
  const positions: number[] = [];
  for (let count = 1; count <= listingCount; count += 1) {
    if (inFeedAdAfterOrganicCount(count)) positions.push(count);
  }
  return positions;
}

/** Round-robin across active campaigns. A single campaign may repeat. */
export function adIndexForFeedSlot(
  slotIndex: number,
  adCount: number,
  rotationSlot = 0,
): number {
  if (adCount <= 0) return 0;
  if (adCount === 1) return 0;
  const safeSlot = Number.isFinite(slotIndex) ? Math.max(0, Math.floor(slotIndex)) : 0;
  const safeRotation = Number.isFinite(rotationSlot) ? Math.max(0, Math.floor(rotationSlot)) : 0;
  return (safeRotation + safeSlot) % adCount;
}
