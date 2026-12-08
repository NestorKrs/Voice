// Pure sound-effects clip model for the Mixer sfx lane. No DOM, no state.
// First-pass limits (MAX_SFX_CLIPS, MAX_SFX_CLIP_SECONDS) are the owner's to
// tune later; nothing in the app imports this module yet.
import { clampTrim, trimmedSeconds } from './mixTrim.js';

export const MAX_SFX_CLIPS = 16;
export const MAX_SFX_CLIP_SECONDS = 60;

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

function round100(value) {
  return Math.round(value * 100) / 100;
}

export function sfxClipLength(clip) {
  if (!clip || !Number.isFinite(clip.trimStartSec) || !Number.isFinite(clip.trimEndSec)) return 0;
  return trimmedSeconds(clip.trimStartSec, clip.trimEndSec);
}

export function normalizeSfxClip(raw) {
  const src = raw || {};
  const fullSec = Number.isFinite(src.fullSec) && src.fullSec >= 0 ? src.fullSec : 0;
  const trim = clampTrim({ startSec: src.trimStartSec, endSec: src.trimEndSec, totalSec: fullSec });
  const length = trimmedSeconds(trim.startSec, trim.endSec);
  const fadeInSec = Math.min(
    round100(Number.isFinite(src.fadeInSec) && src.fadeInSec >= 0 ? src.fadeInSec : 0),
    length,
  );
  const fadeOutSec = Math.min(
    round100(Number.isFinite(src.fadeOutSec) && src.fadeOutSec >= 0 ? src.fadeOutSec : 0),
    length - fadeInSec,
  );
  return {
    id: String(src.id || ''),
    name: String(src.name || '').trim().slice(0, 80),
    fullSec,
    offsetSec: clamp(finiteOr(src.offsetSec, 0), -3600, 3600),
    trimStartSec: trim.startSec,
    trimEndSec: trim.endSec,
    gain: clamp(finiteOr(src.gain, 1), 0, 2),
    fadeInSec,
    fadeOutSec,
    loop: Boolean(src.loop),
    duck: Boolean(src.duck),
  };
}

export function addSfxClip(list, raw) {
  if (list.length >= MAX_SFX_CLIPS) {
    return { list, error: 'Sound effect limit reached (16).' };
  }
  const clip = normalizeSfxClip(raw);
  if (clip.id === '' || list.some((existing) => existing.id === clip.id)) {
    let highest = 0;
    for (const existing of list) {
      const match = /^sfx-(\d+)$/.exec(existing.id || '');
      if (match) highest = Math.max(highest, Number(match[1]));
    }
    clip.id = `sfx-${highest + 1}`;
  }
  return { list: [...list, clip], error: '' };
}

export function removeSfxClip(list, id) {
  if (!list.some((clip) => clip.id === id)) return list;
  return list.filter((clip) => clip.id !== id);
}

export function updateSfxClip(list, id, patch) {
  const index = list.findIndex((clip) => clip.id === id);
  if (index === -1) return list;
  const next = list.slice();
  next[index] = normalizeSfxClip({ ...list[index], ...patch, id: list[index].id });
  return next;
}

export function totalSfxSeconds(list) {
  return list.reduce((sum, clip) => sum + sfxClipLength(clip), 0);
}

export function packRows(list) {
  const rows = Array.from({ length: list.length }).fill(0);
  const order = list
    .map((clip, index) => ({ index, offsetSec: finiteOr(clip.offsetSec, 0) }))
    .sort((a, b) => (a.offsetSec - b.offsetSec) || (a.index - b.index));
  const rowEnds = [];
  for (const { index, offsetSec } of order) {
    const end = offsetSec + sfxClipLength(list[index]);
    let row = rowEnds.findIndex((rowEnd) => rowEnd <= offsetSec + 1e-9);
    if (row === -1) {
      row = rowEnds.length;
      rowEnds.push(end);
    } else {
      rowEnds[row] = end;
    }
    rows[index] = row;
  }
  return { rows, rowCount: rowEnds.length };
}
