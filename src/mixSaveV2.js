// Version-2 saved mixes: every clip carries its own file. Pure except for the
// injected store, so the backup and the failure paths are testable without a
// browser. A version 1 record is copied aside before the first version 2 write;
// the copy never enters the normal list and nothing deletes it.

import { migrateSaved } from './mixClipsSave.js';

export const SAVE_VERSION = 2;
export const BACKUP_SUFFIX = '__backup_v1';
export const backupKeyFor = (id) => String(id) + BACKUP_SUFFIX;

const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const isJsonSafe = (value) => {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string' || typeof value === 'boolean') return true;
  if (value === null) return true;
  if (Array.isArray(value)) return value.every(isJsonSafe);
  if (isPlainObject(value)) return Object.values(value).every(isJsonSafe);
  return false;
};

const clone = (value) => {
  if (Array.isArray(value)) return value.map(clone);
  if (isPlainObject(value)) {
    const out = {};
    for (const key of Object.keys(value)) out[key] = clone(value[key]);
    return out;
  }
  return value;
};

const safe = (value) => (isJsonSafe(value) ? clone(value) : undefined);

// buildV2Record(values, files) returns a new v2 record: the values (the
// four-clip items/tracks and the session fields) plus a files map keyed by
// clip sourceId. A file is stored as given when it is a File-like object
// (name/size/arrayBuffer, as IndexedDB can hold) or as a plain JSON-safe
// descriptor (name/type/size/dataUrl). Never mutates the inputs, never throws.
export function buildV2Record(values, files) {
  try {
    const safeValues = {};
    if (isPlainObject(values)) {
      for (const key of Object.keys(values)) {
        const value = safe(values[key]);
        if (value !== undefined) safeValues[key] = value;
      }
    }
    const safeFiles = {};
    if (isPlainObject(files)) {
      for (const [key, file] of Object.entries(files)) {
        if (!file) continue;
        if (isPlainObject(file) && isJsonSafe(file)) safeFiles[key] = clone(file);
        else if (file && typeof file.name === 'string' && typeof file.size === 'number' && typeof file.arrayBuffer === 'function') safeFiles[key] = file;
      }
    }
    // Flat record: the session values at the top level plus the files map,
    // so migrateSaved's v2 branch (values minus version/files) reads them.
    return { version: SAVE_VERSION, ...safeValues, files: safeFiles };
  } catch {
    return { version: SAVE_VERSION, values: {}, files: {} };
  }
}

// prepareSave backs up an existing v1 record before the v2 write. It returns
// { ok, reason } and never writes when the backup fails. The backup key is not
// part of the normal list (the panel's list reads the main key only).
export async function prepareSave(store, id, record) {
  try {
    const existing = await store.get(id);
    if (existing && existing.version === 1) {
      if (typeof store.putBackup !== 'function') {
        return { ok: false, reason: 'Cannot back up the previous version 1 mix: the store has no backup.' };
      }
      try {
        await store.putBackup(backupKeyFor(id), existing);
      } catch (e) {
        const msg = e && e.message ? e.message : 'error';
        return { ok: false, reason: msg.startsWith('Could not back up') ? msg : 'Could not back up the previous version 1 mix: ' + msg };
      }
    }
    await store.put(id, record);
    return { ok: true };
  } catch (e) {
    const msg = e && e.message ? e.message : 'error';
    return { ok: false, reason: 'Save failed: ' + msg };
  }
}

// restoreV2 reads a v2 record and migrates it to { values, files, warnings }.
// A v1 record migrates to the music-only shape with warnings (the effects have
// no files). It returns { ok, reason } on failure and never throws.
export async function restoreV2(store, id) {
  try {
    const raw = await store.get(id);
    if (!raw) return { ok: false, reason: 'No saved mix found.' };
    const migrated = migrateSaved(raw);
    if (!migrated) return { ok: false, reason: 'The saved mix is not a version 1 or 2 record.' };
    return { ok: true, values: migrated.values, files: migrated.files, warnings: migrated.warnings };
  } catch (e) {
    const msg = e && e.message ? e.message : 'error';
    return { ok: false, reason: 'Could not read the saved mix: ' + msg };
  }
}