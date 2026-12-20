import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock must reuse the old IndexedDB store and its read-only
// permission flow, and it must never write the folder. A requestPermission
// outside the Allow click handler, or a write, fails these.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');

test('browse store imported and get/put used', () => {
  assert.ok(lib.includes("createBrowseStore"), 'imports createBrowseStore');
  assert.ok(lib.includes("from './mixBrowseStore.js'"), 'imports from mixBrowseStore');
  assert.ok(lib.includes('.get()'), 'store get used');
  assert.ok(lib.includes('.put(handle, handle.name)'), 'store put used after open');
  assert.ok(lib.includes('.addRecent('), 'recent added');
  assert.ok(lib.includes('.listRecents()'), 'recents listed');
});

test('permissions are read-only and requestPermission stays in the click handler', () => {
  assert.ok(lib.includes("queryPermission({ mode: 'read' })"), 'queryPermission read');
  const allowAt = lib.indexOf('const allowRemembered');
  const reqAt = lib.indexOf("requestPermission({ mode: 'read' })");
  assert.ok(allowAt > -1 && reqAt > allowAt, 'requestPermission in the Allow handler');
  assert.ok(!(lib.indexOf('useEffect') > -1 && reqAt > lib.indexOf('useEffect') && lib.indexOf('const loadRoot', lib.indexOf('useEffect')) > reqAt), 'requestPermission not inside the load effect');
  assert.ok(!lib.includes("'readwrite'") && !lib.includes('"readwrite"'), 'never readwrite');
});

test('permission strings and no writes', () => {
  assert.ok(lib.includes('Permission was not granted for '), 'denied message');
  assert.ok(!lib.includes('createWritable'), 'no createWritable');
  assert.ok(!lib.includes('readwrite'), 'no readwrite');
});