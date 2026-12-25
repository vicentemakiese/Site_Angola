'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Button } from '@kuteka/ui';
import {
  Feedback,
  PanelSection,
  selectClass,
  textareaClass,
  useFeedback,
} from '@/modules/finance/components/super/shared';
import { SoftListSlot } from '@/modules/shell/components/SoftListSlot';
import { DELEGABLE_PERMISSION_CODES, canGrantPermission, permissionLabel } from '../lib/delegation';
import {
  grantPermission,
  listPermissionGrants,
  revokePermission,
  revokeRole,
  type PermissionGrantRow,
} from '../services/delegation-client';
import {
  getIdentity,
  listDirectory,
  type InstitutionalDirectoryRow,
  type InstitutionalIdentity,
} from '../services/institutional-client';

const REVOCABLE_ROLES = [
  'co_founder',
  'super_administrator',
  'administrator',
  'supervisor',
  'auditor',
  'founder',
] as const;

export function DelegationPanel({ canManage }: { canManage: boolean }) {
  const { error, setError, message, setMessage, busy, setBusy } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [identity, setIdentity] = useState<InstitutionalIdentity | null>(null);
  const [directory, setDirectory] = useState<InstitutionalDirectoryRow[]>([]);
  const [grants, setGrants] = useState<PermissionGrantRow[]>([]);
  const [userId, setUserId] = useState('');
  const [permission, setPermission] = useState<string>('incidents.manage');
  const [roleCode, setRoleCode] = useState<string>('administrator');
  const [reason, setReason] = useState('');

  const actorIsOwner = Boolean(identity?.isOwner);
  const actorIsFounderRole = Boolean(identity?.roles?.includes('founder') || identity?.isOwner);

  const load = useCallback(async () => {
    setLoading(true);
    const [idRes, dirRes, grantRes] = await Promise.all([
      getIdentity(),
      listDirectory(),
      listPermissionGrants(),
    ]);
    if (idRes.ok) setIdentity(idRes.data);
    if (dirRes.ok) {
      setDirectory(dirRes.data);
      setUserId((prev) => prev || dirRes.data[0]?.user_id || '');
    }
    if (grantRes.ok) setGrants(grantRes.data);
    else setError(grantRes.message);
    setLoading(false);
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  const grantable = useMemo(
    () =>
      DELEGABLE_PERMISSION_CODES.filter((code) =>
        canGrantPermission({
          actorIsOwner,
          actorIsFounderRole,
          permissionCode: code,
        }),
      ),
    [actorIsFounderRole, actorIsOwner],
  );

  const activeGrants = grants.filter((g) => !g.revoked_at);

  async function onGrant(event: FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    if (reason.trim().length < 3) {
      setError('Indique um motivo (mín. 3 caracteres).');
      return;
    }
    setBusy('grant');
    const result = await grantPermission({
      userId,
      permissionCode: permission,
      reason: reason.trim(),
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage('Permissão atribuída e registada no Audit Trail.');
    setReason('');
    await load();
  }

  async function onRevokeGrant(row: PermissionGrantRow) {
    if (!canManage) return;
    const motive = reason.trim() || 'Revogação pelo Founder';
    setBusy(`revoke-${row.id}`);
    const result = await revokePermission({
      userId: row.user_id,
      permissionCode: row.permission_code,
      reason: motive,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage('Permissão retirada. A autorização ficou no histórico.');
    await load();
  }

  async function onRevokeRole(event: FormEvent) {
    event.preventDefault();
    if (!canManage) return;
    if (reason.trim().length < 3) {
      setError('Indique um motivo (mín. 3 caracteres).');
      return;
    }
    setBusy('revoke-role');
    const result = await revokeRole({ userId, roleCode, reason: reason.trim() });
    setBusy(null);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMessage('Papel retirado e registado no Audit Trail.');
    setReason('');
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Feedback error={error} message={message} />
      <PanelSection
        title="Delegação granular"
        description="O Founder atribui e retira permissões específicas. Co-Founder e Super Admin não recebem poderes financeiros automaticamente. Pagamentos reais continuam desligados."
      >
        <p className="text-sm text-slate-700">
          Autorizações financeiras (`finance.manage`, `payments.manage`) só o Founder Owner pode
          conceder. Cada concessão e revogação fica no Audit Trail.
        </p>
      </PanelSection>

      <SoftListSlot pending={loading}>
        <PanelSection title="Atribuir permissão">
          <form className="flex flex-col gap-3 sm:max-w-lg" onSubmit={(e) => void onGrant(e)}>
            <label className="text-sm font-medium text-slate-800">
              Pessoa
              <select
                className={`${selectClass} mt-1`}
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                disabled={!canManage || !!busy}
              >
                {directory.map((row) => (
                  <option key={row.user_id} value={row.user_id}>
                    {row.email ?? row.user_id}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-800">
              Permissão
              <select
                className={`${selectClass} mt-1`}
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                disabled={!canManage || !!busy}
              >
                {grantable.map((code) => (
                  <option key={code} value={code}>
                    {permissionLabel(code)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-800">
              Motivo
              <textarea
                className={`${textareaClass} mt-1`}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                disabled={!canManage || !!busy}
              />
            </label>
            <Button type="submit" disabled={!canManage || !!busy} loading={busy === 'grant'}>
              Atribuir permissão
            </Button>
          </form>
        </PanelSection>

        <PanelSection title="Autorizações activas">
          {activeGrants.length === 0 ? (
            <p className="text-sm text-slate-600">Ainda não há permissões delegadas.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {activeGrants.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {permissionLabel(row.permission_code)}
                    </p>
                    <p className="font-mono text-xs text-slate-500">{row.user_id}</p>
                    <p className="text-xs text-slate-600">{row.reason}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!canManage || !!busy}
                    onClick={() => void onRevokeGrant(row)}
                  >
                    Retirar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </PanelSection>

        <PanelSection title="Retirar papel institucional">
          <form className="flex flex-col gap-3 sm:max-w-lg" onSubmit={(e) => void onRevokeRole(e)}>
            <label className="text-sm font-medium text-slate-800">
              Papel
              <select
                className={`${selectClass} mt-1`}
                value={roleCode}
                onChange={(e) => setRoleCode(e.target.value)}
                disabled={!canManage || !!busy}
              >
                {REVOCABLE_ROLES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" disabled={!canManage || !!busy} loading={busy === 'revoke-role'}>
              Retirar papel
            </Button>
          </form>
        </PanelSection>

        <PanelSection title="Histórico de autorizações">
          {grants.length === 0 ? (
            <p className="text-sm text-slate-600">Sem registos.</p>
          ) : (
            <ul className="divide-y divide-slate-200 text-sm">
              {grants.slice(0, 30).map((row) => (
                <li key={`hist-${row.id}`} className="py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={row.revoked_at ? 'default' : 'success'}>
                      {row.revoked_at ? 'Revogada' : 'Activa'}
                    </Badge>
                    <span>{permissionLabel(row.permission_code)}</span>
                  </div>
                  <p className="font-mono text-xs text-slate-500">{row.user_id}</p>
                </li>
              ))}
            </ul>
          )}
        </PanelSection>
      </SoftListSlot>
    </div>
  );
}
