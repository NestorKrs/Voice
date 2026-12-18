// Pure model for the tag-library panel. No DOM, no fetch, no file system.
// The manifest is the static JSON built by tools/library/build-manifest.mjs.

import { TAG_CATEGORIES } from './deliveryTags.js';
import { formatTag } from './directives.js';

const GENDERS = ['male', 'female', 'other'];
const CATEGORY_IDS = TAG_CATEGORIES.map((c) => c.id);
const CATEGORY_LABEL = Object.fromEntries(TAG_CATEGORIES.map((c) => [c.id, c.label]));

function isString(v) {
  return typeof v === 'string';
}

// Compute the library root URL used by all library requests.
// Returns { ok: true, root } or { ok: false, reason }.
// - baseUrl: import.meta.env.BASE_URL (e.g. "/" or "/voice/app/")
// - origin:  window.location.origin (e.g. "http://localhost:5180")
// - override: optional; either a path starting with "/" or an absolute http(s) URL
// Default (no override): same-origin URL new URL("library/", origin + baseUrl)
//   -> "http://localhost:5180/library/" in dev (baseUrl "/")
//   -> "https://example.com/voice/app/library/" in build (baseUrl "/voice/app/")
// Override: adds trailing slash; rejects credentials, non-http(s) schemes, and http on https origin.
export function libraryRoot({ baseUrl, origin, override }) {
  if (override !== undefined && override !== null && override !== '') {
    const trimmed = override.trim();
    // Override is a path starting with /
    if (trimmed.startsWith('/')) {
      // Resolve path against origin to get full URL
      try {
        const fullUrl = new URL(trimmed, origin);
        return { ok: true, root: fullUrl.href.replace(/\/$/, '') + '/' };
      } catch {
        return { ok: false, reason: 'Library root override is not a valid path.' };
      }
    }
    // Override is an absolute URL
    let overrideUrl;
    try {
      overrideUrl = new URL(trimmed);
    } catch {
      return { ok: false, reason: 'Library root override is not a valid URL or path.' };
    }
    if (overrideUrl.username || overrideUrl.password) {
      return { ok: false, reason: 'Library root must not contain credentials.' };
    }
    if (overrideUrl.protocol !== 'http:' && overrideUrl.protocol !== 'https:') {
      return { ok: false, reason: 'Library root must use http or https.' };
    }
    if (origin.startsWith('https:') && overrideUrl.protocol === 'http:') {
      return { ok: false, reason: 'Mixed content: use https.' };
    }
    const root = overrideUrl.href.replace(/\/$/, '') + '/';
    return { ok: true, root };
  }
  // Default: same-origin library/ relative to baseUrl
  let base;
  try {
    // Ensure baseUrl ends with / for correct relative resolution
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
    base = new URL(normalizedBaseUrl, origin);
  } catch {
    return { ok: false, reason: 'Base URL is not valid.' };
  }
  const rootUrl = new URL('library/', base);
  return { ok: true, root: rootUrl.href };
}

// Parse and validate a manifest object (or JSON string). A tag with an unknown
// category id or no files at all is dropped and counted in warnings, never a
// crash. Returns { ok, manifest, warnings } or { ok: false, reason }.
export function parseManifest(json) {
  let obj = json;
  if (isString(json)) {
    try { obj = JSON.parse(json); } catch { return { ok: false, reason: 'Could not read the samples manifest.' }; }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, reason: 'Samples manifest is not an object.' };
  if (obj.version !== 1) return { ok: false, reason: 'Unsupported samples manifest version.' };
  if (!isString(obj.provider) || !Array.isArray(obj.voices) || !Array.isArray(obj.tags)) {
    return { ok: false, reason: 'Samples manifest is missing provider, voices or tags.' };
  }

  const warnings = [];
  const voices = [];
  obj.voices.forEach((v) => {
    if (!v || !isString(v.id) || v.id === '' || !isString(v.label) || !GENDERS.includes(v.gender)) {
      warnings.push('Dropped a voice with a missing id, label or gender.');
      return;
    }
    voices.push({ id: v.id, label: v.label, gender: v.gender, clips: Number.isFinite(v.clips) ? v.clips : 0 });
  });

  const tags = [];
  obj.tags.forEach((t) => {
    if (!t || !isString(t.id) || !isString(t.tag) || !isString(t.sentence)) {
      warnings.push('Dropped a tag with a missing id, tag or sentence.');
      return;
    }
    if (!CATEGORY_IDS.includes(t.category)) {
      warnings.push('Dropped tag ' + t.id + ': unknown category ' + String(t.category) + '.');
      return;
    }
    if (!t.files || typeof t.files !== 'object' || Object.keys(t.files).length === 0) {
      warnings.push('Dropped tag ' + t.id + ': no files.');
      return;
    }
    const files = {};
    for (const [k, val] of Object.entries(t.files)) if (isString(val)) files[k] = val;
    const durationMs = {};
    if (t.durationMs && typeof t.durationMs === 'object') {
      for (const [k, val] of Object.entries(t.durationMs)) if (Number.isFinite(val)) durationMs[k] = val;
    }
    const entry = { id: t.id, category: t.category, tag: t.tag, sentence: t.sentence, files, durationMs };
    if (isString(t.note) && t.note.trim() !== '') entry.note = t.note.trim();
    tags.push(entry);
  });

  const manifest = {
    version: 1,
    provider: obj.provider,
    generated: isString(obj.generated) ? obj.generated : '',
    voices,
    tags,
  };
  return { ok: true, manifest, warnings };
}

