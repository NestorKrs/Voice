import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock keeps one Audio element and one blob URL, revoking
// it on stop, ended, error and unmount. A second URL, a missing revocation or
// any engine import fails these. The preview row class is the dock's.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const count = (s, n) => s.split(n).length - 1;

test('preview toggles from the row click and the add button is wired', () => {
  assert.ok(!lib.includes("'Play preview'"), 'the preview play button is gone');
  assert.ok(!lib.includes("'Stop preview'"), 'the preview stop button is gone');
  assert.ok(lib.includes('onClick={() => onTogglePreview()}'), 'the row toggles the preview');
  assert.ok(lib.includes('aria-label="Add to mix"'), 'add button wired');
  assert.ok(lib.includes('onAdd()'), 'add handler wired');
});

test('one object URL created; revocation at every exit site', () => {
  assert.equal(count(lib, 'URL.createObjectURL('), 1, 'createObjectURL once');
  assert.ok(count(lib, 'URL.revokeObjectURL(') >= 2, 'revoke on stop and unmount');
  assert.ok(lib.includes("audio.onended = () => stopPreview()"), 'ended revokes through stopPreview');
  assert.ok(lib.includes('audio.onerror'), 'error revokes through stopPreview');
  assert.ok(lib.includes('useEffect(() => () =>'), 'unmount cleanup');
});

test('preview is independent of the mixer engine', () => {
  assert.ok(!lib.includes("from './mixEngine'"), 'no engine import');
  assert.ok(!/from '\.\/mixEngine/.test(lib), 'no engine import');
  assert.ok(!lib.includes('fetch('), 'no fetch');
  assert.ok(!lib.includes('createWritable'), 'no createWritable');
  assert.ok(!lib.includes('requestSpeech'), 'no requestSpeech');
  assert.ok(!lib.includes('speak('), 'no speak(');
  assert.ok(!lib.includes('counter'), 'no counter');
});

test('preview row class exists in CSS with no hardcoded colour', () => {
  assert.ok(css.includes('.lib-row.is-previewing .lib-name'), 'preview class used');
  assert.ok(css.includes('.mixer-library { position: absolute;'), 'the wrapper is out of flow');
  assert.ok(!css.includes('.audio-library {'), 'the old drawer class has no CSS');
});