import { normalizeLocale, type AppLocale } from '../../i18n/types';
import { parceiroCopyEn } from './en';
import { parceiroCopyEs } from './es';
import { parceiroCopyFr } from './fr';
import { parceiroCopyPt, type ParceiroCopy } from './pt';

const BY_LOCALE: Record<AppLocale, ParceiroCopy> = {
  pt: parceiroCopyPt,
  en: parceiroCopyEn,
  fr: parceiroCopyFr,
  es: parceiroCopyEs,
};

export function getParceiroCopy(locale: AppLocale | string = 'pt'): ParceiroCopy {
  return BY_LOCALE[normalizeLocale(locale)] ?? parceiroCopyPt;
}

export type { ParceiroCopy };
