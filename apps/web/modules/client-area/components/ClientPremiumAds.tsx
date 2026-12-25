'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  PREMIUM_AD_ROTATION_MS_DEFAULT,
  premiumAdsFromStart,
  readPremiumRotationMs,
} from '../lib/ads';
import { ClientAdCard } from './ClientAdCard';

export function ClientPremiumAds() {
  const ads = useMemo(() => premiumAdsFromStart(), []);
  const [index, setIndex] = useState(0);
  const [rotationMs, setRotationMs] = useState(PREMIUM_AD_ROTATION_MS_DEFAULT);

  useEffect(() => {
    setRotationMs(readPremiumRotationMs());
  }, []);

  useEffect(() => {
    if (ads.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % ads.length);
    }, rotationMs);
    return () => window.clearInterval(timer);
  }, [ads.length, rotationMs]);

  const ad = ads[index] ?? ads[0];
  if (!ad) return null;

  return (
    <aside
      className="flex flex-col gap-3"
      aria-label="Publicidade premium"
      data-client-premium-ads="true"
    >
      <div className="kuteka-detail-panel px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Publicidade premium</p>
        <p className="mt-1 text-xs text-slate-600">
          Rotação a cada {Math.round(rotationMs / 1000)} segundos. O primeiro anúncio é o da Kuteka.
        </p>
      </div>
      <ClientAdCard ad={ad} />
    </aside>
  );
}
