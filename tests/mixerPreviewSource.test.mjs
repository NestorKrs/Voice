import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports createMixEngine, buildMixPlan, normalizeParams, parseOffsetTime and clampStartSec', () => {
  assert.match(panel, /import \{ DEFAULT_PARAMS, normalizeParams, clampStartSec, parseOffsetTime, buildMixPlan \} from '\.\/mixPlan\.js'/);
  assert.match(panel, /import \{ createMixEngine \} from '\.\/mixEngine\.js'/);
  assert.ok(panel.includes('createMixEngine('), 'createMixEngine must be called');
  assert.ok(panel.includes('buildMixPlan('), 'buildMixPlan must be called');
  assert.ok(panel.includes('normalizeParams('), 'normalizeParams must be called');
  assert.ok(panel.includes('parseOffsetTime('), 'parseOffsetTime must be called');
  assert.ok(panel.includes('clampStartSec('), 'clampStartSec must be called');
});

test('setPlan is called on every params change', () => {
  const effect = panel.slice(panel.indexOf('One params state drives the plan'));
  assert.ok(effect.includes('engine.setPlan(plan)'), 'setPlan must be called');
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

test('the drag handler clamps with clampStartSec', () => {
  const drag = panel.slice(panel.indexOf('const onMusicDrag ='), panel.indexOf('const seekAt ='));
  assert.ok(drag.includes('applyOffset(seconds)'), 'the drag must apply the offset');
  const apply = panel.slice(panel.indexOf('const applyOffset ='), panel.indexOf('const onOffsetTyped ='));
  assert.ok(apply.includes('clampStartSec('), 'applyOffset must clamp with clampStartSec');
});

test('requestAnimationFrame is cancelled in a cleanup', () => {
  assert.ok(panel.includes('requestAnimationFrame(tick)'), 'a rAF loop must run');
  assert.ok(panel.includes('cancelAnimationFrame(raf)'), 'the rAF must be cancelled');
});

test('the mix row and transport classes exist in App.css', () => {
  for (const name of ['mixer-mix-row', 'mixer-mix-label', 'mixer-num', 'mixer-offset-error', 'mixer-transport', 'mixer-readout']) {
    assert.ok(css.includes('.' + name + ' {'), name + ' must be defined in App.css');
  }
});