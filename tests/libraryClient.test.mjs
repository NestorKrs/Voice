import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadManifest } from '../src/libraryClient.js';
import { libraryRoot } from '../src/libraryModel.js';

const MANIFEST = {
  version: 1,
  provider: 'heygen/heygen-voice-1-turbo:free',
  generated: '2026-12-01',
  voices: [{ id: 'nadine', label: 'Nadine', gender: 'female', clips: 1 }],
  tags: [{ id: 'happy', category: 'emotion', tag: 'happy', sentence: 'She smiled.', files: { nadine: 'nadine/happy.mp3' }, durationMs: { nadine: 1000 } }],
};

function okResponse(obj) {
  return { ok: true, status: 200, json: async () => obj };
}

test('loadManifest success returns the parsed manifest', async () => {
  const calls = [];
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://x' });
  const fetchFn = async (url) => { calls.push(url); return okResponse(MANIFEST); };
  const r = await loadManifest(root.root, fetchFn);
  assert.equal(r.ok, true);
  assert.equal(r.manifest.tags.length, 1);
  assert.equal(calls[0], 'http://x/voice/app/library/manifest.json');
});

test('loadManifest 404 gives the exact reason with root in message', async () => {
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://x404' });
  const fetchFn = async () => ({ ok: false, status: 404, json: async () => ({}) });
  const r = await loadManifest(root.root, fetchFn);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'Samples not found (HTTP 404) at http://x404/voice/app/library/manifest.json.');
});

test('loadManifest network error gives exact CORS-aware reason with root', async () => {
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://xnet' });
  const fetchFn = async () => { throw new Error('boom'); };
  const r = await loadManifest(root.root, fetchFn);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'Could not reach http://xnet/voice/app/library/. If the library is on another domain, that server must allow this page (CORS).');
});

test('loadManifest bad JSON gives a reason', async () => {
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://xbad' });
  const fetchFn = async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad'); } });
  const r = await loadManifest(root.root, fetchFn);
  assert.equal(r.ok, false);
  assert.ok(typeof r.reason === 'string' && r.reason.length > 0);
});

test('loadManifest makes one request for two calls', async () => {
  let n = 0;
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://xcache' });
  const fetchFn = async () => { n += 1; return okResponse(MANIFEST); };
  await loadManifest(root.root, fetchFn);
  await loadManifest(root.root, fetchFn);
  assert.equal(n, 1);
});

test('loadManifest passes no headers and no credentials option', async () => {
  let opts = 'unset';
  const root = libraryRoot({ baseUrl: '/voice/app/', origin: 'http://xopts' });
  const fetchFn = async (url, o) => { opts = o; return okResponse(MANIFEST); };
  await loadManifest(root.root, fetchFn);
  assert.equal(opts, undefined);
});

test('libraryClient source contains no key or auth', () => {
  const src = readFileSync(new URL('../src/libraryClient.js', import.meta.url), 'utf8');
  assert.ok(!/apiKey|authorization|bearer|secret|token/i.test(src), 'no key/auth in libraryClient');
});

test('loadManifest keys its cache by root: two roots make two requests', async () => {
  const calls = [];
  const fetchFn = async (url) => { calls.push(url); return okResponse(MANIFEST); };
  await loadManifest('http://xroot-a/library/', fetchFn);
  await loadManifest('http://xroot-b/library/', fetchFn);
  assert.deepEqual(calls, ['http://xroot-a/library/manifest.json', 'http://xroot-b/library/manifest.json']);
});
