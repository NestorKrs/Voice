// Local Kokoro engine: base URL is fixed to the local server only.
// No API key, no Authorization header, no :free model check.
const KOKORO_BASE_URL = 'http://127.0.0.1:8880';

// GET /v1/audio/voices. Accepts a "voices" array of strings or of objects
// with "id". Returns a flat array of voice id strings.
export async function fetchKokoroVoices({ signal, fetchImpl } = {}) {
  const f = fetchImpl || globalThis.fetch;
  const res = await f(`${KOKORO_BASE_URL}/v1/audio/voices`, { signal });
  if (!res.ok) throw new Error('Kokoro is not reachable');
  const json = await res.json();
  const list = Array.isArray(json.voices) ? json.voices : (Array.isArray(json) ? json : []);
  return list.map((v) => (v && typeof v === 'object' && typeof v.id === 'string') ? v.id : (typeof v === 'string' ? v : null)).filter(Boolean);
}

// POST /v1/audio/speech with JSON {model: "kokoro", input, voice, response_format: "mp3"}.
// The response body is raw audio bytes. No key, no retries, no OpenRouter.
export async function requestKokoroSpeech({ input, voice, fetchImpl, signal } = {}) {
  const f = fetchImpl || globalThis.fetch;
  const body = JSON.stringify({ model: 'kokoro', input, voice, response_format: 'mp3' });
  let res;
  try {
    res = await f(`${KOKORO_BASE_URL}/v1/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal,
    });
  } catch (e) {
    return { ok: false, error: { kind: 'network', message: 'Kokoro is not reachable' }, attempts: 0 };
  }
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    return { ok: false, error: { kind: 'error', status: res.status, message: msg || 'Kokoro is not reachable' }, attempts: 0 };
  }
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.byteLength === 0) {
    return { ok: false, error: { kind: 'empty_audio', message: 'Empty audio response.' }, attempts: 0 };
  }
  return { ok: true, bytes, attempts: 0 };
}
