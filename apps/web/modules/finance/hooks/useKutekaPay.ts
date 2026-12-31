'use client';

import { useCallback, useState } from 'react';
import type { KutekaPayCreateIntentInput } from '@kuteka/validation';
import {
  capture,
  cancel,
  createAndSettle,
  createIntent,
  status,
  type KutekaPayIntentResult,
} from '../services/kuteka-pay-client';
import { listFeatureFlags } from '@/modules/monetization/services/monetization-client';
import { openingAllows } from '@/modules/kocc/lib/opening-settings';

async function paymentsGate(): Promise<{ ok: true } | { ok: false; message: string }> {
  const listed = await listFeatureFlags();
  const stored = listed.ok && listed.data.some((row) => row.code === 'payments_open');
  if (!stored) return { ok: true };
  return openingAllows('payments_open');
}

/**
 * useKutekaPay — hook partilhado para qualquer módulo iniciar pagamentos via o
 * motor unificado Kuteka Pay. Encapsula estado de ocupado/erro e reexpõe as
 * operações do cliente. Nenhum módulo fala com SDKs de gateway directamente.
 */
export function useKutekaPay() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastIntent, setLastIntent] = useState<KutekaPayIntentResult | null>(null);

  const start = useCallback(async (input: KutekaPayCreateIntentInput) => {
    const gate = await paymentsGate();
    if (!gate.ok) {
      setError(gate.message);
      return gate;
    }
    setBusy(true);
    setError(null);
    const res = await createIntent(input);
    setBusy(false);
    if (!res.ok) {
      setError(res.message);
      return res;
    }
    setLastIntent(res.data);
    return res;
  }, []);

  const settle = useCallback(async (input: KutekaPayCreateIntentInput) => {
    const gate = await paymentsGate();
    if (!gate.ok) {
      setError(gate.message);
      return gate;
    }
    setBusy(true);
    setError(null);
    const res = await createAndSettle(input);
    setBusy(false);
    if (!res.ok) setError(res.message);
    return res;
  }, []);

  return { busy, error, lastIntent, start, settle, capture, cancel, status, setError };
}
