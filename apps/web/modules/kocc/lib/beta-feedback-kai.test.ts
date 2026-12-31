import { describe, expect, it } from 'vitest';
import {
  kaiMayCloseCriticalIncident,
  kaiMayDeleteBetaFeedback,
  kaiMayMutateBetaFeedback,
  kaiMayRejectComplaint,
} from './beta-feedback-kai';

describe('KAI feedback boundary', () => {
  it('does not allow KAI to delete, reject or close', () => {
    expect(kaiMayMutateBetaFeedback()).toBe(false);
    expect(kaiMayDeleteBetaFeedback()).toBe(false);
    expect(kaiMayRejectComplaint()).toBe(false);
    expect(kaiMayCloseCriticalIncident()).toBe(false);
  });
});
