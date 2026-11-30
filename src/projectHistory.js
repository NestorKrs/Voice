import { cleanText } from './textPipeline.js';

export const MAX_PROJECTS = 15;

export function projectId(text) {
  const clean = cleanText(text);
  let hash = 0x811c9dc5;
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0') + '-' + clean.length.toString(36);
}

export function projectTitle(text) {
  const clean = cleanText(text);
  if (clean === '') return 'Untitled';
  const title = clean.split(/\s+/).slice(0, 8).join(' ');
  return title.length > 60 ? title.slice(0, 59).trimEnd() + '…' : title;
}

export function makeRecord({ text, provider, voice, chunkSize, now } = {}) {
  if (typeof text !== 'string' || cleanText(text) === '') throw new Error('empty text');
  return {
    id: projectId(text),
    title: projectTitle(text),
    text,
    provider: typeof provider === 'string' ? provider : '',
    voice: typeof voice === 'string' ? voice : '',
    chunkSize: Number.isInteger(chunkSize) && chunkSize > 0 ? chunkSize : 0,
    chars: text.length,
    savedAt: now,
    lastUsedAt: now,
  };
}

function byLastUsed(a, b) {
  return b.lastUsedAt - a.lastUsedAt;
}

function freeId(list, id, text) {
  let candidate = id;
  let suffix = 1;
  while (list.some((item) => item.id === candidate && item.text !== text)) {
    suffix += 1;
    candidate = id + '-' + suffix;
  }
  return candidate;
}

export function upsertRecord(list, record, forcedId = record.id) {
  const source = Array.isArray(list) ? list.slice() : [];
  const id = freeId(source, forcedId, record.text);
  const existing = source.find((item) => item.id === id);
  const next = { ...record, id, savedAt: existing ? existing.savedAt : record.savedAt };
  const updated = existing ? source.map((item) => (item === existing ? next : item)) : [...source, next];
  const sorted = updated.sort(byLastUsed);
  if (sorted.length <= MAX_PROJECTS) return { list: sorted, evicted: [] };
  return {
    list: sorted.slice(0, MAX_PROJECTS),
    evicted: sorted.slice(MAX_PROJECTS).map((item) => ({ id: item.id, title: item.title })),
  };
}

export function touchRecord(list, id, now) {
  if (!Array.isArray(list) || !list.some((item) => item.id === id)) return list;
  return list.map((item) => (item.id === id ? { ...item, lastUsedAt: now } : item)).sort(byLastUsed);
}

export function removeRecord(list, id) {
  return (Array.isArray(list) ? list : []).filter((item) => item.id !== id);
}

function validRecord(item) {
  return item && typeof item === 'object'
    && typeof item.id === 'string'
    && typeof item.title === 'string'
    && typeof item.text === 'string'
    && typeof item.provider === 'string'
    && typeof item.voice === 'string'
    && ['chars', 'savedAt', 'lastUsedAt', 'chunkSize'].every((key) => typeof item[key] === 'number' && Number.isFinite(item[key]));
}

export function normalizeList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => validRecord(item)).slice(0, MAX_PROJECTS);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatDate(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '-';
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return '-';
  return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
    + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes());
}
