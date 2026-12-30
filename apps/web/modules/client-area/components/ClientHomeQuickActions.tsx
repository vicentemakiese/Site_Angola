'use client';

import Link from 'next/link';
import { cn } from '@kuteka/shared';
import {
  operatingProfileFor,
  ROLE_HOME_CTA_LABELS_PT,
} from '@/modules/shell/role-operating-matrix';

export function ClientHomeQuickActions() {
  const ctas = operatingProfileFor('client').homeCtas;

  return (
    <nav
      aria-label="Acesso rápido do Cliente"
      data-client-quick-actions="true"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"
    >
      {ctas.map((cta) => (
        <Link
          key={`${cta.href}-${cta.labelKey}`}
          href={cta.href}
          className={cn(
            'flex min-h-[3.5rem] items-center justify-center rounded-kuteka px-3 py-2.5 text-center text-sm font-semibold tracking-tight shadow-sm transition-shadow hover:shadow-md sm:min-h-[4rem] sm:px-3',
            cta.primary
              ? 'border border-[#f0a91f] bg-[#f0a91f] text-[#08263f]'
              : 'kuteka-detail-panel text-slate-900',
          )}
        >
          {ROLE_HOME_CTA_LABELS_PT[cta.labelKey]}
        </Link>
      ))}
    </nav>
  );
}
