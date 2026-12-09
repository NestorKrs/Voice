// Pure timeline maths for the Mixer. No React, no DOM, no audio.

export const MAX_MIX_SECONDS = 660;

// mixSeconds returns the timeline length in seconds.
// voiceSec: the voice duration (required, finite). Non-finite or negative counts as 0.
// musicEndSec: the music clip end time (offset + trimmed length, or 0 for looping music via clipEndSec).
// sfxEndsSec: array of effect clip end times (offset + trimmed length, or 0 for looping via clipEndSec).
// Returns min(MAX_MIX_SECONDS, max(voiceSec, musicEndSec, ...sfxEndsSec)) ignoring non-finite values.
// Result is never below the finite voiceSec.
export function mixSeconds({ voiceSec, musicEndSec, sfxEndsSec } = {}) {
  const v = Number.isFinite(voiceSec) && voiceSec >= 0 ? voiceSec : 0;
  const candidates = [v];
  if (Number.isFinite(musicEndSec) && musicEndSec > 0) candidates.push(musicEndSec);
  if (Array.isArray(sfxEndsSec)) {
    for (const s of sfxEndsSec) {
      if (Number.isFinite(s) && s > 0) candidates.push(s);
    }
  }
  const max = Math.max(...candidates);
  return Math.min(MAX_MIX_SECONDS, max);
}

// clipEndSec returns the end time of a clip in the timeline.
// For a non-looping clip: offsetSec + trimmedSec.
// For a looping clip: 0 (loops never extend the timeline).
// Non-finite input gives 0. Negative result gives 0.
// If offsetSec or trimmedSec is non-finite, returns 0.
export function clipEndSec({ offsetSec, trimmedSec, loop } = {}) {
  if (!Number.isFinite(offsetSec) || !Number.isFinite(trimmedSec)) return 0;
  const o = Number.isFinite(offsetSec) ? offsetSec : 0;
  const t = Number.isFinite(trimmedSec) ? trimmedSec : 0;
  if (loop) return 0;
  const end = o + t;
  return end > 0 ? end : 0;
}

// padToSeconds returns a NEW Float32Array of length Math.round(totalSec * rate)
// with samples copied in and zeros after.
// When totalSec * rate is not larger than samples.length, returns a NEW copy of samples unchanged.
// Never shorter, never aliased.
// Non-finite rate or totalSec returns a copy.
// If any input (samples, rate, totalSec) is non-finite, returns a copy of samples.
export function padToSeconds(samples, rate, totalSec) {
  const r = Number.isFinite(rate) ? rate : 0;
  const t = Number.isFinite(totalSec) ? totalSec : 0;
  const targetLen = Math.round(t * r);
  const src = samples instanceof Float32Array ? samples : new Float32Array(samples || []);
  if (!Number.isFinite(rate) || !Number.isFinite(totalSec) || targetLen <= src.length) {
    return new Float32Array(src);
  }
  const out = new Float32Array(targetLen);
  out.set(src);
  return out;
}