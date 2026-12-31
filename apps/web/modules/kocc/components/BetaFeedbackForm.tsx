'use client';

import { useMemo, useState } from 'react';
import { Button } from '@kuteka/ui';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { getShellCopy } from '@/modules/shell/content';
import { submitBetaFeedback, trackBetaFeature } from '../services/kocc-client';
import {
  BETA_FEEDBACK_CATEGORIES,
  categoriesForKinds,
  liveKindForCategory,
  type BetaFeedbackCategory,
} from '../lib/beta-feedback-categories';
import type { BetaFeedbackKind } from '../lib/beta-feedback-status';

type BetaFeedbackFormProps = {
  pagePath?: string;
  kinds?: readonly BetaFeedbackKind[];
  categories?: readonly BetaFeedbackCategory[];
  title?: string;
  subtitle?: string;
  anchorId?: string;
};

const CATEGORY_LABEL_KEY: Record<
  BetaFeedbackCategory,
  'kindTecnico' | 'kindUx' | 'kindSugestao' | 'kindReclamacao' | 'kindAvaliacao' | 'kindPedido'
> = {
  tecnico: 'kindTecnico',
  ux: 'kindUx',
  sugestao: 'kindSugestao',
  reclamacao: 'kindReclamacao',
  avaliacao: 'kindAvaliacao',
  pedido: 'kindPedido',
};

/**
 * Canal «Enviar Feedback» — reutiliza beta_feedback. Sem sistema paralelo.
 */
export function BetaFeedbackForm({
  pagePath,
  kinds,
  categories,
  title,
  subtitle,
  anchorId = 'feedback-beta',
}: BetaFeedbackFormProps) {
  const { locale } = useLocale();
  const copy = getShellCopy(locale).betaFeedback;
  const options = useMemo(() => {
    if (categories?.length) {
      return BETA_FEEDBACK_CATEGORIES.filter((item) => categories.includes(item));
    }
    return categoriesForKinds(kinds);
  }, [categories, kinds]);
  const [category, setCategory] = useState<BetaFeedbackCategory>(options[0] ?? 'sugestao');
  const [body, setBody] = useState('');
  const [feature, setFeature] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    setTrackingId(null);
    const kind = liveKindForCategory(category);
    const path = pagePath ?? (typeof window !== 'undefined' ? window.location.pathname : undefined);
    const res = await submitBetaFeedback({
      kind,
      body,
      pagePath: path,
      pageContext:
        typeof window !== 'undefined'
          ? {
              locale,
              viewport: `${window.innerWidth}x${window.innerHeight}`,
              path: window.location.pathname,
              route: window.location.pathname,
              category,
              feature: feature.trim() || undefined,
              signedIn: true,
            }
          : { locale, category, feature: feature.trim() || undefined, signedIn: true },
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.message || copy.error);
      return;
    }
    setBody('');
    setFeature('');
    setMessage(copy.success);
    if (res.data.id) setTrackingId(res.data.id);
    void trackBetaFeature(`beta.feedback.${kind}`, kind);
  }

  return (
    <section
      id={anchorId}
      className="kuteka-detail-panel flex flex-col gap-3 p-5"
      aria-labelledby="beta-feedback"
    >
      <div>
        <p className="kuteka-detail-eyebrow">{copy.eyebrow}</p>
        <h2 id="beta-feedback" className="kuteka-detail-title mt-1">
          {title ?? copy.title}
        </h2>
        <p className="kuteka-detail-body mt-1">{subtitle ?? copy.subtitle}</p>
      </div>
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-slate-800">{copy.categoryLabel}</legend>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {options.map((option) => (
              <label key={option} className="flex items-center gap-2 text-sm text-slate-800">
                <input
                  type="radio"
                  name={`beta-category-${pagePath ?? 'default'}-${options.join('-')}`}
                  checked={category === option}
                  onChange={() => setCategory(option)}
                />
                {copy[CATEGORY_LABEL_KEY[option]]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1 text-sm text-slate-800">
          <span>{copy.featureLabel}</span>
          <input
            className="w-full rounded-kuteka border border-slate-200 bg-white px-3 py-2 text-sm"
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
            placeholder={copy.featurePlaceholder}
            maxLength={200}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-800">
          <span>{copy.bodyLabel}</span>
          <textarea
            className="min-h-[6rem] w-full rounded-kuteka border border-slate-200 bg-white px-3 py-2 text-sm"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={copy.placeholder}
            required
            minLength={3}
            maxLength={4000}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-slate-800">
          <span>{copy.screenshotLabel}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled
            aria-disabled="true"
            className="text-sm text-slate-500"
          />
          <span className="text-xs text-slate-500">{copy.screenshotBlocked}</span>
        </label>
        {error ? <p className="text-sm text-amber-900">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-900">{message}</p> : null}
        {trackingId ? (
          <p className="font-mono text-xs text-slate-600">
            {copy.trackingLabel}: {trackingId}
          </p>
        ) : null}
        <Button type="submit" size="sm" loading={busy} className="w-fit">
          {busy ? copy.sending : copy.submit}
        </Button>
      </form>
    </section>
  );
}
