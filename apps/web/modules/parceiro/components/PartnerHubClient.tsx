'use client';

import Link from 'next/link';
import { Heading, Text, buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import { useAppSession } from '@/modules/authentication/components/app-session';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { ForbiddenPanel } from '@/modules/shell/components/ForbiddenPanel';
import { SessionStatusGate } from '@/modules/shell/components/SessionStatusGate';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import { getParceiroCopy } from '../content';

const LINKS = [
  { href: '/app/patrimonios', titleKey: 'patrimonios', hintKey: 'patrimoniosHint' },
  { href: '/app/patrimonios/novo', titleKey: 'ativar', hintKey: 'ativarHint' },
  { href: '/app/parceiro/planos', titleKey: 'planos', hintKey: 'planosHint' },
  { href: '/app/contratos', titleKey: 'contratos', hintKey: 'contratosHint' },
] as const;

export function PartnerHubClient() {
  const { locale } = useLocale();
  const copy = getParceiroCopy(locale);
  const { session, status: sessionStatus, error: sessionError } = useAppSession();
  const allowed = sessionStatus === 'ready' && !!session?.permissions.includes('properties.manage');
  const accessPending = sessionStatus === 'loading';
  const denied = sessionStatus === 'ready' && !allowed;

  return (
    <SessionStatusGate status={sessionStatus} error={sessionError}>
      <div className="flex flex-col gap-8">
        <header className="kuteka-glass flex flex-col gap-2 p-5">
          <Heading level={1}>{copy.title}</Heading>
          <Text className="text-slate-600">{copy.subtitle}</Text>
        </header>

        {accessPending ? <SoftListSlot pending /> : null}
        {denied ? <ForbiddenPanel message={copy.forbidden} /> : null}

        {allowed ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {LINKS.map((item) => (
              <li key={item.href} className="kuteka-detail-panel flex flex-col gap-2 p-5">
                <h2 className="text-sm font-semibold text-slate-900">{copy[item.titleKey]}</h2>
                <p className="text-sm text-slate-600">{copy[item.hintKey]}</p>
                <Link
                  href={item.href}
                  className={cn(buttonVariants({ variant: 'secondary' }), 'w-fit')}
                >
                  {copy[item.titleKey]}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </SessionStatusGate>
  );
}
