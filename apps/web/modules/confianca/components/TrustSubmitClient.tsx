'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { TRUST_DOC_TYPES } from '@kuteka/validation';
import { Button, Heading, Text, buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import { useAppSession } from '@/modules/authentication/components/app-session';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { ForbiddenPanel } from '@/modules/shell/components/ForbiddenPanel';
import { SessionStatusGate } from '@/modules/shell/components/SessionStatusGate';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import { getConfiancaCopy } from '../content';
import { submitTrustDocument } from '../services/trust-client';

export function TrustSubmitClient() {
  const { locale } = useLocale();
  const copy = getConfiancaCopy(locale);
  const router = useRouter();
  const { session, status: sessionStatus, error: sessionError } = useAppSession();
  const canManage = sessionStatus === 'ready' && !!session?.permissions.includes('trust.manage');
  const accessPending = sessionStatus === 'loading';
  const denied = sessionStatus === 'ready' && !canManage;

  const [docType, setDocType] = useState<(typeof TRUST_DOC_TYPES)[number]>('identity');
  const [notes, setNotes] = useState('');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    const result = await submitTrustDocument(
      {
        docType,
        notes: notes.trim() || null,
      },
      { front: frontFile, back: backFile },
    );
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage(copy.submitted);
    router.push('/app/confianca');
  }

  return (
    <SessionStatusGate status={sessionStatus} error={sessionError}>
      <div className="flex flex-col gap-8">
        <header className="kuteka-glass flex flex-col gap-3 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Heading level={1}>{copy.submitTitle}</Heading>
            <Text className="text-slate-600">{copy.submitHint}</Text>
          </div>
          {canManage ? (
            <Link
              href="/app/habitacao/explorar"
              className={cn(buttonVariants({ variant: 'secondary' }), 'w-fit shrink-0')}
            >
              Explorar habitação
            </Link>
          ) : null}
        </header>

        {accessPending ? <SoftListSlot pending /> : null}
        {denied ? <ForbiddenPanel message={copy.forbidden} /> : null}

        {canManage ? (
          <>
            {message ? (
              <div className="rounded-kuteka border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
                {message}
              </div>
            ) : null}
            {error ? (
              <div className="rounded-kuteka border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                {error}
              </div>
            ) : null}

            <form onSubmit={onSubmit} className="flex max-w-lg flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-slate-800">{copy.fields.docType}</span>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as (typeof TRUST_DOC_TYPES)[number])}
                  className="rounded-kuteka border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  required
                >
                  {TRUST_DOC_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {copy.docTypes[type]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-slate-800">{copy.fields.frontFile}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setFrontFile(e.target.files?.[0] ?? null)}
                  className="rounded-kuteka border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-slate-800">{copy.fields.backFile}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setBackFile(e.target.files?.[0] ?? null)}
                  className="rounded-kuteka border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-slate-800">{copy.fields.notes}</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  className="rounded-kuteka border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  placeholder="Ex.: BI nº …, emitido em …"
                />
              </label>

              <Button type="submit" variant="primary" disabled={saving} className="w-fit">
                {saving ? copy.submitting : copy.submit}
              </Button>
            </form>
          </>
        ) : null}
      </div>
    </SessionStatusGate>
  );
}
