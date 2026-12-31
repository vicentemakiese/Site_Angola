/**
 * KAI may group similar feedback later.
 * KAI must not delete feedback, reject complaints, or close critical incidents.
 */
export const KAI_FEEDBACK_FORBIDDEN_ACTIONS = [
  'delete',
  'reject_complaint',
  'close_critical_incident',
] as const;

export function kaiMayMutateBetaFeedback(): false {
  return false;
}

export function kaiMayDeleteBetaFeedback(): false {
  return false;
}

export function kaiMayRejectComplaint(): false {
  return false;
}

export function kaiMayCloseCriticalIncident(): false {
  return false;
}
