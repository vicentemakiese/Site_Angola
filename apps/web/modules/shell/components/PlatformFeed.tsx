'use client';

import Link from 'next/link';
import { Fragment, memo, useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Text, buttonVariants } from '@kuteka/ui';
import { cn } from '@kuteka/shared';
import { PropertyCard } from '@/modules/habitacao/components/PropertyCard';
import {
  readRetiredDemoCodes,
  rememberRetiredDemo,
  withDemoShowcase,
} from '@/modules/habitacao/lib/demo-showcase';
import {
  exploreActivePropertiesPage,
  listDemoPublications,
  retireDemoPublication,
  type HousingPropertyRow,
} from '@/modules/habitacao/services/housing-client';
import { useAppSession } from '@/modules/authentication/components/app-session';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { useRoleExperience } from './RoleExperienceProvider';
import { getShellCopy } from '../content';
import { appendFeedPage, type FeedStreamItem } from '../feed/feed-stream';
import { SoftListSlot } from './SoftListSlot';
import { ClientInFeedAd } from '@/modules/client-area/components/ClientInFeedAd';
import { inFeedAdPlacement } from '@/modules/client-area/lib/in-feed-ads';

const PAGE_SIZE = 12;

const FeedMarker = memo(function FeedMarker({
  title,
  hint,
  badge,
}: {
  title: string;
  hint: string;
  badge?: string;
}) {
  return (
    <div className="kuteka-feed-item kuteka-glass flex flex-wrap items-end justify-between gap-2 px-4 py-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-slate-900">{title}</h2>
          {badge ? <Badge variant="brand">{badge}</Badge> : null}
        </div>
        <Text className="mt-0.5 text-sm text-slate-600">{hint}</Text>
      </div>
    </div>
  );
});

const FeedLinkCard = memo(function FeedLinkCard({
  title,
  hint,
  href,
  cta,
}: {
  title: string;
  hint: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="kuteka-feed-item kuteka-glass flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{title}</p>
        <Text className="mt-1 text-sm text-slate-600">{hint}</Text>
      </div>
      <Link
        href={href}
        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-fit shrink-0')}
      >
        {cta}
      </Link>
    </div>
  );
});

const FeedListing = memo(function FeedListing({
  item,
  onRetireDemo,
}: {
  item: Extract<FeedStreamItem, { kind: 'listing' }>;
  onRetireDemo?: () => void;
}) {
  return (
    <div className="kuteka-feed-item">
      <PropertyCard row={item.row} onRetireDemo={onRetireDemo} />
    </div>
  );
});

/**
 * Continuous platform feed — infinite scroll, paginated Supabase reads.
 * Markers are inline in the stream (LinkedIn-style), not finite page sections.
 */
