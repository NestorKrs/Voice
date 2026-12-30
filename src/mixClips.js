// Pure clip and track rules for the four-track Mixer. No DOM, no audio, no
// clock. One function, validatePlacement, holds every placement rule;
// addClip, updateClip, moveClips and duplicateClips all go through it.
import { MAX_MIX_SECONDS } from './mixTimeline.js';
import { clampTrim, trimmedSeconds } from './mixTrim.js';
export const TRACK_COUNT = 4;
// Saved mixes can still hold clips on lanes 5-6. normalizeClip keeps a loaded
// clip on its lane; the placement rules for new clips use TRACK_COUNT.
export const LEGACY_TRACK_COUNT = 6;
export const MAX_CLIPS = 24;
export const MAX_CLIP_SECONDS = 600;
export const MAX_CLIP_BYTES = 30 * 1024 * 1024;
export const MAX_TOTAL_SECONDS = 900;
export const MAX_OVERLAP_SECONDS = 2;
export const CLIP_NAME_MAX = 80;
export const FADE_STEP = 0.01;
// Reason text; the limits are interpolated once so a limit cannot leave a
// stale number in a message. Missing ids share one sentence.
export const clipLimitReason = () => 'Clip limit reached (' + MAX_CLIPS + ').';
export const clipSecondsReason = (name) => '"' + name + '" is longer than ' + MAX_CLIP_SECONDS + ' s.';
export const clipBytesReason = (name) => '"' + name + '" is larger than ' + (MAX_CLIP_BYTES / 1048576) + ' MB.';
export const totalSecondsReason = (total) => 'Decoded audio would be ' + total + ' s in total, over the ' + MAX_TOTAL_SECONDS + ' s limit. Remove a file to make room.';
export const overlapReason = (track, overlap) => 'Overlap on track ' + track + ' would overlap by ' + overlap + ' s, more than ' + MAX_OVERLAP_SECONDS + ' s.';
export const threeReason = (track) => 'Three clips would overlap on track ' + track + '.';
export const containReason = (clip, other, track) => 'Clip is inside another clip on track ' + track + ': "' + (clip.name || clip.id) + '" is inside "' + (other.name || other.id) + '".';
export const beyondMixReason = (clip, mix) => 'Clip "' + (clip.name || clip.id) + '" would end past the mix end of ' + mix + ' s.';
export const missingReason = () => 'One or more clips are not in the list.';
export const moveDeltaReason = () => 'Move amount is not a number.';
export const updateMissingReason = () => 'Clip not found.';
export const moveMissingReason = missingReason;
export const duplicateMissingReason = missingReason;
export const trackReason = 'Track must be 1 to 4.';
export const noRoomReason = () => 'All 4 tracks are full to the end of the voice.';
const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback);
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const round3 = (value) => Math.round(value * 1000) / 1000;
const roundFade = (value) => Math.round(value / FADE_STEP) * FADE_STEP;
const nonNegative = (value, fallback) => { const n = finiteOr(value, fallback); return Number.isFinite(n) && n > 0 ? n : fallback; };
const clampTrack = (value, maxTrack = LEGACY_TRACK_COUNT) => clamp(Math.round(finiteOr(value, 1)), 1, maxTrack);
// A clip with defaults and clamped ranges; sourceId falls back to id so a
// clip without one still counts as its own source, and duplicateClips copies
// the original sourceId so duplicates share it.
export function normalizeClip(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fullSec = Math.max(0, finiteOr(src.fullSec, 0));
  const trim = clampTrim({ startSec: src.trimStartSec, endSec: src.trimEndSec, totalSec: fullSec });
  const length = trimmedSeconds(trim.startSec, trim.endSec);
  const fadeInSec = Math.min(roundFade(nonNegative(src.fadeInSec, 0)), length);
  const fadeOutSec = Math.min(roundFade(nonNegative(src.fadeOutSec, 0)), length - fadeInSec);
  const id = String(src.id == null ? '' : src.id).trim();
  return {
    id,
    name: String(src.name == null ? '' : src.name).trim().slice(0, CLIP_NAME_MAX),
    sourceId: String(src.sourceId == null ? '' : src.sourceId).trim() || id,
    track: clampTrack(src.track),
    offsetSec: round3(Math.max(0, finiteOr(src.offsetSec, 0))),
    fullSec, trimStartSec: trim.startSec, trimEndSec: trim.endSec,
    gain: clamp(finiteOr(src.gain, 1), 0, 2),
    fadeInSec,
    fadeOutSec,
    loop: Boolean(src.loop),
    duck: Boolean(src.duck),
  };
}
const defaultTrack = (track) => ({ track, volume: 1, mute: false, duck: false, loop: false });
const defaultTracks = (maxTrack = TRACK_COUNT) => Array.from({ length: maxTrack }, (_, index) => defaultTrack(index + 1));
// Always four tracks 1-4; missing ones default, duplicates keep the first.
export function normalizeTracks(raw, maxTrack = TRACK_COUNT) {
  if (!Array.isArray(raw) || raw.length === 0) return defaultTracks(maxTrack);
  const byTrack = new Map();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const track = clampTrack(entry.track, maxTrack);
    if (byTrack.has(track)) continue;
    byTrack.set(track, { track, volume: clamp(finiteOr(entry.volume, 1), 0, 1.5), mute: Boolean(entry.mute), duck: Boolean(entry.duck), loop: Boolean(entry.loop) });
  }
  return Array.from({ length: maxTrack }, (_, index) => {
    const track = index + 1;
    return byTrack.get(track) || defaultTrack(track);
  });
}
// The lanes the Mixer shows: 1-4 always, plus a saved track 5 or 6 only while
// a clip is on it. The tracks array can still hold 5/6 from an old mix; this
// list is what renders, plays and exports, so an old empty lane disappears.
export function effectiveTracks(trackList, clipList) {
  const tracks = Array.isArray(trackList) ? trackList : [];
  const clips = Array.isArray(clipList) ? clipList : [];
  const byTrack = new Map();
  for (const entry of tracks) {
    if (!entry || !Number.isInteger(entry.track) || byTrack.has(entry.track)) continue;
    byTrack.set(entry.track, entry);
  }
  for (let track = 1; track <= TRACK_COUNT; track += 1) {
    if (!byTrack.has(track)) byTrack.set(track, defaultTrack(track));
  }
  for (const clip of clips) {
    if (!clip || !Number.isInteger(clip.track) || clip.track <= TRACK_COUNT || byTrack.has(clip.track)) continue;
    byTrack.set(clip.track, defaultTrack(clip.track));
  }
  return [...byTrack.values()]
    .filter((entry) => entry.track <= TRACK_COUNT || clips.some((clip) => clip && clip.track === entry.track))
    .sort((a, b) => a.track - b.track);
}
// True when the clip can be placed on at least one of the four tracks,
// given the current clip list. Used to distinguish "this track is full"
// from "no track has room".
export function anyTrackHasRoom(list, clip, voiceLength) {
  const mix = mixEnd(list, voiceLength);
  for (let t = 1; t <= TRACK_COUNT; t += 1) {
    if (validatePlacement(list, { ...clip, track: t }, mix).ok) return true;
  }
  return false;
}
export function clipLength(clip) {
  return clip && Number.isFinite(clip.trimStartSec) && Number.isFinite(clip.trimEndSec)
    ? trimmedSeconds(clip.trimStartSec, clip.trimEndSec)
    : 0;
}
// A looping clip ends at the mix end and occupies its track to then.
export function clipEnd(clip, mixDurationSec) {
  if (!clip) return 0;
  return clip.loop
    ? (Number.isFinite(mixDurationSec) ? Math.max(0, mixDurationSec) : 0)
    : Math.max(0, finiteOr(clip.offsetSec, 0) + clipLength(clip));
}
// The mix end from a candidate list and the voice length: the last non-looping
// end, capped by the timeline's 660 s so placement and the engine agree.
export function mixEnd(list, voiceLength) {
  let last = Math.max(0, finiteOr(voiceLength, 0));
  for (const clip of list || []) {
    if (!clip || clip.loop) continue;
    last = Math.max(last, Math.max(0, finiteOr(clip.offsetSec, 0) + clipLength(clip)));
  }
  return Math.min(MAX_MIX_SECONDS, last);
}
// Decoded seconds counted once per sourceId: duplicates of one file cost one.
export function totalDecodedSeconds(list) {
  const seen = new Set();
  let total = 0;
  for (const clip of list || []) {
    if (!clip) continue;
    const key = clip.sourceId || clip.id;
    if (seen.has(key)) continue;
    seen.add(key);
    total += Math.max(0, finiteOr(clip.fullSec, 0));
  }
  return total;
}
// Drop source ids from an undo ledger while the total exceeds maxSeconds,
// oldest first, never dropping a live id. Returns the dropped ids.
export function pruneSources(sources, liveIds, maxSeconds) {
  const pending = Array.isArray(sources) ? sources.slice() : [];
  const live = new Set(liveIds || []);
  const secondsOf = (entry) => (entry && Number.isFinite(entry.seconds) ? entry.seconds : 0);
  let total = pending.reduce((sum, entry) => sum + secondsOf(entry), 0);
  const drop = [];
  while (total > maxSeconds && pending.length > 0) {
    const index = pending.findIndex((entry) => !live.has(entry && entry.id));
    if (index === -1) break;
    total -= secondsOf(pending[index]);
    drop.push(pending[index].id);
    pending.splice(index, 1);
  }
  return drop;
}
function nextClipId(list) {
  let highest = 0;
  for (const clip of list || []) {
    const match = /^clip-(\d+)$/.exec((clip && clip.id) || '');
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return 'clip-' + (highest + 1);
}
// Every placement rule in one place: track, mix end, containment, the 2 s
// overlap and three clips at one moment. `list` is the full candidate list
// (it may include clip); entries with clip's id are skipped.
export function validatePlacement(list, clip, mixDurationSec, maxTrack = TRACK_COUNT) {
  const mix = Number.isFinite(mixDurationSec) ? mixDurationSec : 0;
  // A track change must be validated on the target track, not the one the
  // clip currently sits on; an unknown clip keeps its own track.
  const track = clip.track;
  if (!Number.isFinite(track) || track < 1 || track > maxTrack) return { ok: false, reason: trackReason };
  if (clipEnd(clip, mix) > mix + 1e-9) return { ok: false, reason: beyondMixReason(clip, mix) };
  const intervals = [];
  for (const other of list || []) {
    if (!other || other.id === clip.id || other.track !== track) continue;
    intervals.push({ clip: other, start: Math.max(0, finiteOr(other.offsetSec, 0)), end: clipEnd(other, mix) });
  }
  intervals.push({ clip, start: Math.max(0, finiteOr(clip.offsetSec, 0)), end: clipEnd(clip, mix) });
  for (let i = 0; i < intervals.length; i += 1) {
    for (let j = i + 1; j < intervals.length; j += 1) {
      const a = intervals[i];
      const b = intervals[j];
      if (a.end <= b.start || b.end <= a.start) continue;
      const overlap = Math.round((Math.min(a.end, b.end) - Math.max(a.start, b.start)) * 1000) / 1000;
      if (overlap <= 0) continue;
      if (a.start >= b.start - 1e-9 && a.end <= b.end + 1e-9) return { ok: false, reason: containReason(a.clip, b.clip, track) };
      if (b.start >= a.start - 1e-9 && b.end <= a.end + 1e-9) return { ok: false, reason: containReason(b.clip, a.clip, track) };
      if (overlap > MAX_OVERLAP_SECONDS + 1e-9) return { ok: false, reason: overlapReason(track, overlap) };
    }
  }
  const events = [];
  for (const interval of intervals) events.push({ t: interval.start, delta: 1 }, { t: interval.end, delta: -1 });
  events.sort((a, b) => (a.t - b.t) || (a.delta - b.delta));
  let active = 0;
  for (const event of events) {
    active += event.delta;
    if (active >= 3) return { ok: false, reason: threeReason(track) };
  }
  return { ok: true, reason: '' };
}
// Apply one candidate change and validate it; a refusal returns the input list.
function commit(candidate, base, changed, voiceLength) {
  const mix = mixEnd(candidate, voiceLength);
  const check = validatePlacement(candidate, changed, mix);
  return check.ok ? { list: candidate, error: '' } : { list: base, error: check.reason };
}
export function addClip(list, raw, voiceLength = 0, size) {
  const base = Array.isArray(list) ? list : [];
  const source = raw && typeof raw === 'object' ? raw : {};
  if (base.length >= MAX_CLIPS) return { list: base, error: clipLimitReason() };
  const fileSize = Number.isFinite(size) ? size : finiteOr(source.size, 0);
  if (fileSize > MAX_CLIP_BYTES) return { list: base, error: clipBytesReason(String(source.name || '')) };
  const clip = normalizeClip(source);
  if (clip.fullSec > MAX_CLIP_SECONDS) return { list: base, error: clipSecondsReason(clip.name || clip.id) };
  if (clip.id === '') clip.id = nextClipId(base);
  const candidate = [...base, clip];
  const total = Math.round(totalDecodedSeconds(candidate) * 1000) / 1000;
  if (total > MAX_TOTAL_SECONDS) return { list: base, error: totalSecondsReason(total) };
  const result = commit(candidate, base, clip, voiceLength);
  if (result.error && !anyTrackHasRoom(base, clip, voiceLength)) {
    return { list: base, error: noRoomReason() };
  }
  return result;
}
export function updateClip(list, id, patch, voiceLength = 0) {
  const base = Array.isArray(list) ? list : [];
  const index = base.findIndex((clip) => clip.id === id);
  if (index === -1) return { list: base, error: updateMissingReason() };
  const current = base[index];
  const merged = normalizeClip({ ...current, ...(patch || {}), id: current.id });
  const candidate = base.slice();
  candidate[index] = merged;
  return commit(candidate, base, merged, voiceLength);
}
export function removeClips(list, ids) {
  const selected = new Set(Array.isArray(ids) ? ids : []);
  const source = Array.isArray(list) ? list : [];
  return { list: source.filter((clip) => !selected.has(clip.id)), error: '' };
}
export function moveClips(list, ids, deltaSec, voiceLength = 0) {
  const base = Array.isArray(list) ? list : [];
  const selected = Array.isArray(ids) ? ids : [];
  if (selected.length === 0) return { list: base, error: '' };
  if (!Number.isFinite(deltaSec)) return { list: base, error: moveDeltaReason() };
  const known = new Set(base.map((clip) => clip.id));
  if (selected.some((id) => !known.has(id))) return { list: base, error: moveMissingReason() };
  let delta = round3(deltaSec);
  const offsets = selected.map((id) => base.find((clip) => clip.id === id).offsetSec);
  if (Math.min(...offsets) + delta < 0) delta = round3(-Math.min(...offsets));
  const candidate = base.map((clip) => selected.includes(clip.id)
    ? { ...clip, offsetSec: Math.max(0, round3(clip.offsetSec + delta)) }
    : clip);
  for (const id of selected) {
    const result = commit(candidate, base, candidate.find((entry) => entry.id === id), voiceLength);
    if (result.error) return result;
  }
  return { list: candidate, error: '' };
}
export function duplicateClips(list, ids, deltaSec, voiceLength = 0) {
  const base = Array.isArray(list) ? list : [];
  const selected = Array.isArray(ids) ? ids : [];
  if (selected.length === 0) return { list: base, error: '' };
  const byId = new Map(base.map((clip) => [clip.id, clip]));
  const sources = selected.map((id) => byId.get(id)).filter(Boolean);
  if (sources.length === 0) return { list: base, error: duplicateMissingReason() };
  const delta = Number.isFinite(deltaSec) ? round3(deltaSec) : null;
  if (base.length + sources.length > MAX_CLIPS) return { list: base, error: clipLimitReason() };
  let pool = base;
  const additions = sources.map((source) => {
    const offset = delta === null ? round3(source.offsetSec + clipLength(source)) : Math.max(0, round3(source.offsetSec + delta));
    const copy = normalizeClip({ ...source, id: '', offsetSec: offset });
    copy.id = nextClipId(pool);
    pool = [...pool, copy];
    return copy;
  });
  const candidate = [...base, ...additions];
  for (const clip of additions) {
    const result = commit(candidate, base, clip, voiceLength);
    if (result.error) return result;
  }
  return { list: candidate, error: '' };
}