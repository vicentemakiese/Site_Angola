'use client';

import { ClientAdCard } from './ClientAdCard';
import { useClientPremiumAd } from './ClientPremiumAdsProvider';

export function ClientPremiumAds({ compact = false }: { compact?: boolean }) {
  const { ready, current } = useClientPremiumAd();

  return (
    <aside
      className={
        compact
          ? 'flex w-full flex-col gap-2'
          : 'sticky top-2 z-10 flex w-full flex-col gap-3 self-start xl:w-72 xl:shrink-0'
      }
      aria-label="Publicidade"
      data-client-premium-ads="true"
      data-client-kai-safe="true"
      data-client-premium-compact={compact ? 'true' : 'false'}
    >
      <div className={compact ? 'px-1' : 'kuteka-detail-panel px-4 py-3'}>
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Patrocinada</p>
        {compact ? null : (
          <p className="mt-1 text-xs text-slate-600">
            Um cartão de cada vez. A rotação mantém o painel visível. Sem empresa real, a Kuteka
            mostra publicidade institucional.
          </p>
        )}
      </div>
      <div data-client-ad-slots="true">
        {ready && current ? (
          <div data-client-ad-slot="1">
            <ClientAdCard ad={current} compact />
          </div>
        ) : (
          <div className="kuteka-detail-panel px-4 py-3">
            <p className="text-xs text-slate-600">A preparar o espaço patrocinado…</p>
          </div>
        )}
      </div>
    </aside>
  );
}