export function PlatformFeed({ canExplore }: { canExplore: boolean }) {
  const { locale } = useLocale();
  const { session } = useAppSession();
  const { mode } = useRoleExperience();
  const shell = getShellCopy(locale);
  const feed = shell.feed;
  const [items, setItems] = useState<FeedStreamItem[]>([]);
  const [cursor, setCursor] = useState<{ at: string; id: string } | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const inflight = useRef(false);

  const loadPage = useCallback(
    async (nextCursor: { at: string; id: string } | null, nextPageIndex: number) => {
      if (!canExplore || inflight.current) return;
      inflight.current = true;
      if (nextCursor) setLoadingMore(true);

      const result = await exploreActivePropertiesPage({
        cursor: nextCursor,
        limit: PAGE_SIZE,
      });

      if (!result.ok) {
        setError(result.message);
        setHasMore(false);
        setHydrated(true);
        setLoadingMore(false);
        inflight.current = false;
        return;
      }

      let rows = result.data.rows;
      if (nextPageIndex === 0) {
        const demos = await listDemoPublications();
        rows = withDemoShowcase(rows, demos, readRetiredDemoCodes());
      }

      setError(null);
      setItems((prev) => appendFeedPage(prev, rows, nextPageIndex, locale));
      setCursor(result.data.nextCursor);
      setPageIndex(nextPageIndex + 1);
      setHasMore(result.data.hasMore);
      setHydrated(true);
      setLoadingMore(false);
      inflight.current = false;
    },
    [canExplore, locale],
  );

  useEffect(() => {
    if (!canExplore) {
      setItems([]);
      setHydrated(true);
      setHasMore(false);
      return;
    }
    setItems([]);
    setCursor(null);
    setPageIndex(0);
    setHasMore(true);
    setHydrated(false);
    void loadPage(null, 0);
  }, [canExplore, loadPage]);

  useEffect(() => {
    if (!canExplore || !hydrated || !hasMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const scrollRoot =
      typeof document !== 'undefined'
        ? document.querySelector<HTMLElement>('.kuteka-app-scroll')
        : null;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadPage(cursor, pageIndex);
        }
      },
      { root: scrollRoot, rootMargin: '640px 0px', threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [canExplore, hydrated, hasMore, cursor, pageIndex, loadPage]);

  const canRetireDemo =
    mode === 'founder' ||
    mode === 'administrator' ||
    mode === 'super_administrator' ||
    !!session?.permissions.includes('admin.panel');

  function retireDemo(row: HousingPropertyRow) {
    rememberRetiredDemo(row.code);
    void retireDemoPublication(row.id);
    setItems((prev) =>
      prev.filter((item) => item.kind !== 'listing' || item.row.code !== row.code),
    );
  }

  if (!canExplore) {
    return (
      <div className="kuteka-glass p-5">
        <p className="font-medium text-slate-900">{feed.activateRoleTitle}</p>
        <Text className="mt-1 text-sm text-slate-600">{feed.activateRoleBody}</Text>
        <Link
          href="/auth/onboarding/papeis"
          className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'mt-4 inline-flex')}
        >
          {feed.activateRoleCta}
        </Link>
      </div>
    );
  }

  return (
    <SoftListSlot pending={!hydrated} minHeightClassName="min-h-[70vh]">
      {error ? (
        <div
          role="alert"
          className="kuteka-glass border border-amber-200 bg-amber-50/95 p-4 text-sm text-amber-950"
        >
          {error}
        </div>
      ) : null}

      {hydrated && !error && items.length === 0 ? (
        <div className="kuteka-glass p-5">
          <p className="font-medium text-slate-900">{feed.warmingTitle}</p>
          <Text className="mt-1 text-sm text-slate-600">{feed.warmingBody}</Text>
        </div>
      ) : null}

      {items.length ? (
        <div className="flex flex-col gap-4" role="feed" aria-busy={loadingMore || undefined}>
          {(() => {
            let organicListingCount = 0;
            let inFeedSlotCount = 0;
            return items.map((item) => {
              if (item.kind === 'marker') {
                if (mode === 'client' && item.theme.id === 'new' && item.key === 'marker-new-p0') {
                  return (
                    <p
                      key={item.key}
                      className="px-1 text-sm text-slate-200"
                      data-client-new-properties="true"
                    >
                      Novos patrimónios disponíveis
                    </p>
                  );
                }
                return (
                  <FeedMarker
                    key={item.key}
                    title={item.theme.title}
                    hint={item.theme.hint}
                    badge={item.theme.badge}
                  />
                );
              }
              if (item.kind === 'link-card') {
                return (
                  <FeedLinkCard
                    key={item.key}
                    title={item.title}
                    hint={item.hint}
                    href={item.href}
                    cta={item.cta}
                  />
                );
              }
              organicListingCount += 1;
              const placement =
                mode === 'client' ? inFeedAdPlacement({ organicListingCount }) : null;
              const slotIndex = placement ? inFeedSlotCount++ : 0;
              return (
                <Fragment key={item.key}>
                  <FeedListing
                    item={item}
                    onRetireDemo={
                      canRetireDemo && item.row.is_demo ? () => retireDemo(item.row) : undefined
                    }
                  />
                  {placement ? (
                    <ClientInFeedAd placement={placement} slotIndex={slotIndex} />
                  ) : null}
                </Fragment>
              );
            });
          })()}

          <div ref={sentinelRef} className="h-8 w-full" aria-hidden />

          {loadingMore ? (
            <p className="kuteka-detail-panel py-2 text-center text-xs text-stone-700">
              {shell.loadingMore}
            </p>
          ) : null}

          {!hasMore && items.length > 0 ? (
            <div className="kuteka-detail-panel px-4 py-4 text-center">
              <p className="text-sm font-medium text-slate-900">{shell.feedEndTitle}</p>
              <Text className="mt-1 text-sm text-stone-700">{shell.feedEndBody}</Text>
              <Link
                href="/app/habitacao/explorar"
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'sm' }),
                  'mt-3 inline-flex',
                )}
              >
                {feed.exploreWithFilters}
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </SoftListSlot>
  );
}
