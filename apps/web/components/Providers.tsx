'use client';

import { ThemeProvider, ToastProviderStub } from '@kuteka/ui';
import type { ReactNode } from 'react';
import { LocaleProvider } from '@/modules/i18n/LocaleProvider';
import { InstallPrompt } from '@/modules/pwa/components/InstallPrompt';
import { PwaRegister } from '@/modules/pwa/components/PwaRegister';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <ToastProviderStub>
          <PwaRegister />
          {children}
          <InstallPrompt />
        </ToastProviderStub>
      </LocaleProvider>
    </ThemeProvider>
  );
}
