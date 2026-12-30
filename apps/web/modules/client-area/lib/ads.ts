export type ClientAdKind = 'institutional' | 'premium' | 'normal';

export type ClientAd = {
  id: string;
  kind: ClientAdKind;
  company: string;
  companyId: string;
  message: string;
  href: string;
  image: string;
  demo: boolean;
  priority: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

export type ClientAdCampaignSource = {
  id: string;
  code?: string | null;
  name: string;
  description: string | null;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_by?: string | null;
  metadata: Record<string, unknown> | null;
};

export type ClientAdCompanySource = {
  id: string;
  user_id?: string | null;
  business_name: string;
  description: string | null;
  active: boolean;
  is_demo: boolean;
};

export const PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000;
export const PREMIUM_AD_ROTATION_MS_MIN = 60_000;
export const PREMIUM_AD_ROTATION_MS_MAX = 120_000;
export const PREMIUM_AD_ROTATION_KEY = 'kuteka.client.premiumAdMs';
export const COMPANY_PUBLIC_PATH = '/app/servicos/ficha';
export const DEFAULT_AD_IMAGE = '/images/hero.jpg';
export const DEFAULT_CAMPAIGN_PRIORITY = 100;

/** Institutional Kuteka ads used only to fill empty slots. No invented companies. */
export const KUTEKA_INSTITUTIONAL_ADS: ClientAd[] = [
  {
    id: 'kuteka-institutional-ajuda',
    kind: 'institutional',
    company: 'Kuteka',
    companyId: '',
    message:
      'Património, confiança e habitação. A Kuteka acompanha o processo, sem cobrança real nesta Beta.',
    href: '/app/ajuda',
    image: DEFAULT_AD_IMAGE,
    demo: false,
    priority: 900,
    active: true,
    startsAt: null,
    endsAt: null,
  },
  {
    id: 'kuteka-institutional-servicos',
    kind: 'institutional',
    company: 'Kuteka',
    companyId: '',
    message: 'O centro mostra anúncios, património e serviços da Kuteka.',
    href: '/app/servicos',
    image: DEFAULT_AD_IMAGE,
    demo: false,
    priority: 910,
    active: true,
    startsAt: null,
    endsAt: null,
  },
];

const COMPANY_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const COMPANY_ID_KEYS = [
  'provider_id',
  'company_id',
  'service_provider_id',
  'providerId',
  'companyId',
] as const;

export function clampPremiumRotationMs(value: number): number {
  if (!Number.isFinite(value)) return PREMIUM_AD_ROTATION_MS_DEFAULT;
  return Math.min(
    PREMIUM_AD_ROTATION_MS_MAX,
    Math.max(PREMIUM_AD_ROTATION_MS_MIN, Math.round(value)),
  );
}

export function readPremiumRotationMs(): number {
  if (typeof window === 'undefined') return PREMIUM_AD_ROTATION_MS_DEFAULT;
  const raw = window.localStorage.getItem(PREMIUM_AD_ROTATION_KEY);
  if (!raw) return PREMIUM_AD_ROTATION_MS_DEFAULT;
  return clampPremiumRotationMs(Number(raw));
}

export function isCompanyId(value: string | null | undefined): value is string {
  return Boolean(value && COMPANY_ID_RE.test(value));
}

export function companyPublicHref(companyId: string): string {
  return `${COMPANY_PUBLIC_PATH}?id=${encodeURIComponent(companyId)}`;
}

export function campaignCompanyId(
  metadata: Record<string, unknown> | null | undefined,
): string | null {
  if (!metadata) return null;
  for (const key of COMPANY_ID_KEYS) {
    const value = metadata[key];
    if (typeof value === 'string' && isCompanyId(value)) return value;
  }
  return null;
}

export function campaignPriority(metadata: Record<string, unknown> | null | undefined): number {
  const raw = metadata?.priority;
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() && Number.isFinite(Number(raw))) return Number(raw);
  return DEFAULT_CAMPAIGN_PRIORITY;
}

export function campaignImage(metadata: Record<string, unknown> | null | undefined): string {
  const raw = metadata?.image ?? metadata?.image_url ?? metadata?.imageUrl;
  if (typeof raw !== 'string') return DEFAULT_AD_IMAGE;
  const image = raw.trim();
  if (image.startsWith('/') || image.startsWith('https://')) return image;
  return DEFAULT_AD_IMAGE;
}

export function campaignPlacement(
  metadata: Record<string, unknown> | null | undefined,
): 'premium' | 'normal' {
  const raw = metadata?.placement ?? metadata?.slot ?? metadata?.kind;
  if (raw === 'normal' || raw === 'client_normal') return 'normal';
  return 'premium';
}

