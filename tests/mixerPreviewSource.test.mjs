import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

test('MixerPanel imports createMixEngine, normalizeParams and clampStartSec and builds clips', () => {
  assert.match(panel, /import \{ DEFAULT_PARAMS, normalizeParams, clampStartSec \} from '\.\/mixPlan\.js'/);
  assert.match(panel, /import \{ createMixEngine \} from '\.\/mixEngine\.js'/);
  assert.ok(panel.includes('createMixEngine('), 'createMixEngine must be called');
  assert.equal(panel.includes('buildMixPlan('), false, 'buildMixPlan is gone');
  assert.ok(panel.includes('buildClipItems()'), 'buildClipItems must be called');
  assert.ok(panel.includes('buildClipTracks()'), 'buildClipTracks must be called');
  assert.ok(panel.includes('normalizeParams('), 'normalizeParams must be called');
  assert.ok(panel.includes('clampStartSec('), 'clampStartSec must be called');
});

test('the clips are pushed into the engine on every params change', () => {
  const effect = panel.slice(panel.indexOf('Push the committed clips and tracks into the engine'));
  assert.ok(effect.includes('engine.setClips(buildClipItems(), buildClipTracks())'), 'setClips must be called');
  assert.ok(effect.includes('[sfxClips, voiceInfo, musicInfo, redraw, params, sfxMasterGain, sfxDuck]'), 'the effect must rerun on params and lane changes');
});

test('close() is called inside an effect cleanup', () => {
  assert.ok(panel.includes('engineRef.current.close()'), 'the engine must be closed');
  const cleanups = panel.match(/return \(\) => \{[\s\S]*?engineRef\.current\.close\(\)[\s\S]*?\};/g) || [];
  assert.ok(cleanups.length >= 1, 'close must sit inside a cleanup return');
});

test('the engine is created only when a voice is loaded', () => {
  const effect = panel.slice(panel.indexOf('Create the engine only when a voice is loaded'));
  const body = effect.slice(0, effect.indexOf('// One params state'));
  assert.ok(body.indexOf('if (!voiceInfo)') !== -1 && body.indexOf('if (!voiceInfo)') < body.indexOf('createMixEngine('), 'the voice gate must come before createMixEngine');
});

test('the drag handler commits via commitMusicClip with edgeCropMove', () => {
  const drag = gestures.slice(gestures.indexOf('const onMusicPointerMove ='), gestures.indexOf('const onMusicPointerCancel ='));
  assert.ok(drag.includes('commitMusicClip({'), 'the drag must commit via commitMusicClip');
  assert.ok(drag.includes('edgeCropMove({'), 'the drag must use edgeCropMove');
  assert.ok(drag.includes('musicStartSec'), 'commitMusicClip call must include musicStartSec');
  assert.ok(drag.includes('trimStartSec'), 'commitMusicClip call must include trimStartSec');
});

test('requestAnimationFrame is cancelled in a cleanup', () => {
  assert.ok(panel.includes('requestAnimationFrame(tick)'), 'a rAF loop must run');
  assert.ok(panel.includes('cancelAnimationFrame(raf)'), 'the rAF must be cancelled');
});

test('the mix row and transport classes exist in App.css', () => {
  for (const name of ['mixer-mix-row', 'mixer-num']) {
    assert.ok(css.includes('.' + name + ' {'), name + ' must be defined in App.css');
  }
});