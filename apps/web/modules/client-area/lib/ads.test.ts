import { describe, expect, it } from 'vitest';
import {
  DEMO_NORMAL_ADS,
  DEMO_PREMIUM_ADS,
  KUTEKA_INSTITUTIONAL_AD,
  clampPremiumRotationMs,
  premiumAdsFromStart,
} from './ads';

describe('client ads', () => {
  it('starts premium rotation with the Kuteka institutional ad', () => {
    const ads = premiumAdsFromStart();
    expect(ads[0]?.id).toBe(KUTEKA_INSTITUTIONAL_AD.id);
    expect(ads[0]?.company).toBe('Kuteka');
    expect(DEMO_PREMIUM_ADS.every((ad) => ad.kind === 'institutional' || ad.demo)).toBe(true);
  });

  it('marks normal company ads as demonstration advertising', () => {
    expect(DEMO_NORMAL_ADS.length).toBeGreaterThan(0);
    expect(DEMO_NORMAL_ADS.every((ad) => ad.kind === 'normal' && ad.demo)).toBe(true);
  });

  it('keeps premium rotation between one and two minutes', () => {
    expect(clampPremiumRotationMs(90_000)).toBe(90_000);
    expect(clampPremiumRotationMs(10_000)).toBe(60_000);
    expect(clampPremiumRotationMs(180_000)).toBe(120_000);
  });
});
