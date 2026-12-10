// Pure helpers and loader for Mixer sound-effect lane files. No DOM, no
// Date; inputs are never mutated. Limits and reasons are the lane's own:
// loadMusicFile (mixLoad.js) takes no limit parameters, so its decode logic
// is copied here with the sfx limits below (diagnosis L7).
import { MUSIC_EXTENSIONS } from './mixLoad.js';
import { MAX_SFX_CLIP_SECONDS, MAX_SFX_CLIPS, packRows } from './mixSfx.js';
import { sfxToPresent } from './mixSfxState.js';

export const MAX_SFX_BYTES = 10 * 1024 * 1024;
export const MAX_SFX_TOTAL_SECONDS = 120;
export const MAX_SFX_RETAINED_SECONDS = 240;
export const SFX_MAX_ROWS = 2;

function fileNameOf(file) {
  if (typeof file === 'string') return file;
  return file && file.name != null ? String(file.name) : '';
}

function fileSizeOf(file, sizeArg) {
  if (typeof file === 'string') return sizeArg;
  return file ? file.size : sizeArg;
}

// Same return convention as musicFileRejection: '' when the file may be read,
// else the exact reason to show. Accepts a {name, size} file (the app's
// File) or a (name, size) pair.
export function sfxFileRejection(file, sizeArg) {
  const name = fileNameOf(file);
  const size = fileSizeOf(file, sizeArg);
  const lower = name.toLowerCase();
  if (!MUSIC_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return '"' + name + '" is not a supported sound file. Use ' + MUSIC_EXTENSIONS.join(', ') + '.';
  }
  if (size > MAX_SFX_BYTES) {
    return '"' + name + '" is larger than ' + (MAX_SFX_BYTES / 1048576) + ' MB.';
  }
  return '';
}

function trimmedOf(record) {
  if (!record || !Number.isFinite(record.trimStartSec) || !Number.isFinite(record.trimEndSec)) return 0;
  return Math.max(record.trimEndSec - record.trimStartSec, 0);
}

// '' when the clip may be added, else the first failing reason in this
// order: clip count, single-clip length, total trimmed length.
export function checkEffectAdd({ records, name, seconds } = {}) {
  const list = Array.isArray(records) ? records : [];
  if (list.length >= MAX_SFX_CLIPS) {
    return 'Effects limit reached (' + MAX_SFX_CLIPS + ').';
  }
  if (seconds > MAX_SFX_CLIP_SECONDS) {
    return '"' + name + '" is longer than ' + MAX_SFX_CLIP_SECONDS + ' s.';
  }
  const total = list.reduce((sum, record) => sum + trimmedOf(record), 0);
  if (total + seconds > MAX_SFX_TOTAL_SECONDS) {
    return '"' + name + '" would make the effects longer than ' + MAX_SFX_TOTAL_SECONDS + ' s in total.';
  }
  return '';
}

// Plain ten-key history record (sfxToPresent shape) for a fresh clip, built
// through normalizeSfxClip via sfxToPresent so clamping matches the model.
export function newSfxRecord({ id, name, seconds, offsetSec } = {}) {
  const candidate = {
    id: id == null ? '' : String(id),
    name: String(name == null ? '' : name).slice(0, 40),
    offsetSec: Number.isFinite(offsetSec) ? offsetSec : 0,
    trimStartSec: 0,
    trimEndSec: Number.isFinite(seconds) && seconds >= 0 ? seconds : 0,
    gain: 1,
    fadeInSec: 0,
    fadeOutSec: 0,
    loop: false,
    duck: false,
  };
  return sfxToPresent([candidate])[0];
}

export function placeOffset(positionSec, durationSec) {
  if (!Number.isFinite(positionSec) || !Number.isFinite(durationSec) || durationSec < 0) return 0;
  const rounded = Math.round(positionSec * 1000) / 1000;
  return Math.min(durationSec, Math.max(0, rounded));
}

