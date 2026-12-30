'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  PREMIUM_AD_ROTATION_MS_DEFAULT,
  fillAdSlots,
  nextSlotIndex,
  readPremiumRotationMs,
  type ClientAd,
} from '../lib/ads';
import { loadClientAds } from '../lib/ads-client';

type ClientPremiumAdsValue = {
  ready: boolean;
  current: ClientAd | null;
  ads: ClientAd[];
  slot: number;
};

const ClientPremiumAdsContext = createContext<ClientPremiumAdsValue | null>(null);

export function ClientPremiumAdsProvider({ children }: { children: ReactNode }) {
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

  const value = useMemo(() => {
    const visibleAds = fillAdSlots(ads, 1);
    const current = visibleAds[slot % Math.max(visibleAds.length, 1)] ?? visibleAds[0] ?? null;
    return {
      ready,
      current,
      ads: visibleAds,
      slot,
    };
  }, [ads, ready, slot]);

  return (
    <ClientPremiumAdsContext.Provider value={value}>{children}</ClientPremiumAdsContext.Provider>
  );
}

export function useClientPremiumAd(): ClientPremiumAdsValue {
  return (
    useContext(ClientPremiumAdsContext) ?? {
      ready: false,
      current: null,
      ads: [],
      slot: 0,
    }
  );
}
