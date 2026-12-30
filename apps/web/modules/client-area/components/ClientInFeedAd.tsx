'use client';

import { ClientAdCard } from './ClientAdCard';
import { useClientPremiumAd } from './ClientPremiumAdsProvider';
import type { InFeedAdPlacement } from '../lib/in-feed-ads';

export function ClientInFeedAd({ placement }: { placement: InFeedAdPlacement }) {
  const { ready, current } = useClientPremiumAd();
  if (!ready || !current) return null;

  const label = current.kind === 'premium' ? 'Premium' : 'Patrocinada';

  return (
    <aside
      className="kuteka-feed-item"
      aria-label="Publicidade"
      data-client-in-feed-ad={placement}
      data-client-premium-ads="true"
      data-client-kai-safe="true"
    >
      <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-600">{label}</p>
      <ClientAdCard ad={current} compact />
    </aside>
  );
}
