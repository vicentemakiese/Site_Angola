'use client';

import { useEffect, useRef, useState } from 'react';
import {
  PREMIUM_AD_ROTATION_MS_DEFAULT,
  fillAdSlots,
  nextSlotIndex,
  readPremiumRotationMs,
  type ClientAd,
} from '../lib/ads';
import { loadClientAds } from '../lib/ads-client';
import { ClientAdCard } from './ClientAdCard';

export function ClientPremiumAds() {
  const [ads, setAds] = useState<ClientAd[]>([]);
  const [ready, setReady] = useState(false);
  const [rotationMs, setRotationMs] = useState(PREMIUM_AD_ROTATION_MS_DEFAULT);
  const [slotA, setSlotA] = useState(0);
  const [slotB, setSlotB] = useState(1);
  const slotARef = useRef(0);
  const slotBRef = useRef(1);

  slotARef.current = slotA;
  slotBRef.current = slotB;

  useEffect(() => {
    setRotationMs(readPremiumRotationMs());
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadClientAds('premium').then((result) => {
      if (cancelled) return;
      setAds(fillAdSlots(result.ok ? result.data : [], 2));
      setSlotA(0);
      setSlotB(1);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ads.length <= 2) return;
    const timer = window.setInterval(() => {
      setSlotA((current) => nextSlotIndex(current, ads.length, slotBRef.current % ads.length));
    }, rotationMs);
    return () => window.clearInterval(timer);
  }, [ads.length, rotationMs]);

  useEffect(() => {
    if (ads.length <= 2) return;
    const timer = window.setInterval(() => {
      setSlotB((current) => nextSlotIndex(current, ads.length, slotARef.current % ads.length));
    }, rotationMs + 1_000);
    return () => window.clearInterval(timer);
  }, [ads.length, rotationMs]);

  const visibleAds = fillAdSlots(ads, 2);
  if (!ready) {
    return (
      <aside
        className="flex w-full flex-col gap-3 xl:sticky xl:top-4 xl:z-10 xl:w-72 xl:shrink-0 xl:self-start"
        aria-label="Publicidade"
        data-client-premium-ads="true"
        data-client-kai-safe="true"
      >
        <div className="kuteka-detail-panel px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Publicidade</p>
        </div>
      </aside>
    );
  }

  const first = visibleAds[slotA % visibleAds.length] ?? visibleAds[0];
  let second = visibleAds.length > 1 ? (visibleAds[slotB % visibleAds.length] ?? visibleAds[1] ?? null) : null;
  if (first && second && first.id === second.id && visibleAds.length > 1) {
    second = visibleAds[(slotA + 1) % visibleAds.length] ?? null;
  }

  return (
    <aside
      className="flex w-full flex-col gap-3 xl:sticky xl:top-4 xl:z-10 xl:max-h-[calc(100dvh-6.5rem)] xl:w-72 xl:shrink-0 xl:self-start xl:overflow-y-auto"
      aria-label="Publicidade"
      data-client-premium-ads="true"
      data-client-kai-safe="true"
    >
      <div className="kuteka-detail-panel px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Publicidade</p>
        <p className="mt-1 text-xs text-slate-600">
          Dois espaços visíveis. Campanhas reais abrem a página da empresa. Sem campanhas
          suficientes, a Kuteka mostra publicidade institucional.
        </p>
      </div>
      <div className="flex flex-col gap-3" data-client-ad-slots="true">
        {first ? (
          <div data-client-ad-slot="1">
            <ClientAdCard ad={first} compact />
          </div>
        ) : null}
        {second ? (
          <div data-client-ad-slot="2">
            <ClientAdCard ad={second} compact />
          </div>
        ) : null}
      </div>
    </aside>
  );
}
