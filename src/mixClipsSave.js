// Migrate a saved Mixer record (version 1 or 2) to the four-clip shape. Pure:
// no DOM, no storage, no mutation, no clock. It does not change
// mixSaveModel.js; the reader in that module stays at its own version.
// Version 1 has one music file and no effect files, so effect clips restore
// with their settings and no audio and the caller shows the "choose again"
// warning. Version 2 carries a files map outside values.

import { packRows } from './mixSfx.js';
import { normalizeClip, normalizeTracks, TRACK_COUNT } from './mixClips.js';

export const WARN_EFFECTS_NOT_SAVED = 'Video and sound effects were not saved. Choose them again.';
export const WARN_MUSIC_NOT_SAVED = 'Music was not saved. Choose it again.';

const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const isFileLike = (value) => value !== null && typeof value === 'object'
  && typeof value.name === 'string' && typeof value.size === 'number'
  && typeof value.arrayBuffer === 'function';

const finiteOr = (value, fallback) => (Number.isFinite(value) ? value : fallback);

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

const set = (target, key, value) => {
  if (value !== undefined) target[key] = value;
  return target;
};

function migrateV2(raw) {
  const values = { ...raw };
  delete values.version;
  delete values.files;
  const files = isPlainObject(raw.files) ? { ...raw.files } : {};
  return { values, files, warnings: [] };
}

function musicClip(raw, params) {
  const trim = isPlainObject(raw.musicTrim) ? raw.musicTrim : null;
  const hasTrim = trim && Number.isFinite(trim.startSec) && Number.isFinite(trim.endSec);
  const hasFile = isFileLike(raw.musicFile);
  if (!hasTrim && !hasFile) return null;
  const fullSec = hasTrim ? Math.max(0, trim.endSec) : 0;
  const clip = normalizeClip({
    id: 'music',
    name: 'Music',
    sourceId: 'music',
    track: 1,
    offsetSec: params.musicStartSec,
    fullSec,
    trimStartSec: hasTrim ? trim.startSec : 0,
    trimEndSec: hasTrim ? trim.endSec : 0,
    gain: 1,
    fadeInSec: params.fadeInSec,
    fadeOutSec: params.fadeOutSec,
    loop: params.loop,
    duck: params.duck,
  });
  return { clip, file: hasFile ? raw.musicFile : null };
}

function effectClips(raw) {
  const source = Array.isArray(raw.sfxClips) ? raw.sfxClips : [];
  const clips = source
    .filter((clip) => clip && typeof clip === 'object')
    .map((clip, index) => {
      const id = String(clip.id == null ? '' : clip.id).trim() || `sfx-${index + 1}`;
      return normalizeClip({
        id,
        name: clip.name,
        sourceId: id,
        track: 2,
        offsetSec: clip.offsetSec,
        fullSec: finiteOr(clip.fullSec, finiteOr(clip.trimEndSec, 0)),
        trimStartSec: clip.trimStartSec,
        trimEndSec: clip.trimEndSec,
        gain: clip.gain,
        fadeInSec: clip.fadeInSec,
        fadeOutSec: clip.fadeOutSec,
        loop: clip.loop,
        duck: Boolean(raw.sfxDuck),
      });
    });
  // The same row rule the panel uses today: packRows, rows 0 and 1 become
  // tracks 2 and 3.
  const { rows } = packRows(clips);
  clips.forEach((clip, index) => {
    clip.track = Math.min(2 + rows[index], TRACK_COUNT);
  });
  return clips;
}

function migrateV1(raw) {
  const params = isPlainObject(raw.params) ? raw.params : {};
  const music = musicClip(raw, params);
  const effects = effectClips(raw);
  const items = [];
  const files = {};
  const warnings = [];

  if (music) {
    items.push(music.clip);
    if (music.file) files.music = music.file;
    else if (music.clip.fullSec > 0) warnings.push(WARN_MUSIC_NOT_SAVED);
  }
  items.push(...effects);
  if (effects.length > 0) warnings.push(WARN_EFFECTS_NOT_SAVED);

  const tracks = normalizeTracks([]);
  tracks[0].volume = clamp(finiteOr(params.musicGain, 1), 0, 1.5);
  const effectVolume = finiteOr(raw.sfxMasterGain, 1);
  tracks[1].volume = clamp(effectVolume, 0, 1.5);
  tracks[2].volume = clamp(effectVolume, 0, 1.5);

  const values = set({}, 'scope', raw.scope);
  set(values, 'items', items);
  set(values, 'tracks', tracks);
  set(values, 'range', raw.range);
  set(values, 'loopPlay', Boolean(raw.loopPlay));
  set(values, 'browserOpen', Boolean(raw.browserOpen));
  set(values, 'mixView', raw.mixView);
  set(values, 'voiceGain', finiteOr(params.voiceGain, 1));
  set(values, 'videoDuck', Boolean(params.videoDuck));
  set(values, 'videoOffset', raw.videoOffset);
  set(values, 'videoMuted', Boolean(raw.videoMuted));
  set(values, 'videoVolume', raw.videoVolume);
  set(values, 'videoAudioRemoved', Boolean(raw.videoAudioRemoved));
  set(values, 'pushedClips', raw.pushedClips || null);
  set(values, 'hadVideo', Boolean(raw.hadVideo));
  set(values, 'hadEffects', effects.length > 0);
  set(values, 'blockOffsets', raw.blockOffsets);

  return { values, files, warnings };
}

// migrateSaved(raw) returns { values, files, warnings } for a version 1 or
// 2 record, or null for anything else (version 3, null, junk). It never
// throws and never mutates the input. Files are keyed by clip sourceId;
// a v1 record has only the music file, so effect files are absent and the
// clips keep their settings with no audio.
export function migrateSaved(raw) {
  try {
    if (!isPlainObject(raw)) return null;
    if (raw.version === 2) return migrateV2(raw);
    if (raw.version !== 1) return null;
    return migrateV1(raw);
  } catch {
    return null;
  }
}