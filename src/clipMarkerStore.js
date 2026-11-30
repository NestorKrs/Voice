export const STORE_KEY = 'voice.clipMarkers.v1';
export const MAX_ENTRIES = 50;

const MAX_NAME_LENGTH = 60;

export function audioKeyFrom(keys) {
  const source = keys.join('|') + '-' + keys.length;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash = Math.imul(hash ^ source.charCodeAt(i), 0x01000193);
  }
  return 'a' + (hash >>> 0).toString(16).padStart(8, '0');
}

function emptyState() {
  return { v: 1, items: [] };
}

function readState(storage) {
  let raw;
  try {
    raw = storage.getItem(STORE_KEY);
  } catch {
    return emptyState();
  }
  if (typeof raw !== 'string' || raw === '') return emptyState();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyState();
  }
  if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.items)) return emptyState();
  return {
    v: 1,
    items: parsed.items.filter((item) => item && typeof item === 'object'),
  };
}

function writeState(storage, state) {
  try {
    storage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function cleanNames(names, count) {
  const source = Array.isArray(names) ? names : [];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const name = source[i];
    out.push(typeof name === 'string' ? name.slice(0, MAX_NAME_LENGTH) : '');
  }
  return out;
}

function cleanFades(fades, count) {
  const source = Array.isArray(fades) ? fades : [];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const fade = source[i];
    out.push(fade && Number.isInteger(fade.inN) && Number.isInteger(fade.outN)
      && fade.inN >= 0 && fade.outN >= 0 ? { inN: fade.inN, outN: fade.outN } : { inN: 0, outN: 0 });
  }
  return out;
}

function validNames(names, count) {
  return Array.isArray(names) && names.length === count
    && names.every((name) => typeof name === 'string');
}

function validFades(fades, count) {
  return Array.isArray(fades) && fades.length === count
    && fades.every((fade) => fade && typeof fade === 'object'
      && Number.isInteger(fade.inN) && Number.isInteger(fade.outN)
      && fade.inN >= 0 && fade.outN >= 0);
}

function validMarkers(markers, total) {
  if (!Array.isArray(markers)) return false;
  let previous = 0;
  for (const marker of markers) {
    if (!Number.isInteger(marker)) return false;
    if (marker < 1 || marker > total - 1 || marker <= previous) return false;
    previous = marker;
  }
  return true;
}

export function createMarkerStore(storage) {
  function load(audioKey, total) {
    const item = readState(storage).items.find((entry) => entry.k === audioKey);
    if (!item || item.total !== total || !validMarkers(item.markers, total)) return null;
    const count = item.markers.length + 1;
    return {
      markers: item.markers.slice(),
      names: validNames(item.names, count) ? item.names.slice() : [],
      fades: validFades(item.fades, count) ? item.fades.map((fade) => ({ inN: fade.inN, outN: fade.outN })) : [],
    };
  }

  function remove(audioKey) {
    const state = readState(storage);
    state.items = state.items.filter((entry) => entry.k !== audioKey);
    return writeState(storage, state);
  }

  function clear() {
    return writeState(storage, emptyState());
  }

  function save(audioKey, total, rate, markers, names, fades) {
    if (!Array.isArray(markers) || markers.length === 0) return remove(audioKey);
    const count = markers.length + 1;
    const state = readState(storage);
    state.items = state.items.filter((entry) => entry.k !== audioKey);
    state.items.push({
      k: audioKey,
      total,
      rate,
      markers: markers.slice(),
      names: cleanNames(names, count),
      fades: cleanFades(fades, count),
    });
    if (state.items.length > MAX_ENTRIES) {
      state.items = state.items.slice(state.items.length - MAX_ENTRIES);
    }
    return writeState(storage, state);
  }

  return { load, save, remove, clear };
}
