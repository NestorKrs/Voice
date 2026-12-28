import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

// Console errors reported by the owner in the mixer panel:
//   "Unable to preventDefault inside passive event listener invocation."
//   IndexSizeError: volume 1.02 outside [0, 1]
// These pin the two fixes so neither can come back silently.

test('mixer video volume is clamped at the element and the slider max at the setter', () => {
  const video = read('MixerVideo.jsx');
  assert.match(video, /video\.volume = Math\.min\(1, Math\.max\(0, volume\)\)/);
  const panel = read('MixerPanel.jsx');
  assert.match(panel, /const setVideoAudioVolume = \(value\) => setVideoVolume\(Math\.min\(1\.5, Math\.max\(0, value\)\)\)/);
});

test('reader and editor ctrl+wheel use native non-passive listeners', () => {
  const app = read('App.jsx');
  const view = read('TextReadView.jsx');
  const wheelReads = [...app.matchAll(/addEventListener\('wheel', onWheel, \{ passive: false \}\)/g)]
    .concat([...view.matchAll(/addEventListener\('wheel', onWheel, \{ passive: false \}\)/g)]);
  assert.ok(wheelReads.length >= 2, 'expected two native non-passive wheel listeners');
  // No React onWheel handler may call preventDefault; the root listener can be passive.
  const reactHandlers = `${app}\n${view}`.match(/onWheel=\{/g) || [];
  assert.equal(reactHandlers.length, 0, 'the text surfaces still have a React onWheel handler');
});