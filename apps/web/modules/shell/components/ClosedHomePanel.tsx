'use client';

import type { ReactNode } from 'react';

export function ClosedHomePanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="kuteka-detail-panel px-4 py-3" data-client-closed-panel="true">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