// retained is oldest-first [{id, seconds}]. Returns ids to drop, oldest
// first, while the total exceeds maxSeconds. Live ids are never dropped,
// even when the total then stays over the limit.
export function pruneRetained(retained, liveIds, maxSeconds) {
  const live = new Set(liveIds || []);
  const pending = Array.isArray(retained) ? retained.slice() : [];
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

// Same contract and injected deps as loadMusicFile, with sfx limits:
// loadSfxFile(file, rate, {readBytes, decode}) throws Error(reason) on any
// rejection and returns {name, channels (max 2), sampleRate: rate, seconds}.
// A loadMusicFile-style single options object is also accepted.
export async function loadSfxFile(file, rate, deps) {
  let name;
  let size;
  let readBytes;
  let decode;
  let theRate = rate;
  if (!deps && file && typeof file === 'object'
    && (typeof file.readBytes === 'function' || typeof file.decode === 'function')) {
    name = file.name;
    size = file.size;
    readBytes = file.readBytes;
    decode = file.decode;
    theRate = file.rate;
  } else {
    name = fileNameOf(file);
    size = fileSizeOf(file, undefined);
    readBytes = deps ? deps.readBytes : undefined;
    decode = deps ? deps.decode : undefined;
  }
  const reason = sfxFileRejection({ name, size });
  if (reason) throw new Error(reason);

  const bytes = await readBytes();

  let decoded;
  try {
    decoded = await decode(bytes);
  } catch (e) {
    throw new Error('Could not decode ' + (name == null ? '' : String(name))
      + ': ' + (e && e.message ? e.message : 'unknown error'));
  }

  const channels = decoded && decoded.channels ? decoded.channels : null;
  if (!channels || channels.length === 0 || channels[0].length === 0) {
    throw new Error('Cannot load ' + (name == null ? '' : String(name)) + ': it contains no audio.');
  }

  if (decoded.sampleRate !== theRate) {
    throw new Error('Cannot load ' + (name == null ? '' : String(name))
      + ': it was decoded at ' + decoded.sampleRate + ' Hz but the voice is ' + theRate + ' Hz.');
  }

  const seconds = channels[0].length / theRate;
  if (seconds > MAX_SFX_CLIP_SECONDS) {
    throw new Error('"' + (name == null ? '' : String(name)) + '" is longer than ' + MAX_SFX_CLIP_SECONDS + ' s.');
  }

  return { name, channels: channels.slice(0, 2), sampleRate: theRate, seconds };
}

// rowsNeeded returns the number of rows packRows uses for the records.
// 0 for empty/no records. Looping records occupy until durationSec.
export function rowsNeeded(records, durationSec) {
  if (!Array.isArray(records) || records.length === 0) return 0;
  const { rowCount } = packRows(records.map((r) => ({
    ...r,
    // For looping records, extend end to durationSec
    trimEndSec: r.loop && Number.isFinite(durationSec) && durationSec > r.offsetSec
      ? durationSec
      : r.trimEndSec,
  })));
  return rowCount;
}

// placeEffects places clips end-to-end in order, moving right if a third row would be needed.
// records: existing committed records
// clips: array of { seconds, loop } to place
// startSec: starting cursor position (non-finite counts as 0)
// durationSec: timeline duration (mixSec)
// Returns array of offsets, one per clip in clips order.
export function placeEffects({ records, clips, startSec, durationSec } = {}) {
  const existing = Array.isArray(records) ? records : [];
  const toPlace = Array.isArray(clips) ? clips : [];
  const cursorStart = Number.isFinite(startSec) && startSec >= 0 ? startSec : 0;
  const maxRows = SFX_MAX_ROWS;
  const result = [];
  let cursor = cursorStart;

  for (const clip of toPlace) {
    const secs = Number.isFinite(clip.seconds) && clip.seconds > 0 ? clip.seconds : 0;
    if (secs <= 0) {
      result.push(cursor);
      continue;
    }
    let candidate = cursor;
    let iterations = 0;
    while (iterations < 50) {
      const testRecords = [...existing, ...result.map((offset, i) => ({
        offsetSec: offset,
        trimStartSec: 0,
        trimEndSec: toPlace[i].seconds,
        loop: toPlace[i].loop,
      })), {
        offsetSec: candidate,
        trimStartSec: 0,
        trimEndSec: secs,
        loop: clip.loop,
      }];
      const needed = rowsNeeded(testRecords, durationSec);
      if (needed <= maxRows) break;
      // Find the largest end time of overlapping records
      let maxEnd = candidate;
      for (const rec of testRecords.slice(0, -1)) {
        const recLength = rec.trimEndSec - rec.trimStartSec;
        const recEnd = rec.loop && Number.isFinite(durationSec) ? durationSec : rec.offsetSec + recLength;
        const recStart = rec.offsetSec;
        if (recStart < candidate + secs && recEnd > candidate) {
          if (recEnd > maxEnd) maxEnd = recEnd;
        }
      }
      if (maxEnd <= candidate) {
        // No overlap found that pushes us forward, break to avoid infinite loop
        break;
      }
      candidate = maxEnd;
      iterations += 1;
    }
    const offset = Math.round(candidate * 1000) / 1000;
    result.push(offset);
    cursor = candidate + secs;
  }
  return result;
}

// fitMove checks if moving a record to offsetSec keeps rowsNeeded <= SFX_MAX_ROWS.
// records: current committed records
// id: record id to move
// offsetSec: proposed new offset
// durationSec: timeline duration
// Returns { ok: true, offsetSec } if fits, else { ok: false, offsetSec: currentOffset }.
export function fitMove({ records, id, offsetSec, durationSec } = {}) {
  const list = Array.isArray(records) ? records : [];
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) return { ok: false, offsetSec: 0 };
  const currentOffset = list[idx].offsetSec;
  const proposed = Number.isFinite(offsetSec) ? offsetSec : currentOffset;
  const testRecords = list.map((r, i) => i === idx ? { ...r, offsetSec: proposed } : r);
  const needed = rowsNeeded(testRecords, durationSec);
  if (needed <= SFX_MAX_ROWS) {
    return { ok: true, offsetSec: Math.round(proposed * 1000) / 1000 };
  }
  return { ok: false, offsetSec: currentOffset };
}

