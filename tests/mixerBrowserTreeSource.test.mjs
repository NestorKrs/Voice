import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: the dock must not write, fetch or request speech, and the
// panel must not either. The old tree helpers, roles, popup strings, drag
// ghost and browserOpen deps were all popup-only and are retired.

const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('library and panel stay read-only with no speech', () => {
  for (const src of [lib, panel]) {
    assert.ok(!src.includes('createWritable'), 'no createWritable');
    assert.ok(!src.includes('fetch('), 'no fetch');
    assert.ok(!src.includes('requestSpeech'), 'no requestSpeech');
    assert.ok(!src.includes('speak('), 'no speak(');
    assert.ok(!src.includes('counter'), 'no counter');
  }
});