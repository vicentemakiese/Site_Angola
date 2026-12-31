import type { ReactNode } from 'react';
import { KaiDesk } from '@/modules/ops/components/KaiDesk';

/** Marketing route group — Landing and future public pages. */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <KaiDesk />
    </>
  );
}
