import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports the engine and the plan helpers and builds the engine items', () => {
  assert.match(panel, /import \{ DEFAULT_PARAMS, normalizeParams \} from '\.\/mixPlan\.js'/);
  assert.match(panel, /import \{ createMixEngine \} from '\.\/mixEngine\.js'/);
  assert.ok(panel.includes('createMixEngine('), 'createMixEngine must be called');
  assert.equal(panel.includes('buildMixPlan('), false, 'buildMixPlan is gone');
  assert.ok(panel.includes('engineItems()'), 'engineItems builds the clips');
  assert.ok(panel.includes('engineTracks()'), 'engineTracks builds the tracks');
  assert.ok(panel.includes('normalizeParams('), 'normalizeParams must be called');
  assert.equal(panel.includes('clampStartSec('), false, 'clampStartSec is gone');
});

test('the clips are pushed into the engine from the effect', () => {
  const at = panel.indexOf('engine.setClips(engineItems(), engineTracks())');
  assert.ok(at > -1, 'setClips exists');
  const effect = panel.slice(Math.max(0, at - 4000), at + 200);
  assert.ok(effect.includes('engine.setClips(engineItems(), engineTracks())'), 'setClips runs in the effect');
  assert.ok(effect.includes('[clips, tracks, voiceInfo, redraw]'), 'the effect reruns when clips/tracks/voice/redraw change');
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

test('the drag handler commits via commitClipRecord with edgeCropMove', () => {
  const drag = panel.slice(panel.indexOf('const onSfxBlockMove'), panel.indexOf('const onSfxBlockCancel'));
  assert.ok(drag.includes('commitClipRecord('), 'the drag must commit via commitClipRecord');
  assert.ok(drag.includes('edgeCropMove({'), 'the drag must use edgeCropMove');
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