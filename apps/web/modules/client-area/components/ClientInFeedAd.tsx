'use client';

import { ClientAdCard } from './ClientAdCard';
import { useClientPremiumAd } from './ClientPremiumAdsProvider';
import { adIndexForFeedSlot, type InFeedAdPlacement } from '../lib/in-feed-ads';

export function ClientInFeedAd({
  placement,
  slotIndex,
}: {
  placement: InFeedAdPlacement;
  slotIndex: number;
}) {
  const { ready, ads, slot } = useClientPremiumAd();
  const current = ads[adIndexForFeedSlot(slotIndex, ads.length, slot)] ?? null;
  if (!ready || !current) return null;

  const label = current.kind === 'premium' ? 'Premium' : 'Patrocinada';

  return (
    <aside
      className="kuteka-feed-item xl:hidden"
      aria-label="Publicidade"
      data-client-in-feed-ad={placement}
      data-client-in-feed-slot={String(slotIndex)}
      data-client-premium-ads="true"
      data-client-kai-safe="true"
    >
      <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-600">{label}</p>
      <ClientAdCard ad={current} />
    </aside>
  );
}
