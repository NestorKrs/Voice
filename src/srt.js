// SRT building for clip exports. Pure: no DOM, no file writes.
import { stripDirectives } from './directives.js';

// HH:MM:SS,mmm with milliseconds rounded. Negative or non-finite is zero.
export function formatSrtTime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return '00:00:00,000';
  const totalMs = Math.round(value * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor(totalSec / 60) % 60).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return hh + ':' + mm + ':' + ss + ',' + String(ms).padStart(3, '0');
}

// Mixer SRT cue rules: spoken text with delivery and break tags removed, at
// most two lines of 42 characters, 1 to 7 s long, and never overlapping.
// Pure: no DOM, no file writes. The input is not modified.
const MIXER_LINE_CHARS = 42;
const MIXER_MAX_LINES = 2;
const MIXER_MIN_SECONDS = 1;
const MIXER_MAX_SECONDS = 7;

// wrapMixerText(text) wraps to at most maxLines lines of at most maxLine
// characters. A word longer than a line is hard-split; text that would need
// more lines is cut to the cap, because the cap is a hard maximum.
export function wrapMixerText(text, maxLine = MIXER_LINE_CHARS, maxLines = MIXER_MAX_LINES) {
  const clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const lines = [];
  let line = '';
  const flush = () => { if (line) { lines.push(line); line = ''; } };
  for (const word of clean.split(' ')) {
    if (word.length > maxLine) {
      flush();
      for (let i = 0; i < word.length; i += maxLine) lines.push(word.slice(i, i + maxLine));
      continue;
    }
    const candidate = line ? line + ' ' + word : word;
    if (candidate.length <= maxLine) { line = candidate; continue; }
    flush();
    line = word;
  }
  flush();
  return lines.slice(0, maxLines).join('\n');
}

// buildMixerCues(segments) turns caption segments into non-overlapping cues.
// A segment shorter than 1 s is extended to 1 s and one longer than 7 s is
// cut to 7 s; each next cue starts at or after the previous end, so cues
// never overlap. Segments with no text after tag removal are skipped.
export function buildMixerCues(segments) {
  if (!Array.isArray(segments)) return [];
  const sorted = segments
    .map((s) => ({
      // The mixer builds segments with start/end; the clip export and the
      // pure tests use startSec/endSec. Read both so the same caption
      // segments feed the subtitle strip and the SRT without a copy.
      startSec: Number(s && (s.startSec !== undefined ? s.startSec : s.start)),
      endSec: Number(s && (s.endSec !== undefined ? s.endSec : s.end)),
      text: s && s.text ? stripDirectives(s.text) : '',
    }))
    .filter((s) => Number.isFinite(s.startSec) && Number.isFinite(s.endSec) && s.endSec > s.startSec)
    .sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec);
  const cues = [];
  let lastEnd = 0;
  for (const s of sorted) {
    if (s.startSec < lastEnd) continue;
    let end = Math.min(s.endSec, s.startSec + MIXER_MAX_SECONDS);
    if (end - s.startSec < MIXER_MIN_SECONDS) end = s.startSec + MIXER_MIN_SECONDS;
    const text = wrapMixerText(s.text);
    if (!text) continue;
    cues.push({ startSec: s.startSec, endSec: end, text });
    lastEnd = end;
  }
  return cues;
}

// buildMixerSrt(segments) is the Mixer's SRT: the same shared builder as the
// clip export, fed with the normalized mixer cues.
export function buildMixerSrt(segments) {
  return buildSrt(buildMixerCues(segments));
}

// srtUnavailableReason(hasVoiceAudio, hasVoiceText) is the exact disabled
// reason for the video dock's Export SRT. The two missing inputs are
// distinguished; '' means the export is available.
export function srtUnavailableReason(hasVoiceAudio, hasVoiceText) {
  if (!hasVoiceAudio && !hasVoiceText) return 'No voice audio or text to export yet.';
  if (!hasVoiceAudio) return 'No voice audio to export yet.';
  if (!hasVoiceText) return 'No voice text to export yet.';
  return '';
}

// Builds SRT text from { startSec, endSec, text } items. Empty text and
// end <= start are skipped; the rest are numbered from 1 in input order.
// The input is not modified. Blocks are separated by one blank line and the
// result ends with a single newline; no blocks gives ''.
export function buildSrt(items) {
  if (!Array.isArray(items)) return '';
  const blocks = [];
  let number = 0;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const start = Number(item.startSec);
    const end = Number(item.endSec);
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (end <= start) continue;
    if (text === '') continue;
    number += 1;
    blocks.push(number + '\n' + formatSrtTime(start) + ' --> ' + formatSrtTime(end) + '\n' + text);
  }
  return blocks.length > 0 ? blocks.join('\n\n') + '\n' : '';
}