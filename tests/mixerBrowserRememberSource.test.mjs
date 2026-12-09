import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: on the task-3 panel createBrowseStore is never imported,
// queryPermission/requestPermission never appear and there is no Reconnect
// button, so these assertions fail there. If requestPermission moved into
// the mount effect, the index comparison fails.

const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');

test('browse store imported and get/put used', () => {
  assert.ok(browser.includes("createBrowseStore"), 'imports createBrowseStore');
  assert.ok(browser.includes("from './mixBrowseStore.js'"), 'imports from mixBrowseStore');
  assert.ok(browser.includes('.get()'), 'store get used');
  assert.ok(browser.includes('.put(handle, handle.name)'), 'store put used after open');
});

test('permissions are read-only and requestPermission stays in the click handler', () => {
  assert.ok(browser.includes("queryPermission({ mode: 'read' })"), 'queryPermission read');
  const effectAt = browser.indexOf('useEffect(');
  const reqAt = browser.indexOf('requestPermission');
  assert.ok(reqAt > -1, 'requestPermission exists');
  const handlerAt = browser.indexOf('const reconnectFolder');
  assert.ok(handlerAt > -1 && handlerAt < reqAt, 'requestPermission inside reconnect handler');
  assert.ok(!(effectAt > -1 && reqAt > effectAt && browser.indexOf('const readSubfolder', effectAt) > reqAt), 'requestPermission not inside useEffect body');
  assert.ok(browser.includes('onClick={reconnectFolder}'), 'handler bound to a click');
  assert.ok(!browser.includes("'readwrite'") && !browser.includes('"readwrite"'), 'never readwrite');
  assert.ok(browser.includes("requestPermission({ mode: 'read' })"), 'requestPermission read');
});

test('reconnect strings and no writes', () => {
  assert.ok(browser.includes('Reconnect '), 'Reconnect label');
  assert.ok(browser.includes('Permission was not granted for '), 'denied message');
  assert.ok(!browser.includes('createWritable'), 'no createWritable');
});
