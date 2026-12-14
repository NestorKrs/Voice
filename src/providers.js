export const CUSTOM_KEY = 'voice.customProviders';
export const FORMATS = ['mp3', 'pcm'];

const DIRECTIVE_DEFAULTS = { tags: 'unknown', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' };
const DIRECTIVE_TAGS = ['confirmed', 'unknown', 'unsupported'];
const DIRECTIVE_BREAKS = ['confirmed', 'unknown', 'unsupported'];
const DIRECTIVE_BREAK_MODES = ['unknown', 'decimal', 'whole'];

export const BUILTIN_PROVIDERS = [
  { id: 'fish', label: 'Fish Audio', name: 'S2.1 Pro Free', model: 'fish-audio/s2.1-pro-free:free', format: 'mp3', voiceHint: 'Voice ID, for example b347db033a6549378b48d00acb0d06cd. Empty uses the default voice.', voices: [{ name: 'Selene', id: 'b347db033a6549378b48d00acb0d06cd' }], builtin: true, directives: { tags: 'unknown', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' } },
  { id: 'fish-s3', label: 'Fish Audio · S3 Pro Free', name: '', model: 'fish-audio/s3-pro:free', format: 'mp3', voiceHint: 'Voice ID, for example b347db033a6549378b48d00acb0d06cd. Empty uses the default voice.', voices: [{ name: 'Selene', id: 'b347db033a6549378b48d00acb0d06cd' }], builtin: true, directives: { tags: 'unknown', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' } },
  { id: 'heygen', label: 'HeyGen', name: 'Voice Turbo Free', model: 'heygen/heygen-voice-1-turbo:free', format: 'pcm', voiceHint: 'Voice name, for example nadine (10 default voices).', voices: ['nadine','tabitha','bram','gareth','noelle','meredith','sabrina','lucian','weston','vincent'], builtin: true, directives: { tags: 'confirmed', breaks: 'unknown', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' } },
  { id: 'kokoro', label: 'Kokoro - Local', name: '', model: 'kokoro', format: 'mp3', voiceHint: 'Kokoro - Local voice (default: af_bella).', voices: [], builtin: true, local: true, baseUrl: 'http://127.0.0.1:8880', directives: { tags: 'unsupported', breaks: 'unsupported', breakMode: 'unknown', reasonTags: '', reasonBreaks: '' } },
];

export function isFreeModel(model) {
  return typeof model === 'string' && /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*:free$/i.test(model);
}

export function providerIdFor(model) {
  return 'custom-' + String(model).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function normalizeProvider(p) {
  if (!p || typeof p !== 'object') return null;
  const model = typeof p.model === 'string' ? p.model.trim() : '';
  if (!isFreeModel(model)) return null;
  if (!FORMATS.includes(p.format)) return null;
  const label = typeof p.label === 'string' && p.label.trim() ? p.label.trim().slice(0, 40) : model.split('/')[0];
  const name = typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '';
  const voiceHint = typeof p.voiceHint === 'string' ? p.voiceHint.trim().slice(0, 200) : '';
  return { id: providerIdFor(model), label, name, model, format: p.format, voiceHint, builtin: false, directives: { ...DIRECTIVE_DEFAULTS } };
}

export function directiveSupport(provider) {
  const d = provider && typeof provider === 'object' ? provider.directives : null;
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  return {
    tags: pick(d && d.tags, DIRECTIVE_TAGS, DIRECTIVE_DEFAULTS.tags),
    breaks: pick(d && d.breaks, DIRECTIVE_BREAKS, DIRECTIVE_DEFAULTS.breaks),
    breakMode: pick(d && d.breakMode, DIRECTIVE_BREAK_MODES, DIRECTIVE_DEFAULTS.breakMode),
    reasonTags: d && typeof d.reasonTags === 'string' ? d.reasonTags : DIRECTIVE_DEFAULTS.reasonTags,
    reasonBreaks: d && typeof d.reasonBreaks === 'string' ? d.reasonBreaks : DIRECTIVE_DEFAULTS.reasonBreaks,
  };
}

function dedupe(list) {
  const seen = new Set(BUILTIN_PROVIDERS.map((p) => p.model));
  const out = [];
  for (const p of list) {
    if (seen.has(p.model)) continue;
    seen.add(p.model);
    out.push(p);
  }
  return out;
}

export function allProviders(custom) {
  const list = Array.isArray(custom) ? custom.map(normalizeProvider).filter(Boolean) : [];
  return [...BUILTIN_PROVIDERS, ...dedupe(list)];
}

export function loadCustomProviders(storage) {
  try {
    const raw = storage.getItem(CUSTOM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return dedupe(parsed.map(normalizeProvider).filter(Boolean));
  } catch {
    return [];
  }
}

export function saveCustomProviders(storage, list) {
  try {
    const clean = dedupe((Array.isArray(list) ? list : []).map(normalizeProvider).filter(Boolean));
    storage.setItem(CUSTOM_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export function getProvider(list, id) {
  return list.find((p) => p.id === id) || list[0];
}

export function providerLabel(p) {
  return p.name ? p.label + ' \u00b7 ' + p.name : p.label;
}

// What the reader header shows: the chosen voice name, "Random" when no voice is
// stored, "Custom ID" for an id that matches no listed voice.
export function voiceLabel(p, voice) {
  const list = p && Array.isArray(p.voices) ? p.voices : [];
  if (voice === '' || voice == null) return list.length ? 'Random' : providerLabel(p);
  const named = list.find((v) => v && typeof v === 'object' && v.id === voice);
  if (named) return named.name;
  if (list.includes(voice)) return voice;
  return 'Custom ID';
}
