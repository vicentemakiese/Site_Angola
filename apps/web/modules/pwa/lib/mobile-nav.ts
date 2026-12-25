import type { ShellNavItem } from '@/modules/shell/nav';

const PREFERRED_IDS = [
  'home',
  'explorar',
  'patrimonios',
  'parceiro',
  'mensagens',
  'fundador',
  'super',
  'admin',
  'agente',
  'servicos',
] as const;

export function mobilePrimaryNavItems(items: readonly ShellNavItem[], limit = 4): ShellNavItem[] {
  const active = items.filter((item) => item.status === 'active' && item.href);
  const picked: ShellNavItem[] = [];
  for (const id of PREFERRED_IDS) {
    const match = active.find((item) => item.id === id);
    if (match) picked.push(match);
    if (picked.length >= limit) return picked;
  }
  for (const item of active) {
    if (!picked.some((existing) => existing.id === item.id)) picked.push(item);
    if (picked.length >= limit) break;
  }
  return picked;
}
