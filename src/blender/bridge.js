export const BLENDER_URL = 'http://127.0.0.1:5181/v1/clip';

export async function pushToBlender({ wav, name, text = '', extra = {}, fetchImpl = fetch }) {
  const query = new URLSearchParams({ name, text, place: 'playhead', ...extra });
  let response;
  try {
    response = await fetchImpl(`${BLENDER_URL}?${query}`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: wav,
      signal: AbortSignal.timeout(35000),
    });
  } catch (e) {
    throw new Error(e.name === 'TimeoutError' ? 'Blender did not answer' : 'Blender is not listening');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.ok) throw new Error(result.error || `Blender error ${response.status}`);
  return result;
}