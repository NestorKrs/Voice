import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const loopAt = panel.indexOf('aria-label={"Loop track " + track.track}');
const loop = panel.slice(panel.lastIndexOf('<button', loopAt), panel.indexOf('</button>', loopAt) + '</button>'.length);

test('Loop writes its track key and the clips follow, and the engine is pushed', () => {
  assert.ok(loop.includes("entry.track === track.track ? { ...entry, loop: !entry.loop }"), 'the track loop toggles');
  assert.ok(loop.includes("clip.track === track.track ? { ...clip, loop: !track.loop }"), 'the clips follow');
  assert.ok(panel.includes('engine.setClips(engineItems(), engineTracks())'), 'setClips runs on every engine push');
});

test('the fade handles write their param keys', () => {
  assert.ok(panel.includes('const onSfxFadeUp'), 'the fade up handler exists');
  const fade = panel.slice(panel.indexOf('const onSfxFadeUp'), panel.indexOf('const onSfxFadeCancel'));
  assert.ok(fade.includes('fadeInSec'), 'fade-in commit');
  assert.ok(fade.includes('fadeOutSec'), 'fade-out commit');
  assert.ok(fade.includes('commitClipRecord'), 'the fade commit uses the clip commit helper');
});

test('the Duck control stays switchable and carries its title', () => {
  const duckAt = panel.indexOf('aria-label="Duck the music under the voice"');
  const duck = panel.slice(panel.lastIndexOf('<button', duckAt), panel.indexOf('</button>', duckAt) + '</button>'.length);
  assert.ok(!duck.includes('disabled'), 'Duck button must not be disabled when it is on');
  assert.ok(!panel.includes('Not available in the live preview yet.'), 'the old not-available title is gone');
  assert.ok(panel.includes("title={'Duck track ' + track.track}"), 'expected the numbered Duck title');
});