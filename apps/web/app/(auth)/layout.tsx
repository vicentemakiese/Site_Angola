import type { ReactNode } from 'react';
import { LocaleProvider } from '@/modules/i18n/LocaleProvider';
import { AuthShell } from '@/modules/authentication/components/AuthShell';
import { KaiDesk } from '@/modules/ops/components/KaiDesk';

/**
 * Auth route group — LocaleProvider so titles/forms follow the selected language.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      {children}
      <KaiDesk />
    </LocaleProvider>
  );
}

export { AuthShell };
