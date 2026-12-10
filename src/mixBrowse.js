// Pure browsing helpers for the Mixer folder panel. Entries are
// { name, kind: 'file' | 'directory' }. No DOM, inputs are never mutated.
import { MUSIC_EXTENSIONS } from './mixLoad.js';
import { isVideoName } from './mixVideo.js';

export const AUDIO_EXTENSIONS = MUSIC_EXTENSIONS;
export const MAX_BROWSE_ENTRIES = 500;

export function isMediaName(name) {
  return isAudioName(name) || isVideoName(name);
}

export function isAudioName(name) {
  if (typeof name !== 'string') return false;
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

const compareNames = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

export function sortEntries(entries) {
  const list = Array.isArray(entries) ? entries.slice() : [];
  return list.sort((a, b) => {
    const groupA = a && a.kind === 'directory' ? 0 : 1;
    const groupB = b && b.kind === 'directory' ? 0 : 1;
    if (groupA !== groupB) return groupA - groupB;
    return compareNames(String(a && a.name != null ? a.name : ''), String(b && b.name != null ? b.name : ''));
  });
}

export function filterEntries(entries, query) {
  const list = Array.isArray(entries) ? entries : [];
  const q = query == null ? '' : String(query).toLowerCase();
  return list.filter((entry) => {
    if (!entry) return false;
    if (entry.kind === 'directory') return true;
    if (!isMediaName(entry.name)) return false;
    return q === '' || String(entry.name).toLowerCase().includes(q);
  });
}

export function capEntries(entries) {
  const list = Array.isArray(entries) ? entries : [];
  if (list.length <= MAX_BROWSE_ENTRIES) return { entries: list.slice(), hidden: 0 };
  return { entries: list.slice(0, MAX_BROWSE_ENTRIES), hidden: list.length - MAX_BROWSE_ENTRIES };
}

export function toggleSelection(selected, id, additive) {
  const list = Array.isArray(selected) ? selected : [];
  if (!additive) return [id];
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}
