'use client';

import type { ReactNode } from 'react';

export function ClosedHomePanel({
  title,
  children,
  tone = 'panel',
}: {
  title: string;
  children: ReactNode;
  tone?: 'panel' | 'menu';
}) {
  if (tone === 'menu') {
    return (
      <details
        className="rounded-kuteka border border-white/15 bg-white/5"
        data-client-closed-panel="true"
      >
        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-100">
          {title}
        </summary>
        <div className="rounded-b-kuteka border-t border-white/10 bg-[#f7f4ee] p-3 text-slate-900">
          {children}
        </div>
      </details>
    );
  }

  return (
    <details className="kuteka-detail-panel px-4 py-3" data-client-closed-panel="true">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
