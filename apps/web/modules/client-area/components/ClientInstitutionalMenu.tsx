'use client';

import Link from 'next/link';
import { buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import type { AppSessionData } from '@/modules/authentication/components/app-session';
import { getAuthCopy } from '@/modules/authentication/content';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { ClosedHomePanel } from '@/modules/shell/components/ClosedHomePanel';
import { RoleHomeDashboard } from '@/modules/shell/components/RoleHomeDashboard';
import { RoleMissionPanel } from '@/modules/shell/components/RoleMissionPanel';
import { useRoleExperience } from '@/modules/shell/components/RoleExperienceProvider';
import { ClientNormalAds } from './ClientNormalAds';
import { ClientServicesStrip } from './ClientServicesStrip';

export function ClientInstitutionalMenu({
  session,
  onNavigate,
}: {
  session: AppSessionData | null;
  onNavigate?: () => void;
}) {
  const { locale } = useLocale();
  const copy = getAuthCopy(locale);
  const { mode } = useRoleExperience();

  if (mode !== 'client') return null;

  return (
    <div
      className="flex min-w-0 max-w-full flex-col gap-2 overflow-x-hidden px-3 pb-4"
      data-client-institutional-menu="true"
    >
      <p className="px-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-slate-400">
        Informação Kuteka
      </p>

      <ClosedHomePanel title="Sobre a Beta" tone="menu">
        <p className="text-sm font-semibold text-slate-900">{copy.app.betaWelcomeTitle}</p>
        <p className="mt-1 text-sm text-stone-700">{copy.app.betaWelcomeBody}</p>
        <Link
          href="/app/ajuda"
          onClick={onNavigate}
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-3 inline-flex')}
        >
          {copy.app.betaWelcomeCta}
        </Link>
      </ClosedHomePanel>

      <ClosedHomePanel title="Missão da Kuteka" tone="menu">
        <RoleMissionPanel mode={mode} />
      </ClosedHomePanel>

      {session ? (
        <ClosedHomePanel title="Painel do Cliente" tone="menu">
          <RoleHomeDashboard session={session} />
        </ClosedHomePanel>
      ) : null}

      <ClosedHomePanel title="Imóveis e Serviços" tone="menu">
        <ClientServicesStrip />
      </ClosedHomePanel>

      <ClosedHomePanel title="Publicidade e oportunidades" tone="menu">
        <ClientNormalAds />
      </ClosedHomePanel>

      <ClosedHomePanel title="Ajuda" tone="menu">
        <p className="text-sm text-stone-700">
          Manuais, estado da Beta e envio de feedback autenticado.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/app/ajuda"
            onClick={onNavigate}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            Abrir ajuda
          </Link>
          <Link
            href="/app/ajuda?sec=estado#feedback-beta"
            onClick={onNavigate}
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {copy.app.betaWelcomeCta}
          </Link>
        </div>
      </ClosedHomePanel>
    </div>
  );
}