export function isCampaignCurrentlyValid(
  campaign: Pick<ClientAdCampaignSource, 'active' | 'starts_at' | 'ends_at'>,
  now = Date.now(),
): boolean {
  if (!campaign.active) return false;
  if (campaign.starts_at) {
    const start = Date.parse(campaign.starts_at);
    if (Number.isFinite(start) && start > now) return false;
  }
  if (campaign.ends_at) {
    const end = Date.parse(campaign.ends_at);
    if (Number.isFinite(end) && end < now) return false;
  }
  return true;
}

function shortDescription(
  campaign: ClientAdCampaignSource,
  company: ClientAdCompanySource,
): string {
  const fromCampaign = campaign.description?.trim();
  if (fromCampaign) return fromCampaign;
  const fromCompany = company.description?.trim();
  if (fromCompany) return fromCompany;
  return campaign.name.trim();
}

export function adsFromCampaigns(
  campaigns: ClientAdCampaignSource[],
  companies: ClientAdCompanySource[],
  options?: { now?: number; placement?: 'premium' | 'normal' },
): ClientAd[] {
  const now = options?.now ?? Date.now();
  const placement = options?.placement ?? 'premium';
  const eligibleCompanies = companies.filter(
    (company) => company.active && !company.is_demo && isCompanyId(company.id),
  );
  const companiesById = new Map(eligibleCompanies.map((company) => [company.id, company]));
  const companiesByUserId = new Map(
    eligibleCompanies
      .filter((company) => company.user_id)
      .map((company) => [company.user_id as string, company]),
  );

  const ads: ClientAd[] = [];
  for (const campaign of campaigns) {
    if (campaign.code === 'welcome_credits') continue;
    if (campaign.metadata?.kind === 'credits') continue;
    if (!isCampaignCurrentlyValid(campaign, now)) continue;
    if (campaignPlacement(campaign.metadata) !== placement) continue;
    const companyId =
      campaignCompanyId(campaign.metadata) ??
      (campaign.created_by ? companiesByUserId.get(campaign.created_by)?.id : undefined) ??
      null;
    if (!companyId) continue;
    const company = companiesById.get(companyId);
    if (!company) continue;
    const companyName = company.business_name.trim();
    if (!companyName) continue;

    ads.push({
      id: campaign.id,
      kind: placement === 'normal' ? 'normal' : 'premium',
      company: companyName,
      companyId,
      message: shortDescription(campaign, company),
      href: companyPublicHref(companyId),
      image: campaignImage(campaign.metadata),
      demo: false,
      priority: campaignPriority(campaign.metadata),
      active: campaign.active,
      startsAt: campaign.starts_at,
      endsAt: campaign.ends_at,
    });
  }

  return ads.sort((left, right) => {
    if (left.priority !== right.priority) return left.priority - right.priority;
    return left.company.localeCompare(right.company, 'pt');
  });
}

export function adsFromProviders(companies: ClientAdCompanySource[]): ClientAd[] {
  return companies
    .filter(
      (company) =>
        company.active &&
        !company.is_demo &&
        isCompanyId(company.id) &&
        Boolean(company.business_name.trim()),
    )
    .map((company) => ({
      id: `provider-${company.id}`,
      kind: 'premium' as const,
      company: company.business_name.trim(),
      companyId: company.id,
      message: company.description?.trim() || company.business_name.trim(),
      href: companyPublicHref(company.id),
      image: DEFAULT_AD_IMAGE,
      demo: false,
      priority: DEFAULT_CAMPAIGN_PRIORITY + 50,
      active: true,
      startsAt: null,
      endsAt: null,
    }))
    .sort((left, right) => left.company.localeCompare(right.company, 'pt'));
}

export function mergeCampaignAndProviderAds(
  campaignAds: ClientAd[],
  providerAds: ClientAd[],
): ClientAd[] {
  const seen = new Set(campaignAds.map((ad) => ad.companyId).filter(Boolean));
  const merged = [...campaignAds];
  for (const ad of providerAds) {
    if (ad.companyId && seen.has(ad.companyId)) continue;
    merged.push(ad);
    if (ad.companyId) seen.add(ad.companyId);
  }
  return merged;
}

export function fillAdSlots(campaignAds: ClientAd[], minimum = 2): ClientAd[] {
  const filled = [...campaignAds];
  for (const institutional of KUTEKA_INSTITUTIONAL_ADS) {
    if (filled.length >= minimum) break;
    if (filled.some((ad) => ad.id === institutional.id)) continue;
    filled.push(institutional);
  }
  return filled;
}

export function visiblePremiumSlots(ads: ClientAd[]): [ClientAd | null, ClientAd | null] {
  const filled = fillAdSlots(ads, 2);
  return [filled[0] ?? null, filled[1] ?? null];
}

export function nextSlotIndex(current: number, count: number, blocked: number | null): number {
  if (count <= 0) return 0;
  if (count === 1) return 0;
  let next = (current + 1) % count;
  if (blocked != null && next === blocked && count > 2) {
    next = (next + 1) % count;
  }
  return next;
}
