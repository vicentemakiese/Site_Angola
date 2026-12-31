'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Heading, Text, buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { BetaFeedbackForm } from '@/modules/kocc/components/BetaFeedbackForm';
import { trackBetaFeature } from '@/modules/kocc/services/kocc-client';
import { parseMarkdownDocument, type MdBlock } from '@/modules/institutional/lib/parse-markdown';
import type { HelpDocs } from '@/modules/institutional/lib/help-docs';
import {
  HELP_ROLE_SLUGS,
  helpFocusForRole,
  isHelpRoleSlug,
  type HelpRoleSlug,
} from '@/modules/institutional/lib/help-role';
import { getShellCopy } from '../content';
import { RoleReadingPanel } from './RoleReadingPanel';
import { isHelpSectionId, type HelpSectionId } from '../lib/help-sections';

export type HelpCenterProps = {
  /** Markdown sources for every section of the Documentation Center. */
  docs: HelpDocs;
  /** Route this component is mounted on — used to build `?sec=` links. */
  basePath?: string;
  /**
   * Public (logged-out) rendering — hides app-only shortcuts (Security
   * Center, in-app quick actions) and shows a note inviting sign-in.
   */
  publicMode?: boolean;
  /** Optional role focus from `/app/ajuda/[papel]`. */
  roleFocus?: HelpRoleSlug | null;
};

type SectionId = HelpSectionId;

function isSectionId(value: string | null | undefined): value is SectionId {
  return isHelpSectionId(value);
}

/** ASCII slug used for in-page heading anchors (e.g. `#roteiro-publico`). */
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '');
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.85em] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function ManualImage({ alt, src }: { alt: string; src: string }) {
  if (!src.startsWith('/docs/') && !src.startsWith('https://kutekalink.com/')) return null;
  return (
    <figure className="mt-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- manual screenshots are static files */}
      <img src={src} alt={alt} className="w-full rounded-kuteka border border-slate-200" />
      {alt ? <figcaption className="mt-1 text-xs text-slate-500">{alt}</figcaption> : null}
    </figure>
  );
}

