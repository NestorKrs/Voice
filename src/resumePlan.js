export const RESUMABLE = ['paused', 'cancelled', 'waiting_reset', 'error'];

export function resumeDecision({ hasScheduler, state } = {}) {
  if (hasScheduler !== true) {
    return { ok: false, message: 'Nothing to resume. Press Narrate.' };
  }
  if (RESUMABLE.includes(state)) return { ok: true };
  return { ok: false, message: 'Nothing to resume.' };
}