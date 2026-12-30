'use client';

import Link from 'next/link';
import { Badge } from '@kuteka/ui';
import type { ClientAd } from '../lib/ads';

export function ClientAdCard({ ad, compact = false }: { ad: ClientAd; compact?: boolean }) {
  return (
    <article
      className="kuteka-detail-panel overflow-hidden"
      data-ad-kind={ad.kind}
      data-ad-id={ad.id}
      data-company-id={ad.companyId}
    >
      <div className={compact ? 'h-24 bg-slate-100' : 'aspect-[16/10] bg-slate-100'}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ad.image}
          alt={ad.company}
          className="h-full w-full object-cover"
          loading="eager"
          decoding="async"
        />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="warning">Patrocinada</Badge>
          {ad.kind === 'premium' ? <Badge variant="brand">Premium</Badge> : null}
          {ad.kind === 'institutional' ? <Badge variant="default">Kuteka</Badge> : null}
          {ad.demo ? <Badge variant="default">DEMO</Badge> : null}
        </div>
        <p className="text-sm font-semibold text-slate-900">{ad.company}</p>
        <p className="text-sm text-slate-700">{ad.message}</p>
        <Link
          href={ad.href}
          className="text-sm font-semibold text-brand-800 underline"
          aria-label={
            ad.kind === 'institutional'
              ? `Abrir ${ad.company}`
              : `Ver página pública de ${ad.company}`
          }
        >
          {ad.kind === 'institutional' ? 'Abrir' : 'Ver página da empresa'}
        </Link>
      </div>
    </article>
  );
}
