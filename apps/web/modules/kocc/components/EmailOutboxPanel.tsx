'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@kuteka/ui';
import { PanelSection } from '@/modules/finance/components/super/shared';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import { listEmailOutbox, type EmailOutboxRow } from '../services/ops-completion-client';

export function EmailOutboxPanel() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<EmailOutboxRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await listEmailOutbox();
    if (result.ok) {
      setRows(result.data);
      setError(null);
    } else {
      setError(result.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PanelSection
      title="Fila de emails transaccionais"
      description="Os modelos de pagamento, KYC, contratos e incidentes ficam em fila. A confirmação de conta e a recuperação de password continuam no Auth + SMTP Resend. O worker scripts/process-email-outbox.mjs entrega a fila quando 0053 e as credenciais existirem."
    >
      {error ? <p className="text-sm text-amber-800">{error}</p> : null}
      <SoftListSlot pending={loading}>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-600">A fila está vazia.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {rows.map((row) => (
              <li key={row.id} className="py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900">{row.subject}</span>
                  <Badge>{row.status}</Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {row.to_email} · {row.template_code}
                </p>
              </li>
            ))}
          </ul>
        )}
      </SoftListSlot>
    </PanelSection>
  );
}