// gender: "all" | "male" | "female". "other" voices appear under "all" only.
export function voicesFor(manifest, gender) {
  const voices = manifest && Array.isArray(manifest.voices) ? manifest.voices : [];
  if (gender === 'male' || gender === 'female') return voices.filter((v) => v.gender === gender);
  return voices.slice();
}

// Filter tags by category ("all" or a category id), by having a file for the
// voice, and by a case-insensitive substring of the tag or its category label.
export function tagsFor(manifest, { category = 'all', voiceId = '', query = '' } = {}) {
  const tags = manifest && Array.isArray(manifest.tags) ? manifest.tags : [];
  const q = isString(query) ? query.trim().toLowerCase() : '';
  return tags.filter((t) => {
    if (category && category !== 'all' && t.category !== category) return false;
    if (voiceId && !(t.files && t.files[voiceId])) return false;
    if (q) {
      const hay = (t.tag + ' ' + (CATEGORY_LABEL[t.category] || t.category)).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  })
    .slice()
    .sort((a, b) => a.tag.localeCompare(b.tag, undefined, { sensitivity: 'base' }));
}

// Join root and a tag's file path for a voice. Returns '' for a missing file,
// an absolute path, or a path that climbs with "..".
// root must end with "/".
export function sampleUrl(root, manifest, tagId, voiceId) {
  const tag = manifest && Array.isArray(manifest.tags) ? manifest.tags.find((t) => t.id === tagId) : null;
  if (!tag || !tag.files) return '';
  const file = tag.files[voiceId];
  if (!isString(file) || file === '') return '';
  if (file.startsWith('/') || /^[a-zA-Z]:/.test(file) || file.split('/').includes('..')) return '';
  if (!isString(root)) return '';
  const normalizedRoot = root.replace(/\/$/, '');
  const normalizedFile = file.replace(/^\/+/, '');
  const joined = normalizedRoot + '/' + normalizedFile;
  // Collapse any double slashes (except after protocol)
  return joined.replace(/([^:])\/+/g, '$1/');
}

// The exact string the slash menu inserts for a tag.
export function formatInsert(tag) {
  return formatTag(tag);
}

// Resolve the voiceId to a valid voice in the manifest that is visible under prefs.gender.
// Returns prefs.voiceId when it is the id of a voice in the manifest that is visible under prefs.gender;
// otherwise the first visible voice's id; otherwise "" only when the manifest has no voices for that gender.
export function resolveVoiceId(manifest, prefs) {
  const voices = voicesFor(manifest, prefs.gender);
  if (voices.length === 0) return '';
  // If prefs.voiceId is valid and visible under current gender, keep it
  if (prefs.voiceId && voices.some(v => v.id === prefs.voiceId)) {
    return prefs.voiceId;
  }
  // Otherwise return first visible voice
  return voices[0].id;
}

// Return the disabled state and reason for a row's Play and Insert buttons.
// playDisabled is true ONLY when the tag has no file for voiceId (reason "No sample for this voice.")
// or voiceId is empty (reason "Choose a voice.").
// Play is NEVER disabled by reading, by another sample playing, or by the Requests counter.
// insertDisabled is true while reading (reason "Stop playback to edit the text.").
// Insert does NOT depend on files.
export function rowState({ tag, voiceId, reading }) {
  const hasFile = voiceId && tag.files && tag.files[voiceId];
  return {
    playDisabled: !voiceId || !hasFile,
    playReason: !voiceId ? 'Choose a voice.' : !hasFile ? 'No sample for this voice.' : '',
    insertDisabled: reading,
    insertReason: reading ? 'Stop playback to edit the text.' : '',
  };
}

// Validate persisted panel prefs; defaults are all/all.
// Accepts optional root string (validated by libraryRoot rules; old stored prefs without it still load).
export function normalizeLibraryPrefs(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const gender = r.gender === 'male' || r.gender === 'female' ? r.gender : 'all';
  const category = CATEGORY_IDS.includes(r.category) ? r.category : 'all';
  const voiceId = isString(r.voiceId) ? r.voiceId : '';
  let root;
  if (isString(r.root) && r.root.trim() !== '') {
    const trimmed = r.root.trim();
    // Basic validation: must be a path starting with / or an absolute http(s) URL
    try {
      const u = new URL(trimmed, 'http://dummy');
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        if (!u.username && !u.password) {
          root = trimmed.replace(/\/$/, '') + '/';
        }
      } else if (trimmed.startsWith('/')) {
        root = trimmed.replace(/\/$/, '') + '/';
      }
    } catch {
      // Not a valid URL or path; ignore
    }
  }
  const prefs = { voiceId, gender, category };
  if (root !== undefined) prefs.root = root;
  return prefs;
}

// Return the JSON string for the voice.library key with only the root changed.
// voiceId, gender and category are kept (invalid values become their defaults),
// and a null or empty root removes the stored root. A corrupt raw value is
// treated as empty prefs instead of throwing, so a read-modify-write from
// Settings never loses the panel's own prefs.
export function withLibraryRoot(raw, root) {
  let parsed = null;
  if (isString(raw)) {
    try { parsed = JSON.parse(raw); } catch { parsed = null; }
  } else if (raw && typeof raw === 'object') {
    parsed = raw;
  }
  const prefs = normalizeLibraryPrefs(parsed);
  const next = { voiceId: prefs.voiceId, gender: prefs.gender, category: prefs.category };
  if (isString(root) && root.trim() !== '') next.root = root.trim();
  return JSON.stringify(next);
}