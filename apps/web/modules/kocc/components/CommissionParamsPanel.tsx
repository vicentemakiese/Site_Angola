'use client';

import { useEffect, useState } from 'react';
import { listCommissionParams, type CommissionParamRow } from '../services/institutional-client';

export function CommissionParamsPanel() {
  const [rows, setRows] = useState<CommissionParamRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const result = await listCommissionParams();
      if (cancelled) return;
      if (!result.ok) {
        setError(result.message);
        setRows([]);
      } else {
        setError(null);
        setRows(result.data);
      }
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="kuteka-detail-panel flex flex-col gap-3 p-5">
      <h2 className="text-sm font-semibold text-slate-900">Parâmetros Via A</h2>
      <p className="text-sm text-slate-700">
        Consulta dos parâmetros em `platform_commission_params`. A escrita permanece reservada ao
        Founder/Owner. Esta vista não altera taxas.
      </p>
      {loading ? <p className="text-sm text-slate-500">A carregar…</p> : null}
      {error ? <p className="text-sm text-amber-900">{error}</p> : null}
      {!loading && !error && rows.length === 0 ? (
        <p className="text-sm text-slate-600">Sem parâmetros visíveis neste ambiente.</p>
      ) : null}
      {rows.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.code}
              className="rounded-kuteka border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <p className="font-medium text-slate-900">{row.label}</p>
              <p className="text-slate-700">
                {row.valueNumeric}
                {row.unit === 'percent' ? '%' : ` ${row.unit}`}
              </p>
              {row.notes ? <p className="mt-1 text-xs text-slate-500">{row.notes}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
