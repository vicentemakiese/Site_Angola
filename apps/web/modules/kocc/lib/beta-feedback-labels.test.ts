import { describe, expect, it } from 'vitest';
import { betaFeedbackKindLabel } from './beta-feedback-labels';

describe('betaFeedbackKindLabel', () => {
  it('labels known kinds as Founder categories', () => {
    expect(betaFeedbackKindLabel('bug')).toBe('Erro ou problema técnico');
    expect(betaFeedbackKindLabel('feedback')).toBe('Sugestão de melhoria');
    expect(betaFeedbackKindLabel('avaliacao')).toBe('Avaliação da experiência');
    expect(betaFeedbackKindLabel('reclamacao')).toBe('Reclamação');
  });

  it('prefers page_context.category when present', () => {
    expect(betaFeedbackKindLabel('feedback', { category: 'ux' })).toBe(
      'Problema de utilização ou navegação',
    );
    expect(betaFeedbackKindLabel('feedback', { category: 'pedido' })).toBe(
      'Pedido de funcionalidade, produto ou serviço',
    );
  });

  it('passes through unknown kinds', () => {
    expect(betaFeedbackKindLabel('other')).toBe('other');
  });
});
