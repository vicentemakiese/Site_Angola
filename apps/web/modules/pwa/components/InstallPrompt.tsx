'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@kuteka/ui';
import { useLocale } from '@/modules/i18n/LocaleProvider';
import { getShellCopy } from '@/modules/shell/content';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function InstallPrompt() {
  const { locale } = useLocale();
  const copy = getShellCopy(locale).pwa;
  const pathname = usePathname();
  const inAppShell = Boolean(pathname?.startsWith('/app'));
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (isStandalone()) return;
    if (window.localStorage.getItem('kuteka-pwa-install-dismissed') === '1') return;

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      setHidden(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    if (isIos()) {
      setIosHint(true);
      setHidden(false);
    }

    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-x-3 z-50 rounded-kuteka border border-[#f0a91f]/40 bg-[#08263f] p-3 text-sm text-white shadow-lg md:left-auto md:right-4 md:w-80 ${
        inAppShell ? 'bottom-20 md:bottom-4' : 'top-3 md:top-4'
      }`}
    >
      <p className="font-semibold">{copy.installTitle}</p>
      <p className="mt-1 text-xs text-slate-200">{iosHint ? copy.iosHint : copy.installBody}</p>
      <div className="mt-3 flex gap-2">
        {deferred ? (
          <Button
            size="sm"
            onClick={() => {
              void deferred.prompt().then(() => {
                setDeferred(null);
                setHidden(true);
              });
            }}
          >
            {copy.installAction}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          className="text-white hover:bg-white/10"
          onClick={() => {
            window.localStorage.setItem('kuteka-pwa-install-dismissed', '1');
            setHidden(true);
          }}
        >
          {copy.dismiss}
        </Button>
      </div>
    </div>
  );
}
