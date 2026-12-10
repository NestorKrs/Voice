// The saved-mix record shape. Pure: no DOM, no IndexedDB, no imports.
// Only JSON-safe SESSION_FIELDS values are kept, so Float32Arrays, Files,
// Blobs and Maps never reach storage.

import { SESSION_FIELDS } from './mixSession.js';

export const SAVE_VERSION = 1;

const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const isJsonSafe = (value) => {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string' || typeof value === 'boolean') return true;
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

const safeFields = (values) => {
  const out = {};
  if (!isPlainObject(values)) return out;
  for (const key of SESSION_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(values, key)) continue;
    const value = values[key];
    if (!isJsonSafe(value)) continue;
    out[key] = clone(value);
  }
  return out;
};

// toSavedMix(values) returns a new record holding the JSON-safe session fields
// and SAVE_VERSION. It never mutates the input and never throws.
export function toSavedMix(values) {
  try {
    return { version: SAVE_VERSION, ...safeFields(values) };
  } catch {
    return { version: SAVE_VERSION };
  }
}

// fromSavedMix(raw) returns the stored values, or null when the record is not
// an object or its version does not match. It clamps nothing and invents
// nothing; missing fields stay missing. It never throws and never mutates.
export function fromSavedMix(raw) {
  try {
    if (!isPlainObject(raw)) return null;
    if (raw.version !== SAVE_VERSION) return null;
    const out = {};
    for (const key of SESSION_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      const value = raw[key];
      if (!isJsonSafe(value)) continue;
      out[key] = clone(value);
    }
    return out;
  } catch {
    return null;
  }
}