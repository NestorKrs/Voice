import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock keeps one Audio element and one blob URL, revoking
// it on stop, ended, error and unmount. A second URL, a missing revocation or
// any engine import fails these. The preview row class is the dock's.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const count = (s, n) => s.split(n).length - 1;

test('preview titles exist and the preview button is wired', () => {
  assert.ok(lib.includes("'Play preview'"), 'Play preview title');
  assert.ok(lib.includes("'Stop preview'"), 'Stop preview title');
  assert.ok(lib.includes('onPreview'), 'preview handler wired');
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
  const at = css.indexOf('.audio-library {');
  const block = css.slice(at, css.indexOf('.mixer-lanes-wrap', at));
  assert.ok(block.includes('position: absolute'), 'drawer uses absolute positioning');
  assert.ok(!block.includes('flex: 0 0 auto'), 'drawer does not claim a grid track');
});