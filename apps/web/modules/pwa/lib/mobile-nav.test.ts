import { describe, expect, it } from 'vitest';
import type { ShellNavItem } from '@/modules/shell/nav';
import { mobilePrimaryNavItems } from './mobile-nav';

const items: ShellNavItem[] = [
  { id: 'home', labelKey: 'home', href: '/app', status: 'active', group: 'geral' },
  {
    id: 'mensagens',
    labelKey: 'mensagens',
    href: '/app/mensagens',
    status: 'active',
    group: 'geral',
  },
  {
    id: 'explorar',
    labelKey: 'explorar',
    href: '/app/habitacao/explorar',
    status: 'active',
    group: 'cliente',
  },
  {
    id: 'parceiro',
    labelKey: 'parceiro',
    href: '/app/parceiro',
    status: 'active',
    group: 'parceiro',
  },
  { id: 'conta', labelKey: 'conta', href: '/app/conta', status: 'active', group: 'geral' },
];

describe('mobile primary nav', () => {
  it('keeps the first four preferred destinations', () => {
    expect(mobilePrimaryNavItems(items).map((item) => item.id)).toEqual([
      'home',
      'explorar',
      'parceiro',
      'mensagens',
    ]);
  });
});
