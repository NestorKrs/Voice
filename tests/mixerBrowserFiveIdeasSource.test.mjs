import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock lists and reconnects recents, and marks a file in
// use with a teal dot and its exact reason. The old expanded-folder/scroll
// persistence, double-click/type-to-jump and fixed 300px panel were
// popup-only and are retired.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('recent folders are listed and reconnectable', () => {
  assert.ok(lib.includes('.listRecents()'), 'recents listed');
  assert.ok(lib.includes('.addRecent(handle, handle.name)'), 'opened folder becomes recent');
  assert.ok(lib.includes('openRecent(item)'), 'recent click reconnects');
  assert.ok(lib.includes('title="Recent folders"'), 'recents menu button');
});

test('used files get the teal dot with its exact reason', () => {
  assert.ok(lib.includes("'Used as music'"), 'music reason');
  assert.ok(lib.includes("'Used as sound effect'"), 'sfx reason');
  assert.ok(lib.includes("' x' + count"), 'repeat marker');
  assert.ok(css.includes('.lib-used'), 'dot class');
  assert.ok(css.includes('background: var(--accent)'), 'dot is teal');
});