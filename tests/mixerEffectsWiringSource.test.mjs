import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const loopAt = panel.indexOf('aria-label="Loop"');
const loop = panel.slice(panel.lastIndexOf('<input', loopAt), panel.indexOf('>', loopAt) + 1);

const fadeAt = panel.indexOf('const onFadeHandleUp');
const fade = panel.slice(fadeAt, panel.indexOf('const onFadeHandleDoubleClick'));

test('Loop writes its param key and the plan is rebuilt on change', () => {
  assert.match(loop, /loop: e\.target\.checked/);
  const effect = panel.slice(panel.indexOf('One params state drives the plan'));
  assert.ok(effect.includes('engine.setPlan(plan)'), 'setPlan must run on params change');
});

test('the fade handles write their param keys', () => {
  assert.match(fade, /fadeInSec: value/);
  assert.match(fade, /fadeOutSec: value/);
});

test('the Duck control stays switchable and carries its title', () => {
  const duckAt = panel.indexOf('aria-label="Duck"');
  const duck = panel.slice(panel.lastIndexOf('<input', duckAt), panel.indexOf('>', duckAt) + 1);
  assert.ok(!duck.includes('disabled'), 'Duck must not be disabled when it is on');
  assert.ok(!panel.includes('Not available in the live preview yet.'), 'the old not-available title is gone');
  assert.ok(panel.includes('title="Duck the music under the voice"'), 'expected the constant Duck title');
});