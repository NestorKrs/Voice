import { voiceLabel, providerLabel } from './providers.js';

// Pure logic for the Models panel: the voice rows of one provider tab,
// the row that is in use, and the disabled reason while audio is playing.

export function modelVoiceChoices(provider, kokoroVoices) {
  const list = provider.id === 'kokoro' ? kokoroVoices : provider.voices;
  const items = Array.isArray(list) ? list : [];
  const named = items.filter((v) => v && typeof v === 'object' && typeof v.id === 'string');
  const plain = items.filter((v) => typeof v === 'string');
  return { named, plain };
}

export function modelInUse(tabId, rowVoice, providerId, voice) {
  return tabId === providerId && rowVoice === voice;
}

export function modelDisabledReason(isBusy) {
  return isBusy ? 'Stop playback to change the voice.' : '';
}

export function modelVoiceName(provider, voice) {
  return voiceLabel(provider, voice);
}

// Short tab/button label for a provider, matching the labels the old Settings
// offered: Fish 2.1, Fish 3, HeyGen, Kokoro. Falls back to providerLabel.
export function modelShortLabel(provider) {
  const byId = { fish: 'Fish 2.1', 'fish-s3': 'Fish 3', heygen: 'HeyGen', kokoro: 'Kokoro' };
  return byId[provider && provider.id] || providerLabel(provider);
}

// Voice validity for a stored (provider, voice) pair. The empty voice means
// Random and is always valid. A voice listed for the provider (by id or by
// plain name) is valid. A typed custom ID nothing listed matches is kept.
// Invalid: the label text ("Random", "Custom ID" or the provider label), a
// listed voice's own name used as its id, and a voice another provider offers.
// Kokoro's voices arrive from the local server later, so while its list is
// empty anything stored for it is kept.
export function modelVoiceIsValid(providers, provider, voice, kokoroVoices) {
  if (voice === '' || voice == null) return true;
  if (!provider) return true;
  const list = provider.id === 'kokoro' ? kokoroVoices : provider.voices;
  const items = Array.isArray(list) ? list : [];
  if (items.length === 0) return true;
  const byId = new Set();
  const names = new Set();
  const plain = new Set();
  for (const v of items) {
    if (v && typeof v === 'object' && typeof v.id === 'string') {
      byId.add(v.id);
      if (typeof v.name === 'string') names.add(v.name);
    } else if (typeof v === 'string') {
      plain.add(v);
    }
  }
  if (byId.has(voice) || plain.has(voice)) return true;
  const blocked = new Set([providerLabel(provider), 'Random', 'Custom ID', ...names]);
  if (blocked.has(voice)) return false;
  for (const p of providers) {
    if (p.id === provider.id) continue;
    const pl = p.id === 'kokoro' ? kokoroVoices : p.voices;
    const its = Array.isArray(pl) ? pl : [];
    for (const v of its) {
      const id = v && typeof v === 'object' ? v.id : v;
      if (typeof id === 'string' && id === voice) return false;
      if (typeof v === 'string' && v === voice) return false;
      if (v && typeof v === 'object' && typeof v.name === 'string' && v.name === voice) return false;
    }
  }
  return true;
}

// Replaces every stored pair that is invalid for its provider with that
// provider's default voice (the empty voice, i.e. Random). Returns the same
// object when nothing needs to change. A typed custom ID is kept.
export function modelStoredVoices(providers, kokoroVoices, voices) {
  const next = { ...(voices || {}) };
  let changed = false;
  for (const [id, voice] of Object.entries(voices || {})) {
    const provider = providers.find((p) => p.id === id);
    if (!provider) continue;
    if (voice !== '' && !modelVoiceIsValid(providers, provider, voice, kokoroVoices)) {
      next[id] = '';
      changed = true;
    }
  }
  return changed ? next : voices;
}
