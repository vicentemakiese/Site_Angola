'use client';

import { DEMO_NORMAL_ADS } from '../lib/ads';
import { ClientAdCard } from './ClientAdCard';

export function ClientNormalAds() {
  return (
    <section className="flex flex-col gap-3" aria-label="Publicidade" data-client-normal-ads="true">
      <div className="kuteka-detail-panel px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Publicidade</p>
        <p className="mt-1 text-sm text-slate-600">
          Anúncios normais de empresas. Nesta Beta são demonstrações marcadas e não geram pagamento.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {DEMO_NORMAL_ADS.map((ad) => (
          <ClientAdCard key={ad.id} ad={ad} compact />
        ))}
      </div>
    </section>
  );
}
