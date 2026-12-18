import test from 'node:test';
import assert from 'node:assert/strict';
import { eventLevel } from '../src/eventLevel.js';

test('info messages stay info', () => {
  const info = [
    'Clip editor closed',
    'Space: pause',
    'Resized panels',
    'Seek +5 s',
    'Mixer saved',
    'Settings saved. Press Narrate to use them.',
    'Mixer export saved: wav, 12 s',
    'box: ignored: not-sfx',
  ];
  info.forEach((s) => assert.equal(eventLevel(s), 'info', s));
});

test('error words are errors', () => {
  const errors = [
    'Chunk 3 failed: HTTP 429',
    'Save failed: disk full',
    'Daily cap reached',
    'Could not reach https://example.test/',
    'Sample failed to play (decode) from x.',
    'Samples not found (HTTP 404) at y.',
  ];
  errors.forEach((s) => assert.equal(eventLevel(s), 'error', s));
});

test('non-strings are info', () => {
  assert.equal(eventLevel(42), 'info');
  assert.equal(eventLevel(null), 'info');
  assert.equal(eventLevel(undefined), 'info');
});