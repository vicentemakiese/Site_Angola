'use client';

import { useEffect, useState } from 'react';
import {
  PREMIUM_AD_ROTATION_MS_DEFAULT,
  fillAdSlots,
  nextSlotIndex,
  readPremiumRotationMs,
  type ClientAd,
} from '../lib/ads';
import { loadClientAds } from '../lib/ads-client';
import { ClientAdCard } from './ClientAdCard';

export function ClientPremiumAds({ compact = false }: { compact?: boolean }) {
  const [ads, setAds] = useState<ClientAd[]>([]);
  const [ready, setReady] = useState(false);
  const [rotationMs, setRotationMs] = useState(PREMIUM_AD_ROTATION_MS_DEFAULT);
  const [slot, setSlot] = useState(0);

  useEffect(() => {
    setRotationMs(readPremiumRotationMs());
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadClientAds('premium').then((result) => {
      if (cancelled) return;
      setAds(fillAdSlots(result.ok ? result.data : [], 1));
      setSlot(0);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ads.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlot((current) => nextSlotIndex(current, ads.length, null));
    }, rotationMs);
    return () => window.clearInterval(timer);
  }, [ads.length, rotationMs]);

  const visibleAds = fillAdSlots(ads, 1);
  const current = visibleAds[slot % Math.max(visibleAds.length, 1)] ?? visibleAds[0] ?? null;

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
