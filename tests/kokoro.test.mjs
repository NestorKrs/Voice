import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchKokoroVoices, requestKokoroSpeech } from '../src/kokoro.js';

test('requestKokoroSpeech posts the correct body without an Authorization header', async () => {
  let captured = null;
  const fetchImpl = async (url, opts) => {
    captured = { url, opts };
    return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
  };
  const r = await requestKokoroSpeech({ input: 'hello', voice: 'af_bella', fetchImpl });
  assert.ok(r.ok);
  assert.equal(captured.url, 'http://127.0.0.1:8880/v1/audio/speech');
  assert.equal(captured.opts.method, 'POST');
  assert.equal(captured.opts.headers['Content-Type'], 'application/json');
  assert.equal(captured.opts.headers.Authorization, undefined);
  const body = JSON.parse(captured.opts.body);
  assert.equal(body.model, 'kokoro');
  assert.equal(body.input, 'hello');
  assert.equal(body.voice, 'af_bella');
  assert.equal(body.response_format, 'mp3');
});

test('requestKokoroSpeech returns raw audio bytes', async () => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const fetchImpl = async () => new Response(bytes, { status: 200 });
  const r = await requestKokoroSpeech({ input: 'hi', voice: 'af_bella', fetchImpl });
  assert.ok(r.ok);
  assert.ok(r.bytes instanceof Uint8Array);
  assert.deepEqual([...r.bytes], [1, 2, 3, 4]);
  assert.equal(r.attempts, 0);
});

test('requestKokoroSpeech returns Kokoro is not reachable when fetch throws', async () => {
  const fetchImpl = async () => { throw new Error('connection refused'); };
  const r = await requestKokoroSpeech({ input: 'hi', fetchImpl });
  assert.equal(r.ok, false);
  assert.equal(r.error.message, 'Kokoro is not reachable');
  assert.equal(r.attempts, 0);
});

test('requestKokoroSpeech returns Kokoro is not reachable on non-ok response', async () => {
  const fetchImpl = async () => new Response(null, { status: 500 });
  const r = await requestKokoroSpeech({ input: 'hi', fetchImpl });
  assert.equal(r.ok, false);
  assert.match(r.error.message, /Kokoro is not reachable/);
  assert.equal(r.attempts, 0);
});

test('fetchKokoroVoices accepts a voices array of strings', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ voices: ['af_bella', 'af_sarah'] }), { status: 200 });
  const voices = await fetchKokoroVoices({ fetchImpl });
  assert.deepEqual(voices, ['af_bella', 'af_sarah']);
});

test('fetchKokoroVoices accepts a voices array of objects with id', async () => {
  const fetchImpl = async () => new Response(JSON.stringify({ voices: [{ id: 'af_bella' }, { id: 'af_sarah' }] }), { status: 200 });
  const voices = await fetchKokoroVoices({ fetchImpl });
  assert.deepEqual(voices, ['af_bella', 'af_sarah']);
});

test('fetchKokoroVoices throws Kokoro is not reachable on non-ok', async () => {
  const fetchImpl = async () => new Response(null, { status: 500 });
  await assert.rejects(fetchKokoroVoices({ fetchImpl }), /Kokoro is not reachable/);
});
