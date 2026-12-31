import { describe, expect, it } from 'vitest';
import {
  categoryFromKindAndContext,
  liveKindForCategory,
  categoriesForKinds,
} from './beta-feedback-categories';

describe('beta feedback categories', () => {
  it('maps six categories onto live kinds the current RPC accepts', () => {
    expect(liveKindForCategory('tecnico')).toBe('bug');
    expect(liveKindForCategory('ux')).toBe('feedback');
    expect(liveKindForCategory('sugestao')).toBe('feedback');
    expect(liveKindForCategory('reclamacao')).toBe('reclamacao');
    expect(liveKindForCategory('avaliacao')).toBe('avaliacao');
    expect(liveKindForCategory('pedido')).toBe('feedback');
  });

  it('does not mix complaints with ratings', () => {
    expect(categoryFromKindAndContext('reclamacao')).toBe('reclamacao');
    expect(categoryFromKindAndContext('avaliacao')).toBe('avaliacao');
  });

  it('keeps a complaint-only form on reclamacao', () => {
    expect(categoriesForKinds(['reclamacao'])).toEqual(['reclamacao']);
  });
});
