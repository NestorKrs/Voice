// Pure audio library model: extensions, duration text, filtering, sorting and
// the view the dock renders. No DOM, no imports, inputs are never mutated.

export const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg'];
export const MAX_FILES = 500;
export const MAX_DEPTH = 3;

export function isAudioName(name) {
  if (typeof name !== 'string') return false;
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ':' + String(s).padStart(2, '0');
}

export function matchesFilter(entry, text) {
  const q = String(text == null ? '' : text).trim().toLowerCase();
  if (q === '') return true;
  return String(entry && entry.path != null ? entry.path : '').toLowerCase().includes(q);
}

const byName = (a, b) =>
  String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base', numeric: true })
  || String(a.path).localeCompare(String(b.path), undefined, { sensitivity: 'base', numeric: true });

const newestFirst = (a, b) => {
  const av = Number.isFinite(a.lastModified) ? a.lastModified : -Infinity;
  const bv = Number.isFinite(b.lastModified) ? b.lastModified : -Infinity;
  return bv - av || byName(a, b);
};

const durationOrder = (a, b) => {
  const aKnown = Number.isFinite(a.durationSec);
  const bKnown = Number.isFinite(b.durationSec);
  if (aKnown && bKnown) return a.durationSec - b.durationSec || byName(a, b);
  if (aKnown) return -1;
  if (bKnown) return 1;
  return byName(a, b);
};

const SORTS = { name: byName, newest: newestFirst, duration: durationOrder };

export function sortEntries(entries, mode) {
  const list = Array.isArray(entries) ? entries.slice() : [];
  return list.sort(SORTS[mode] || byName);
}

export function buildLibraryView({ entries, filter, sort }) {
  const all = Array.isArray(entries) ? entries : [];
  const rows = sortEntries(all.filter((entry) => matchesFilter(entry, filter)), sort);
  return { rows, shown: rows.length, total: all.length, capped: all.length >= MAX_FILES };
}