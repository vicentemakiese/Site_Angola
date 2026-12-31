import { describe, expect, it } from 'vitest';
import {
  adsFromCampaigns,
  adsFromProviders,
  campaignCompanyId,
  clampPremiumRotationMs,
  companyPublicHref,
  fillAdSlots,
  mergeCampaignAndProviderAds,
  isCampaignCurrentlyValid,
  KUTEKA_INSTITUTIONAL_ADS,
  nextSlotIndex,
  visiblePremiumSlots,
  type ClientAdCampaignSource,
  type ClientAdCompanySource,
} from './ads';

const COMPANY_A = '11111111-1111-4111-8111-111111111111';
const COMPANY_B = '22222222-2222-4222-8222-222222222222';
const COMPANY_C = '33333333-3333-4333-8333-333333333333';

const companies: ClientAdCompanySource[] = [
  {
    id: COMPANY_A,
    business_name: 'Seguros Atlântico',
    description: 'Seguros de habitação em Luanda.',
    active: true,
    is_demo: false,
  },
  {
    id: COMPANY_B,
    business_name: 'Mudanças Kilamba',
    description: 'Mudanças residenciais.',
    active: true,
    is_demo: false,
  },
  {
    id: COMPANY_C,
    business_name: 'Obras Demo',
    description: 'Conta de demonstração.',
    active: true,
    is_demo: true,
  },
];

function campaign(
  partial: Partial<ClientAdCampaignSource> & Pick<ClientAdCampaignSource, 'id' | 'name'>,
): ClientAdCampaignSource {
  return {
    description: 'Campanha activa.',
    active: true,
    starts_at: null,
    ends_at: null,
    metadata: { provider_id: COMPANY_A, placement: 'premium', priority: 10 },
    ...partial,
  };
}

describe('client ads', () => {
  it('builds the public company route from the real identifier', () => {
    expect(companyPublicHref(COMPANY_A)).toBe(`/app/servicos/ficha?id=${COMPANY_A}`);
    expect(campaignCompanyId({ provider_id: COMPANY_A })).toBe(COMPANY_A);
    expect(campaignCompanyId({ provider_id: 'demo-seguros' })).toBeNull();
  });

  it('keeps only active campaigns inside their dates and linked to a real company', () => {
    const now = Date.parse('2026-12-26T12:00:00.000Z');
    const ads = adsFromCampaigns(
      [
        campaign({ id: 'live', name: 'Live' }),
        campaign({
          id: 'inactive',
          name: 'Inactive',
          active: false,
        }),
        campaign({
          id: 'future',
          name: 'Future',
          starts_at: '2026-12-27T00:00:00.000Z',
        }),
        campaign({
          id: 'ended',
          name: 'Ended',
          ends_at: '2026-12-25T00:00:00.000Z',
        }),
        campaign({
          id: 'no-company',
          name: 'Boas-vindas',
          code: 'welcome_credits',
          metadata: { kind: 'credits' },
        }),
        campaign({
          id: 'demo-company',
          name: 'Demo',
          metadata: { provider_id: COMPANY_C, placement: 'premium' },
        }),
      ],
      companies,
      { now, placement: 'premium' },
    );

    expect(ads.map((ad) => ad.id)).toEqual(['live']);
    expect(ads[0]?.href).toBe(companyPublicHref(COMPANY_A));
    expect(ads[0]?.company).toBe('Seguros Atlântico');
    expect(isCampaignCurrentlyValid({ active: true, starts_at: null, ends_at: null }, now)).toBe(
      true,
    );
  });

  it('resolves the advertiser from the campaign creator when metadata has no company id', () => {
    const ads = adsFromCampaigns(
      [
        campaign({
          id: 'owned',
          name: 'Owned',
          created_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          metadata: { placement: 'premium' },
        }),
      ],
      [
        {
          ...companies[0]!,
          user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        },
      ],
      { placement: 'premium' },
    );
    expect(ads).toHaveLength(1);
    expect(ads[0]?.companyId).toBe(COMPANY_A);
    expect(ads[0]?.href).toBe(companyPublicHref(COMPANY_A));
  });

  it('orders by priority and fills one premium slot for the client home', () => {
    const ads = adsFromCampaigns(
      [
        campaign({
          id: 'low',
          name: 'Low',
          metadata: { provider_id: COMPANY_B, placement: 'premium', priority: 40 },
        }),
        campaign({
          id: 'high',
          name: 'High',
          metadata: { provider_id: COMPANY_A, placement: 'premium', priority: 5 },
        }),
      ],
      companies,
      { placement: 'premium' },
    );

    expect(ads.map((ad) => ad.id)).toEqual(['high', 'low']);
    expect(fillAdSlots(ads, 1)).toEqual(ads);
    expect(fillAdSlots(ads.slice(0, 1), 1)).toEqual([ads[0]]);
    expect(fillAdSlots([], 1)).toEqual([KUTEKA_INSTITUTIONAL_ADS[0]]);
    expect(visiblePremiumSlots(ads)).toEqual([ads[0], ads[1]]);
  });

  it('rotates a slot without inventing a second campaign', () => {
    expect(nextSlotIndex(0, 0, null)).toBe(0);
    expect(nextSlotIndex(0, 1, null)).toBe(0);
    expect(nextSlotIndex(0, 2, 1)).toBe(1);
    expect(nextSlotIndex(0, 3, 1)).toBe(2);
  });

  it('keeps premium rotation between one and two minutes', () => {
    expect(clampPremiumRotationMs(90_000)).toBe(90_000);
    expect(clampPremiumRotationMs(10_000)).toBe(60_000);
    expect(clampPremiumRotationMs(180_000)).toBe(120_000);
  });

  it('fills empty premium slots from real company profiles before institutional ads', () => {
    const providers = adsFromProviders(companies);
    expect(providers.map((ad) => ad.companyId)).toEqual([COMPANY_B, COMPANY_A]);
    expect(providers.every((ad) => ad.href === companyPublicHref(ad.companyId))).toBe(true);
    expect(providers.some((ad) => ad.companyId === COMPANY_C)).toBe(false);

    const oneCampaign = adsFromCampaigns([campaign({ id: 'live', name: 'Live' })], companies, {
      placement: 'premium',
    });
    const filledOne = fillAdSlots(mergeCampaignAndProviderAds(oneCampaign, providers), 1);
    expect(filledOne[0]?.companyId).toBe(COMPANY_A);
    expect(filledOne.length).toBeGreaterThanOrEqual(1);

    const filledNone = fillAdSlots(mergeCampaignAndProviderAds([], providers), 1);
    expect(filledNone[0]?.companyId).toBe(COMPANY_B);
    expect(fillAdSlots([], 1)).toEqual([KUTEKA_INSTITUTIONAL_ADS[0]]);
  });
});
