import { describe, expect, it } from 'vitest';
import { canGrantPermission, isFinancialPermission } from './delegation';

describe('founder delegation', () => {
  it('treats payment and finance write as financial', () => {
    expect(isFinancialPermission('payments.manage')).toBe(true);
    expect(isFinancialPermission('finance.manage')).toBe(true);
    expect(isFinancialPermission('audit.read')).toBe(false);
  });

  it('lets only the Owner grant financial permissions', () => {
    expect(
      canGrantPermission({
        actorIsOwner: true,
        actorIsFounderRole: true,
        permissionCode: 'payments.manage',
      }),
    ).toBe(true);
    expect(
      canGrantPermission({
        actorIsOwner: false,
        actorIsFounderRole: true,
        permissionCode: 'payments.manage',
      }),
    ).toBe(false);
    expect(
      canGrantPermission({
        actorIsOwner: false,
        actorIsFounderRole: true,
        permissionCode: 'incidents.manage',
      }),
    ).toBe(true);
    expect(
      canGrantPermission({
        actorIsOwner: false,
        actorIsFounderRole: false,
        permissionCode: 'incidents.manage',
      }),
    ).toBe(false);
  });
});