export const round3 = (value) => Math.round(value * 1000) / 1000;

// duplicateRecords builds new copies of selected records for an Alt+drag.
// ids are matched in records order and newIds are assigned in the same order;
// unknown ids are ignored and extra matches past newIds are dropped. The
// inputs are never mutated and every returned record is a new object.
export function duplicateRecords({ records, ids, deltaSec, newIds } = {}) {
  const list = Array.isArray(records) ? records : [];
  const selected = Array.isArray(ids) ? ids : [];
  const next = Array.isArray(newIds) ? newIds : [];
  const matched = selected
    .map((id) => list.find((record) => record.id === id))
    .filter((record) => record)
    .slice(0, next.length);
  return matched.map((record, index) => ({
    ...record,
    id: next[index],
    offsetSec: Math.max(0, round3(record.offsetSec + deltaSec)),
  }));
}

// groupMoveDelta returns the largest safe move delta for the selected ids so
// no selected record's offsetSec goes below 0. Empty ids and non-finite
// moves are 0; the result is rounded to 3 decimals.
export function groupMoveDelta({ records, ids, deltaSec } = {}) {
  if (!Array.isArray(ids) || ids.length === 0) return 0;
  if (!Number.isFinite(deltaSec)) return 0;
  const list = Array.isArray(records) ? records : [];
  const offsets = ids.map((id) => list.find((record) => record.id === id)?.offsetSec)
    .filter((value) => Number.isFinite(value));
  if (offsets.length === 0) return round3(deltaSec);
  const min = Math.min(...offsets);
  return round3(Math.max(deltaSec, -min));
}
