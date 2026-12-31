import { describe, expect, it } from 'vitest';
import { filterBetaInboxRows, summarizeBetaInbox } from './beta-feedback-inbox';

describe('filterBetaInboxRows', () => {
  const rows = [
    { id: '1', kind: 'bug', status: 'received' },
    { id: '2', kind: 'feedback', status: 'em_analise' },
    { id: '3', kind: 'bug', status: 'resolvido' },
    { id: '4', kind: 'avaliacao', status: 'classificado' },
    { id: '5', kind: 'reclamacao', status: 'duplicado' },
    { id: '6', kind: 'feedback', status: 'received', page_context: { category: 'ux' } },
    { id: '7', kind: 'feedback', status: 'received', page_context: { category: 'pedido' } },
  ];

  it('returns all for filter=all', () => {
    expect(filterBetaInboxRows(rows, 'all')).toHaveLength(7);
  });

  it('filters bugs and feedback', () => {
    expect(filterBetaInboxRows(rows, 'bug').map((r) => r.id)).toEqual(['1', '3']);
    expect(filterBetaInboxRows(rows, 'feedback').map((r) => r.id)).toEqual(['2', '6', '7']);
  });

  it('filters expanded kinds and open/closed status groups', () => {
    expect(filterBetaInboxRows(rows, 'avaliacao').map((r) => r.id)).toEqual(['4']);
    expect(filterBetaInboxRows(rows, 'reclamacao').map((r) => r.id)).toEqual(['5']);
    expect(filterBetaInboxRows(rows, 'open').map((r) => r.id)).toEqual(['1', '2', '4', '6', '7']);
    expect(filterBetaInboxRows(rows, 'resolvido').map((r) => r.id)).toEqual(['3', '5']);
  });

  it('filters the six Founder categories and open technical queue', () => {
    expect(filterBetaInboxRows(rows, 'tecnico').map((r) => r.id)).toEqual(['1', '3']);
    expect(filterBetaInboxRows(rows, 'ux').map((r) => r.id)).toEqual(['6']);
    expect(filterBetaInboxRows(rows, 'sugestao').map((r) => r.id)).toEqual(['2']);
    expect(filterBetaInboxRows(rows, 'pedido').map((r) => r.id)).toEqual(['7']);
    expect(filterBetaInboxRows(rows, 'tecnico_aberto').map((r) => r.id)).toEqual(['1']);
  });

  it('summarizes totals the current inbox can support', () => {
    expect(summarizeBetaInbox(rows)).toEqual({
      total: 7,
      open: 5,
      closed: 2,
      byCategory: {
        tecnico: 2,
        ux: 1,
        sugestao: 1,
        reclamacao: 1,
        avaliacao: 1,
        pedido: 1,
      },
    });
  });
});
