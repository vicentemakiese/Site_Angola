'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge, Button } from '@kuteka/ui';
import {
  Feedback,
  PanelSection,
  textareaClass,
  useFeedback,
} from '@/modules/finance/components/super/shared';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import {
  configureRewardProgram,
  listRewardPrograms,
  type RewardProgramRow,
} from '../services/ops-completion-client';

export function RewardsConfigPanel({ canManage }: { canManage: boolean }) {
  const { error, setError, message, setMessage, busy, setBusy } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<RewardProgramRow[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const result = await listRewardPrograms();
    if (result.ok) {
      setRows(result.data);
      setSelected((prev) => prev || result.data[0]?.code || '');
    } else {
      setError(result.message);
    }
    setLoading(false);
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    const current = rows.find((row) => row.code === selected);
    if (!current) return;
    if (reason.trim().length < 3) {
      setError('Indique um motivo (mín. 3 caracteres).');
      return;
    }
    setBusy('save');
    const result = await configureRewardProgram({
      code: current.code,
      label: current.label,
      description: notes.trim() || current.description || '',
      config: { notes: notes.trim() },
      reason: reason.trim(),
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage('Configuração guardada. O programa permanece desligado.');
    setReason('');
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Feedback error={error} message={message} />
      <PanelSection
        title="Recompensas configuráveis"
        description="O Founder pode preparar regras. Nenhum programa fica activo e não há percentagens pré-definidas."
      >
        <SoftListSlot pending={loading}>
          <ul className="mb-4 divide-y divide-slate-200">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2 py-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">{row.label}</p>
                  <p className="text-xs text-slate-600">{row.description}</p>
                </div>
                <Badge variant={row.enabled ? 'success' : 'warning'}>
                  {row.enabled ? 'Activo' : 'Desligado'}
                </Badge>
              </li>
            ))}
          </ul>
          <form className="flex flex-col gap-3 sm:max-w-lg" onSubmit={(e) => void onSave(e)}>
            <label className="text-sm font-medium text-slate-800">
              Programa
              <select
                className="mt-1 w-full rounded-kuteka border border-slate-300 px-3 py-2 text-sm"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {rows.map((row) => (
                  <option key={row.code} value={row.code}>
                    {row.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-800">
              Notas de configuração (sem valores inventados)
              <textarea
                className={`${textareaClass} mt-1`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                disabled={!canManage}
              />
            </label>
            <label className="text-sm font-medium text-slate-800">
              Motivo
              <textarea
                className={`${textareaClass} mt-1`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                disabled={!canManage}
              />
            </label>
            <Button type="submit" disabled={!canManage || !!busy} loading={busy === 'save'}>
              Guardar configuração
            </Button>
          </form>
        </SoftListSlot>
      </PanelSection>
    </div>
  );
}
