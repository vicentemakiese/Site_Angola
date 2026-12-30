'use client';

import Link from 'next/link';
import { buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';

const LINKS = [
  { href: '/app/habitacao/explorar', label: 'Explorar imóveis' },
  { href: '/app/servicos', label: 'Serviços' },
  { href: '/app/encontrar-casa', label: 'Encontrar casa' },
  { href: '/app/mudanca', label: 'Mudança' },
];

export function ClientServicesStrip() {
  return (
    <section
      className="kuteka-detail-panel p-4"
      aria-label="Serviços e imóveis"
      data-client-services="true"
    >
      <p className="text-sm font-semibold text-slate-900">Imóveis e serviços</p>
      <p className="mt-1 text-sm text-slate-600">
        O centro mostra anúncios, património e serviços da Kuteka.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
