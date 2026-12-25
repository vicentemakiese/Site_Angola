'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge, Button } from '@kuteka/ui';
import {
  Feedback,
  PanelSection,
  selectClass,
  textareaClass,
  useFeedback,
} from '@/modules/finance/components/super/shared';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import {
  createOperationalIncident,
  listOperationalIncidents,
  updateOperationalIncident,
  type IncidentCategory,
  type IncidentSeverity,
  type IncidentStatus,
  type OperationalIncident,
} from '../services/incident-client';

const SEVERITIES: IncidentSeverity[] = ['low', 'medium', 'high', 'critical'];
const CATEGORIES: IncidentCategory[] = [
  'operations',
  'security',
  'payments',
  'trust',
  'availability',
  'other',
];
const STATUSES: IncidentStatus[] = ['open', 'acknowledged', 'mitigating', 'resolved', 'closed'];

export function IncidentPanel({ canManage }: { canManage: boolean }) {
  const { error, setError, message, setMessage, busy, setBusy } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<OperationalIncident[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [category, setCategory] = useState<IncidentCategory>('operations');

  const load = useCallback(async () => {
    setLoading(true);
    const result = await listOperationalIncidents();
    if (result.ok) setRows(result.data);
    else setError(result.message);
    setLoading(false);
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    setBusy('create');
    const result = await createOperationalIncident({
      title: title.trim(),
      description: description.trim(),
      severity,
      category,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setTitle('');
    setDescription('');
    setMessage('Incidente registado.');
    await load();
  }

  async function onStatus(row: OperationalIncident, status: IncidentStatus) {
    if (!canManage) return;
    setBusy(row.id);
    const result = await updateOperationalIncident({
      id: row.id,
      status,
      resolution:
        status === 'resolved' || status === 'closed' ? 'Encerrado na operação' : undefined,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Feedback error={error} message={message} />
      <PanelSection
        title="Gestão de incidentes"
        description="Registo operacional com gravidade, estado e rasto de auditoria. Não substitui a manutenção do imóvel nem a Assistência 24h."
      >
        <form className="flex flex-col gap-3 sm:max-w-lg" onSubmit={(e) => void onCreate(e)}>
          <label className="text-sm font-medium text-slate-800">
            Título
            <input
              className="mt-1 w-full rounded-kuteka border border-slate-300 px-3 py-2 text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canManage || !!busy}
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Descrição
            <textarea
              className={`${textareaClass} mt-1`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              disabled={!canManage || !!busy}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-800">
              Gravidade
              <select
                className={`${selectClass} mt-1`}
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
              >
                {SEVERITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-800">
              Categoria
              <select
                className={`${selectClass} mt-1`}
                value={category}
                onChange={(e) => setCategory(e.target.value as IncidentCategory)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Button type="submit" disabled={!canManage || !!busy} loading={busy === 'create'}>
            Registar incidente
          </Button>
        </form>
      </PanelSection>

      <SoftListSlot pending={loading}>
        <PanelSection title="Incidentes recentes">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-600">Sem incidentes registados.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-col gap-2 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-900">{row.title}</p>
                    <Badge variant={row.severity === 'critical' ? 'danger' : 'warning'}>
                      {row.severity}
                    </Badge>
                    <Badge>{row.status}</Badge>
                  </div>
                  <p className="text-sm text-slate-700">{row.description}</p>
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      {STATUSES.filter((status) => status !== row.status).map((status) => (
                        <Button
                          key={status}
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={!!busy}
                          onClick={() => void onStatus(row, status)}
                        >
                          {status}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </PanelSection>
      </SoftListSlot>
    </div>
  );
}
