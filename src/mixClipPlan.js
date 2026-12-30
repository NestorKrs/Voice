// Pure preview/export plan for the four-track Mixer. No DOM, no audio, no
// clock. buildClipPlan calls validatePlacement from mixClips.js for every
// clip and adds no rule of its own; the only math here is the equal-power
// crossfade and the per-clip gain it produces.
//
// A saved mix can still carry lanes 5-6 with clips on them, so the plan reads
// the lane range from the tracks it is given; new clips stay capped at
// TRACK_COUNT by the placement rules the Mixer uses.

import {
  clipEnd,
  mixEnd,
  normalizeClip,
  normalizeTracks,
  TRACK_COUNT,
  validatePlacement,
} from './mixClips.js';

export const CROSSFADE_STEP_SEC = 0.01;

// Equal-power crossfade curves over overlapSec, sampled every stepSec.
// a goes 1 -> 0 and b goes 0 -> 1, both ends included, and a^2 + b^2 = 1
// at every sample. A non-positive overlap or step has no points.
export function crossfadePoints(overlapSec, stepSec) {
  const overlap = Number.isFinite(overlapSec) ? overlapSec : 0;
  const step = Number.isFinite(stepSec) ? stepSec : 0;
  if (!(overlap > 0) || !(step > 0)) return { a: [], b: [] };
  const count = Math.max(1, Math.round(overlap / step));
  const a = [];
  const b = [];
  for (let i = 0; i <= count; i += 1) {
    if (i === 0) {
      a.push(1);
      b.push(0);
    } else if (i === count) {
      a.push(0);
      b.push(1);
    } else {
      const t = i / count;
      a.push(Math.cos((t * Math.PI) / 2));
      b.push(Math.sin((t * Math.PI) / 2));
    }
  }
  return { a, b };
}

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function curveFor(overlap, earlier) {
  const points = crossfadePoints(overlap, CROSSFADE_STEP_SEC);
  return earlier ? points.a : points.b;
}

// One plan for preview and export: per clip the start, end, effective fades
// (a crossfade replaces the fade it touches inside the overlap), the
// crossfade regions with this clip's curve, duck, loop, clip gain, track
// volume (0 when muted) and the effective gain, plus the mix length.
// Clips that fail validatePlacement are listed in rejections and left out.
export function buildClipPlan({ items, tracks, voiceLength, mixDurationSec } = {}) {
  const clips = (Array.isArray(items) ? items : []).map(normalizeClip);
  // A saved mix can still hold lanes 5-6; the plan renders them when the
  // tracks it is given carry them. New clips stay capped at TRACK_COUNT by the
  // placement rules the Mixer uses.
  const trackEntries = Array.isArray(tracks) ? tracks : [];
  const maxTrack = trackEntries.reduce((max, entry) => Math.max(max, entry && Number.isInteger(entry.track) ? entry.track : 0), TRACK_COUNT);
  const trackList = normalizeTracks(tracks, maxTrack);
  const mix = Number.isFinite(mixDurationSec) ? mixDurationSec : mixEnd(clips, voiceLength);
  const volumes = new Map(trackList.map((track) => [track.track, track]));
  const rejections = [];
  const planned = [];

  for (const clip of clips) {
    const check = validatePlacement(clips, clip, mix, maxTrack);
    if (!check.ok) {
      rejections.push({ id: clip.id, reason: check.reason });
      continue;
    }
    const track = volumes.get(clip.track) || { track: clip.track, volume: 1, mute: false };
    const start = Math.max(0, finiteOr(clip.offsetSec, 0));
    const end = clipEnd(clip, mix);
    const crossfades = [];
    let fadeIn = clip.fadeInSec;
    let fadeOut = clip.fadeOutSec;

    for (const other of clips) {
      if (!other || other.id === clip.id || other.track !== clip.track) continue;
      const otherStart = Math.max(0, finiteOr(other.offsetSec, 0));
      const otherEnd = clipEnd(other, mix);
      const overlapStart = Math.max(start, otherStart);
      const overlapEnd = Math.min(end, otherEnd);
      if (overlapEnd <= overlapStart) continue;
      const overlap = Math.round((overlapEnd - overlapStart) * 1000) / 1000;
      if (overlap <= 0) continue;
      const thisEarlier = start < otherStart;
      crossfades.push({
        startSec: overlapStart,
        endSec: overlapEnd,
        curve: curveFor(overlap, thisEarlier),
      });
      if (thisEarlier && Math.abs(overlapEnd - end) < 1e-9) fadeOut = 0;
      if (!thisEarlier && Math.abs(overlapStart - start) < 1e-9) fadeIn = 0;
    }

    crossfades.sort((a, b) => a.startSec - b.startSec);
    planned.push({
      id: clip.id,
      track: clip.track,
      startSec: start,
      endSec: end,
      fadeInSec: fadeIn,
      fadeOutSec: fadeOut,
      crossfades,
      duck: clip.duck,
      loop: clip.loop,
      gain: clip.gain,
      trackVolume: track.mute ? 0 : track.volume,
      effectiveGain: clip.gain * (track.mute ? 0 : track.volume),
    });
  }

  planned.sort((a, b) => (a.startSec - b.startSec) || (a.track - b.track) || a.id.localeCompare(b.id));
  return { items: planned, durationSec: mix, rejections };
}