import test from 'node:test';
import assert from 'node:assert/strict';
import { BLENDER_URL, pushToBlender } from '../src/blender/bridge.js';

test('pushToBlender posts the WAV to BLENDER_URL with name, text and place=playhead', async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };
  const wav = new Uint8Array([1, 2, 3]);
  const result = await pushToBlender({ wav, name: 'hello-world', text: 'hello world', fetchImpl: fakeFetch });

  assert.equal(result.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${BLENDER_URL}?name=hello-world&text=hello+world&place=playhead`);
  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get('name'), 'hello-world');
  assert.equal(url.searchParams.get('text'), 'hello world');
  assert.equal(url.searchParams.get('place'), 'playhead');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers['Content-Type'], 'audio/wav');
  assert.equal(calls[0].init.body, wav);
});

test('pushToBlender rejects with "Blender is not listening" when fetch throws', async () => {
  const fakeFetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  await assert.rejects(
    () => pushToBlender({ wav: new Uint8Array([1]), name: 'x', fetchImpl: fakeFetch }),
    { message: 'Blender is not listening' },
  );
});