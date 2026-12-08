// Plain-number history records for Mixer effect clips. Audio buffers are
// held outside the history, by id, so a present stays JSON-serializable
// (mixHistory compares presents with JSON.stringify).
import { normalizeSfxClip } from './mixSfx.js';

const RECORD_KEYS = [
  'id', 'name', 'offsetSec', 'trimStartSec', 'trimEndSec',
  'gain', 'fadeInSec', 'fadeOutSec', 'loop', 'duck',
];

export function sfxToPresent(clips) {
  if (!Array.isArray(clips)) return [];
  const records = [];
  for (const clip of clips) {
    if (!clip || typeof clip !== 'object') continue;
    const fullSec = Number.isFinite(clip.fullSec) && clip.fullSec >= 0
      ? clip.fullSec
      : (Number.isFinite(clip.trimEndSec) && clip.trimEndSec >= 0 ? clip.trimEndSec : 0);
    const norm = normalizeSfxClip({ ...clip, fullSec });
    const record = {};
    for (const key of RECORD_KEYS) record[key] = norm[key];
    records.push(record);
  }
  return records;
}

function bufferFor(buffersById, id) {
  if (!buffersById || (typeof buffersById !== 'object' && typeof buffersById !== 'function')) return undefined;
  if (typeof buffersById.get === 'function') return buffersById.get(id);
  return Object.prototype.hasOwnProperty.call(buffersById, id) ? buffersById[id] : undefined;
}

export function sfxFromPresent(records, buffersById) {
  if (!Array.isArray(records)) return [];
  const clips = [];
  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    const buffer = bufferFor(buffersById, record.id);
    if (buffer === undefined || buffer === null) continue;
    clips.push({ ...record, buffer });
  }
  return clips;
}

export function sfxSameRecords(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return a === b;
  }
}
