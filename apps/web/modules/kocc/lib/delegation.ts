export const FINANCIAL_PERMISSION_CODES = [
  'finance.manage',
  'payments.manage',
  'rewards.configure',
] as const;

export const DELEGABLE_PERMISSION_CODES = [
  'finance.read',
  'finance.manage',
  'payments.manage',
  'audit.read',
  'admin.panel',
  'properties.review',
  'moderation.manage',
  'incidents.manage',
  'rewards.configure',
  'trust.manage',
  'agent.operate',
] as const;

export type DelegablePermissionCode = (typeof DELEGABLE_PERMISSION_CODES)[number];

export function isFinancialPermission(code: string): boolean {
  return (FINANCIAL_PERMISSION_CODES as readonly string[]).includes(code);
}

export function canGrantPermission(input: {
  actorIsOwner: boolean;
  actorIsFounderRole: boolean;
  permissionCode: string;
}): boolean {
  if (input.actorIsOwner) return true;
  if (!input.actorIsFounderRole) return false;
  if (isFinancialPermission(input.permissionCode)) return false;
  if (input.permissionCode === 'founder.manage') return false;
  return (DELEGABLE_PERMISSION_CODES as readonly string[]).includes(input.permissionCode);
}

export function permissionLabel(code: string): string {
  const labels: Record<string, string> = {
    'finance.read': 'Consultar financeiro',
    'finance.manage': 'Gerir financeiro',
    'payments.manage': 'Gerir pagamentos',
    'audit.read': 'Ler auditoria',
    'admin.panel': 'Painel Admin',
    'properties.review': 'Rever publicações',
    'moderation.manage': 'Moderação',
    'incidents.manage': 'Gerir incidentes',
    'rewards.configure': 'Configurar recompensas',
    'trust.manage': 'Confiança',
    'agent.operate': 'Operar como agente',
    'founder.manage': 'Governação Founder',
  };
  return labels[code] ?? code;
}
