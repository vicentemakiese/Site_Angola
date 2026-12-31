'use client';

import { useEffect, useState } from 'react';
import { fillAdSlots, type ClientAd } from '../lib/ads';
import { loadClientAds } from '../lib/ads-client';
import { ClientAdCard } from './ClientAdCard';

export function ClientNormalAds() {
  const [ads, setAds] = useState<ClientAd[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadClientAds('normal').then((result) => {
      if (cancelled) return;
      setAds(fillAdSlots(result.ok ? result.data : [], 1));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (ads.length === 0) return null;

  return (
    <section
      className="flex flex-col gap-3"
      aria-label="Publicidade"
      data-client-normal-ads="true"
      data-client-kai-safe="true"
    >
      <div className="kuteka-detail-panel px-4 py-3">
        <p className="text-sm font-semibold text-slate-900">Publicidade</p>
        <p className="mt-1 text-sm text-slate-600">
          Anúncios de empresas com página pública. Sem campanha válida, a Kuteka mostra publicidade
          institucional.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {ads.map((ad) => (
          <ClientAdCard key={ad.id} ad={ad} compact />
        ))}
      </div>
    </section>
  );
}
