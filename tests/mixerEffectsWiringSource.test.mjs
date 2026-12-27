import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const loopAt = panel.indexOf('aria-label="Loop the music until the end of the voice"');
const loop = panel.slice(panel.lastIndexOf('<button', loopAt), panel.indexOf('</button>', loopAt) + '</button>'.length);

const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const fadeAt = gestures.indexOf('const onFadeHandleUp');
const fade = gestures.slice(fadeAt, gestures.indexOf('return { onFadeHandleDown'));

test('Loop writes its param key and the plan is rebuilt on change', () => {
  assert.match(loop, /loop: !prev\.loop/);
  const effect = panel.slice(panel.indexOf('Push the committed clips and tracks into the engine'));
  assert.ok(effect.includes('engine.setClips(buildClipItems(), buildClipTracks())'), 'setClips must run on params change');
});

test('the fade handles write their param keys', () => {
  assert.match(fade, /fadeInSec: value/);
  assert.match(fade, /fadeOutSec: value/);
});

test('the Duck control stays switchable and carries its title', () => {
  const duckAt = panel.indexOf('aria-label="Duck the music under the voice"');
  const duck = panel.slice(panel.lastIndexOf('<button', duckAt), panel.indexOf('</button>', duckAt) + '</button>'.length);
  assert.ok(!duck.includes('disabled'), 'Duck button must not be disabled when it is on');
  assert.ok(!panel.includes('Not available in the live preview yet.'), 'the old not-available title is gone');
  assert.ok(panel.includes('title="Duck"'), 'expected the constant Duck title');
});