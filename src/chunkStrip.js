export const MAX_SEGMENTS = 60;

export function groupSize(count, max = MAX_SEGMENTS) {
  if (!Number.isFinite(count)) return 1;
  if (!Number.isFinite(max) || max <= 0) return 1;
  return Math.max(1, Math.ceil(count / max));
}

function groupState(states) {
  if (states.includes('failed')) return 'failed';
  if (states.includes('playing')) return 'playing';
  if (states.includes('generating')) return 'generating';
  if (states.every((s) => s === 'queued')) return 'queued';
  if (states.includes('queued')) return 'partial';
  if (states.every((s) => s === 'played')) return 'played';
  return 'ready';
}

export function buildStrip({ statuses, playingIndex, max } = {}) {
  if (!Array.isArray(statuses)) return [];
  const size = groupSize(statuses.length, max);
  const playing = Number.isInteger(playingIndex) ? playingIndex : -1;
  const out = [];
  for (let from = 0; from < statuses.length; from += size) {
    const to = Math.min(from + size - 1, statuses.length - 1);
    const states = [];
    for (let i = from; i <= to; i += 1) {
      let state = statuses[i];
      if (i === playing && state !== 'generating') state = 'playing';
      else if (state === 'ready' && i < playing) state = 'played';
      states.push(state);
    }
    out.push({ from, to, count: to - from + 1, state: groupState(states) });
  }
  return out;
}

export function labelMode(count) {
  if (!Number.isFinite(count)) return 'none';
  if (count >= 1 && count <= 10) return 'part';
  if (count >= 11 && count <= 40) return 'number';
  return 'none';
}

export function labelFor(segment, mode) {
  if (mode === 'part') return 'Part ' + (segment.from + 1);
  if (mode === 'number') return String(segment.from + 1);
  return '';
}