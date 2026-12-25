'use client';

import { useState } from 'react';
import { Button } from '@kuteka/ui';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { getShellCopy } from '@/modules/shell/content';
import { submitBetaFeedback, trackBetaFeature } from '../services/kocc-client';
import type { BetaFeedbackKind } from '../lib/beta-feedback-status';

type BetaFeedbackFormProps = {
  pagePath?: string;
  kinds?: readonly BetaFeedbackKind[];
  title?: string;
  subtitle?: string;
};

const KIND_OPTIONS: {
  kind: BetaFeedbackKind;
  labelKey: 'kindFeedback' | 'kindBug' | 'kindAvaliacao' | 'kindReclamacao';
}[] = [
  { kind: 'feedback', labelKey: 'kindFeedback' },
  { kind: 'bug', labelKey: 'kindBug' },
  { kind: 'avaliacao', labelKey: 'kindAvaliacao' },
  { kind: 'reclamacao', labelKey: 'kindReclamacao' },
];

/**
 * Canal leve de feedback/bugs para a fase Beta — alimenta o Painel Beta no KOCC.
 */
export function BetaFeedbackForm({ pagePath, kinds, title, subtitle }: BetaFeedbackFormProps) {
  const { locale } = useLocale();
  const copy = getShellCopy(locale).betaFeedback;
  const options = kinds?.length
    ? KIND_OPTIONS.filter((option) => kinds.includes(option.kind))
    : KIND_OPTIONS;
  const [kind, setKind] = useState<BetaFeedbackKind>(options[0]?.kind ?? 'feedback');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const res = await submitBetaFeedback({
      kind,
      body,
      pagePath: pagePath ?? (typeof window !== 'undefined' ? window.location.pathname : undefined),
      pageContext:
        typeof window !== 'undefined'
          ? {
              locale,
              viewport: `${window.innerWidth}x${window.innerHeight}`,
              path: window.location.pathname,
            }
          : { locale },
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.message || copy.error);
      return;
    }
    setBody('');
    setMessage(copy.success);
    void trackBetaFeature(`beta.feedback.${kind}`, kind);
  }

  return (
    <section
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
        <div className="flex flex-wrap gap-3">
          {options.map((option) => (
            <label key={option.kind} className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name={`beta-kind-${pagePath ?? 'default'}-${options.map((item) => item.kind).join('-')}`}
                checked={kind === option.kind}
                onChange={() => setKind(option.kind)}
              />
              {copy[option.labelKey]}
            </label>
          ))}
        </div>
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
        {error ? <p className="text-sm text-amber-900">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-900">{message}</p> : null}
        <Button type="submit" size="sm" loading={busy} className="w-fit">
          {busy ? copy.sending : copy.submit}
        </Button>
      </form>
    </section>
  );
}
