import { describe, expect, it } from 'vitest';
import {
  canTransitionBetaFeedbackStatus,
  isBetaFeedbackStatus,
  isIntendedBetaFeedbackStatus,
  isValidBetaFeedbackKindExpanded,
  sanitizeBetaPageContext,
  betaFeedbackStatusLabel,
  statusRequiresJustification,
} from './beta-feedback-status';

describe('beta feedback status workflow', () => {
  it('accepts live Doc3 statuses and intended extras only in the intended list', () => {
    expect(isBetaFeedbackStatus('received')).toBe(true);
    expect(isBetaFeedbackStatus('nao_reproduzivel')).toBe(true);
    expect(isBetaFeedbackStatus('aceite')).toBe(false);
    expect(isBetaFeedbackStatus('rejeitado')).toBe(false);
    expect(isIntendedBetaFeedbackStatus('aceite')).toBe(true);
    expect(isIntendedBetaFeedbackStatus('validado')).toBe(true);
    expect(isIntendedBetaFeedbackStatus('fechado')).toBe(true);
    expect(isIntendedBetaFeedbackStatus('rejeitado')).toBe(true);
    expect(isBetaFeedbackStatus('closed')).toBe(false);
  });

  it('expands kinds safely', () => {
    expect(isValidBetaFeedbackKindExpanded('feedback')).toBe(true);
    expect(isValidBetaFeedbackKindExpanded('avaliacao')).toBe(true);
    expect(isValidBetaFeedbackKindExpanded('reclamacao')).toBe(true);
    expect(isValidBetaFeedbackKindExpanded('ticket')).toBe(false);
    expect(isValidBetaFeedbackKindExpanded('ux')).toBe(false);
  });

  it('allows reopen from terminal to em_analise', () => {
    expect(canTransitionBetaFeedbackStatus('resolvido', 'em_analise')).toBe(true);
    expect(canTransitionBetaFeedbackStatus('resolvido', 'em_desenvolvimento')).toBe(false);
    expect(canTransitionBetaFeedbackStatus('received', 'em_analise')).toBe(true);
    expect(canTransitionBetaFeedbackStatus('rejeitado', 'em_analise')).toBe(true);
  });

  it('labels statuses in the Founder lifecycle', () => {
    expect(betaFeedbackStatusLabel('received')).toBe('NOVO');
    expect(betaFeedbackStatusLabel('em_desenvolvimento')).toBe('EM DESENVOLVIMENTO');
    expect(betaFeedbackStatusLabel('rejeitado')).toBe('REJEITADO');
    expect(statusRequiresJustification('rejeitado')).toBe(true);
    expect(statusRequiresJustification('resolvido')).toBe(false);
  });

  it('strips screenshot and secret keys from page_context', () => {
    expect(
      sanitizeBetaPageContext({
        locale: 'pt',
        screenshot: 'data:image/png;base64,xxx',
        password: 'nope',
        token: 'abc',
        route: '/app/ajuda',
        category: 'ux',
      }),
    ).toEqual({ locale: 'pt', route: '/app/ajuda', category: 'ux' });
  });
});