function BlockView({ block }: { block: MdBlock }) {
  switch (block.type) {
    case 'h1':
      return null;
    case 'h2':
      return (
        <h2
          id={slugify(block.text)}
          className="kuteka-detail-title mt-8 scroll-mt-24 border-b border-slate-200 pb-2"
        >
          {renderInline(block.text)}
        </h2>
      );
    case 'h3':
      return (
        <h3
          id={slugify(block.text)}
          className="mt-5 scroll-mt-24 text-base font-semibold text-slate-900"
        >
          {renderInline(block.text)}
        </h3>
      );
    case 'p':
      return <p className="mt-2 text-sm leading-6 text-slate-700">{renderInline(block.text)}</p>;
    case 'quote':
      return (
        <blockquote className="mt-3 rounded-kuteka border border-amber-200 bg-amber-50/70 px-3 py-2 text-sm text-slate-800">
          {renderInline(block.text)}
        </blockquote>
      );
    case 'ul':
      return (
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-700">
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-700">
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    case 'table':
      return (
        <div className="mt-3 overflow-x-auto rounded-kuteka border border-slate-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-100">
                {block.rows[0]?.map((cell, i) => (
                  <th key={i} className="px-3 py-2 font-semibold text-slate-900">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.slice(1).map((row, r) => (
                <tr key={r} className="odd:bg-white even:bg-slate-50">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2 align-top text-slate-700">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'hr':
      return <hr className="my-6 border-slate-200" />;
    case 'image':
      return <ManualImage alt={block.alt} src={block.src} />;
    case 'pre':
      return (
        <pre className="mt-3 overflow-x-auto rounded-kuteka border border-slate-200 bg-slate-950 px-3 py-3 font-mono text-[11px] leading-4 text-slate-100 sm:text-xs sm:leading-5">
          {block.text}
        </pre>
      );
    default:
      return null;
  }
}

const ROLE_LABEL_KEYS: Record<HelpRoleSlug, keyof ReturnType<typeof getShellCopy>['helpPage']> = {
  cliente: 'roleCliente',
  parceiro: 'roleParceiro',
  agente: 'roleAgente',
  prestador: 'rolePrestador',
  supervisor: 'roleSupervisor',
  admin: 'roleAdmin',
  super: 'roleSuper',
  founder: 'roleFounder',
};

function HelpCenterInner({
  docs,
  basePath = '/app/ajuda',
  publicMode = false,
  roleFocus = null,
}: HelpCenterProps) {
  const { locale } = useLocale();
  const shell = getShellCopy(locale);
  const h = shell.helpPage;

  useEffect(() => {
    void trackBetaFeature('help.center', 'Centro de ajuda');
  }, []);
  const searchParams = useSearchParams();
  const requestedSection = searchParams?.get('sec');
  const requestedRole = searchParams?.get('papel');
  const roleFromQuery = isHelpRoleSlug(requestedRole) ? requestedRole : null;
  const activeRole = roleFocus ?? roleFromQuery;
  const focus = activeRole ? helpFocusForRole(activeRole) : null;
  const section: SectionId = isSectionId(requestedSection)
    ? requestedSection
    : focus
      ? focus.section
      : 'manual';

  const markdownBySection: Record<SectionId, string> = {
    manual: docs.manual,
    manualUtilizador: docs.manualUtilizador,
    manualOperacional: docs.manualOperacional,
    matrizGovernanca: docs.matrizGovernanca,
    faq: docs.faq,
    glossario: docs.glossario,
    novidades: docs.novidades,
    estado: docs.estado,
  };
  const blocks = parseMarkdownDocument(markdownBySection[section]).filter((b) => b.type !== 'h1');

  const sectionCards: { id: SectionId; label: string }[] = [
    { id: 'manual', label: h.manual },
    { id: 'manualUtilizador', label: h.manualUtilizador },
    { id: 'manualOperacional', label: h.manualOperacional },
    { id: 'matrizGovernanca', label: h.matrizGovernanca },
    { id: 'faq', label: h.faq },
    { id: 'glossario', label: h.glossario },
    { id: 'novidades', label: h.novidades },
    { id: 'estado', label: h.estado },
  ];

  const shortcuts = publicMode
    ? []
    : [
        { label: h.howPublish, href: '/app/patrimonios/novo' },
        { label: h.howBuy, href: '/app/habitacao/explorar' },
        { label: h.howRent, href: '/app/habitacao/explorar' },
      ];

  const documentLinks = [
    { label: shell.helpExtra.terms, href: '/termos' },
    { label: shell.helpExtra.privacy, href: '/privacidade' },
    { label: shell.helpExtra.cookies, href: '/cookies' },
    { label: h.roadmap, href: `${basePath}?sec=novidades#roteiro-publico` },
    { label: shell.helpExtra.contactSupport, href: '/contacto' },
    ...(publicMode
      ? []
      : [
          { label: shell.helpExtra.securityCenter, href: '/app/centro-seguranca' },
          { label: 'Contabilista e jurista', href: '/app/aprovacoes' },
          { label: 'Processos e continuidade', href: '/app/processos' },
        ]),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="kuteka-detail-panel p-5">
        <p className="kuteka-detail-eyebrow">{shell.userMenu.help}</p>
        <Heading level={1}>{h.title}</Heading>
        <Text className="mt-1 text-slate-700">{h.subtitle}</Text>
        {publicMode ? (
          <p className="kuteka-detail-meta mt-3 w-fit rounded-kuteka border border-amber-200 bg-amber-50/70 px-3 py-2 text-sm text-slate-700">
            {h.publicNotice}
          </p>
        ) : null}
        {activeRole ? (
          <p className="mt-3 text-sm text-slate-700">
            {h.roleGuide}: <strong>{String(h[ROLE_LABEL_KEYS[activeRole]])}</strong>
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="/docs/MANUAL_UTILIZADOR_v1.pdf"
            download
            className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
          >
            {shell.helpExtra.downloadManualPdf}
          </a>
          <a
            href="/docs/MANUAL_UTILIZADOR_v1.docx"
            download
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {shell.helpExtra.downloadManualWord}
          </a>
          <a
            href="/docs/MANUAL_UTILIZADOR_COMPLETO_v2.pdf"
            download
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {h.manualUtilizador} (PDF)
          </a>
          <a
            href="/docs/MANUAL_OPERACIONAL_ADMINISTRATIVO_v2.pdf"
            download
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {h.manualOperacional} (PDF)
          </a>
          <a
            href="/docs/MATRIZ_PAPEIS_PERMISSOES_GOVERNANCA_v2.pdf"
            download
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            {h.matrizGovernanca} (PDF)
          </a>
        </div>
      </header>

      {!publicMode ? <RoleReadingPanel /> : null}

      <section className="kuteka-detail-panel p-5" aria-label={h.byRole}>
        <h2 className="text-sm font-semibold text-slate-900">{h.byRole}</h2>
        <p className="mt-1 text-sm text-slate-600">{h.byRoleHint}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {HELP_ROLE_SLUGS.map((slug) => {
            const active = activeRole === slug;
            const roleFocusTarget = helpFocusForRole(slug);
            const href = basePath.startsWith('/app/ajuda')
              ? `/app/ajuda/${slug}`
              : `${basePath}?sec=${roleFocusTarget.section}&papel=${slug}#${roleFocusTarget.headingHint}`;
            return (
              <li key={slug}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'kuteka-detail-fact block p-3 text-sm transition hover:bg-amber-50/60',
                    active && 'border-amber-400 bg-amber-50/80',
                  )}
                >
                  <p className="font-bold text-slate-900">{String(h[ROLE_LABEL_KEYS[slug]])}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="kuteka-detail-panel p-5" aria-label="Secções do Centro de Documentação">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sectionCards.map((card) => {
            const active = card.id === section;
            const href = activeRole
              ? `${basePath}?sec=${card.id}&papel=${activeRole}`
              : `${basePath}?sec=${card.id}`;
            return (
              <li key={card.id}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'kuteka-detail-fact block p-4 transition hover:bg-amber-50/60',
                    active && 'border-amber-400 bg-amber-50/80',
                  )}
                >
                  <p className="font-bold text-slate-900">{card.label}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {shortcuts.length > 0 ? (
        <section className="kuteka-detail-panel p-5" aria-label="Atalhos">
          <ul className="grid gap-3 sm:grid-cols-2">
            {shortcuts.map((topic) => (
              <li key={topic.label}>
                <Link
                  href={topic.href}
                  className="kuteka-detail-fact block p-4 hover:bg-amber-50/60"
                >
                  <p className="font-bold text-slate-900">{topic.label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="kuteka-detail-panel p-5" aria-label="Documentos e suporte">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {documentLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="kuteka-detail-fact block p-4 hover:bg-amber-50/60">
                <p className="font-bold text-slate-900">{link.label}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="kuteka-detail-panel p-5" id="conteudo">
        {focus ? (
          <p className="mb-2 text-xs text-slate-500">
            {h.jumpHint}{' '}
            <a className="font-medium text-brand-700 underline" href={`#${focus.headingHint}`}>
              #{focus.headingHint}
            </a>
          </p>
        ) : null}
        <article>
          {blocks.map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </article>
      </section>

      {!publicMode ? (
        <>
          <BetaFeedbackForm pagePath={`${basePath}?sec=${section}`} anchorId="feedback-beta" />
          <section className="flex flex-col gap-3" id="reclamacao-operacional">
            <BetaFeedbackForm
              pagePath={`${basePath}?sec=${section}`}
              kinds={['reclamacao']}
              title={shell.betaFeedback.complaintTitle}
              subtitle={shell.betaFeedback.complaintBody}
              anchorId="reclamacao-produto"
            />
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contacto"
                className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'w-fit')}
              >
                {h.contactCta}
              </Link>
              <Link
                href="/app/admin#escalacoes"
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-fit')}
              >
                {shell.betaFeedback.complaintAdminCta}
              </Link>
            </div>
          </section>
          <section className="kuteka-detail-panel flex flex-col gap-3 p-5" id="videos">
            <h2 className="kuteka-detail-title">{h.videos}</h2>
            <p className="kuteka-detail-body">{shell.helpExtra.videosPending}</p>
            <Link
              href="/contacto"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'w-fit')}
            >
              {h.contactCta}
            </Link>
          </section>
        </>
      ) : (
        <section className="kuteka-detail-panel flex flex-col gap-3 p-5" id="feedback-beta">
          <h2 className="kuteka-detail-title">{shell.betaFeedback.publicCtaTitle}</h2>
          <p className="kuteka-detail-body">{shell.betaFeedback.publicCtaBody}</p>
          <Link
            href="/auth/entrar?next=%2Fapp%2Fajuda"
            className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'w-fit')}
          >
            {shell.betaFeedback.publicCtaButton}
          </Link>
          <Link
            href="/contacto"
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-fit')}
          >
            {h.contactCta}
          </Link>
        </section>
      )}
    </div>
  );
}

export function HelpCenterClient(props: HelpCenterProps) {
  return (
    <Suspense fallback={<div className="kuteka-detail-panel p-5" aria-hidden="true" />}>
      <HelpCenterInner {...props} />
    </Suspense>
  );
}
