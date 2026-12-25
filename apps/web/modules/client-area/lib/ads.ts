export type ClientAdKind = 'institutional' | 'premium' | 'normal';

export type ClientAd = {
  id: string;
  kind: ClientAdKind;
  company: string;
  message: string;
  href: string;
  image: string;
  demo: boolean;
};

export const PREMIUM_AD_ROTATION_MS_DEFAULT = 90_000;
export const PREMIUM_AD_ROTATION_MS_MIN = 60_000;
export const PREMIUM_AD_ROTATION_MS_MAX = 120_000;
export const PREMIUM_AD_ROTATION_KEY = 'kuteka.client.premiumAdMs';

export const KUTEKA_INSTITUTIONAL_AD: ClientAd = {
  id: 'kuteka-institutional',
  kind: 'institutional',
  company: 'Kuteka',
  message: 'Património, confiança e habitação. A Kuteka acompanha o processo, sem cobrança real nesta Beta.',
  href: '/app/ajuda',
  image: '/images/hero.jpg',
  demo: false,
};

/** Demonstration ads only. They are marked Publicidade and DEMO. No real transaction. */
export const DEMO_PREMIUM_ADS: ClientAd[] = [
  KUTEKA_INSTITUTIONAL_AD,
  {
    id: 'demo-premium-seguros',
    kind: 'premium',
    company: 'DEMO Seguros Casa',
    message: 'Espaço de publicidade premium de demonstração. Não é uma oferta contratada.',
    href: '/app/servicos',
    image: '/images/hero.jpg',
    demo: true,
  },
  {
    id: 'demo-premium-mudanca',
    kind: 'premium',
    company: 'DEMO Mudanças Luanda',
    message: 'Anúncio premium de demonstração para testar a rotação. Sem pagamento.',
    href: '/app/mudanca',
    image: '/images/hero.jpg',
    demo: true,
  },
];

export const DEMO_NORMAL_ADS: ClientAd[] = [
  {
    id: 'demo-normal-obras',
    kind: 'normal',
    company: 'DEMO Obras e Acabamentos',
    message: 'Publicidade normal de demonstração no fluxo do Cliente.',
    href: '/app/servicos',
    image: '/images/hero.jpg',
    demo: true,
  },
  {
    id: 'demo-normal-limpeza',
    kind: 'normal',
    company: 'DEMO Limpeza Residencial',
    message: 'Anúncio normal marcado como publicidade. Não gera contrato.',
    href: '/app/servicos/encontrar',
    image: '/images/hero.jpg',
    demo: true,
  },
];

export function clampPremiumRotationMs(value: number): number {
  if (!Number.isFinite(value)) return PREMIUM_AD_ROTATION_MS_DEFAULT;
  return Math.min(PREMIUM_AD_ROTATION_MS_MAX, Math.max(PREMIUM_AD_ROTATION_MS_MIN, Math.round(value)));
}

export function readPremiumRotationMs(): number {
  if (typeof window === 'undefined') return PREMIUM_AD_ROTATION_MS_DEFAULT;
  const raw = window.localStorage.getItem(PREMIUM_AD_ROTATION_KEY);
  if (!raw) return PREMIUM_AD_ROTATION_MS_DEFAULT;
  return clampPremiumRotationMs(Number(raw));
}

export function premiumAdsFromStart(ads: ClientAd[] = DEMO_PREMIUM_ADS): ClientAd[] {
  const institutional = ads.find((ad) => ad.kind === 'institutional') ?? KUTEKA_INSTITUTIONAL_AD;
  const rest = ads.filter((ad) => ad.id !== institutional.id);
  return [institutional, ...rest];
}
