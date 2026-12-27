import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('mixView rulerTicks and clipView are imported', () => {
  assert.match(draw, /import \{ rulerTicks \} from '\.\/mixView\.js'/);
  assert.ok(panel.includes('drawRuler') && panel.includes("from './mixerDraw.js'"));
  assert.match(panel, /from '\.\/clipView\.js'/);
  assert.ok(panel.includes('Math.round(mixSec * voiceInfo.rate)'));
  assert.equal(panel.includes('fullView(voiceInfo.total)'), false);
});

test('setMixView is the only writer of the view state and ref', () => {
  assert.equal((panel.match(/setMixViewState\(/g) || []).length, 1);
  assert.equal((panel.match(/mixViewRef\.current =/g) || []).length, 1);
  assert.ok(panel.includes('const setMixView = (next) => {'));
  assert.ok(panel.includes('mixViewRef.current = next;'));
  assert.ok(panel.includes('setMixViewState(next);'));
});

test('pxPerSec, secToX and xToSec are each defined once', () => {
  assert.equal((panel.match(/const pxPerSec =/g) || []).length, 1);
  assert.equal((panel.match(/const secToX =/g) || []).length, 1);
  assert.equal((panel.match(/const xToSec =/g) || []).length, 1);
  assert.equal((panel.match(/const viewSec =/g) || []).length, 1);
});

test('playhead is conditional on being inside the view', () => {
  assert.ok(panel.includes('position >= viewNow.startSec'));
  assert.ok(panel.includes('{playheadVisible ? <div className="mixer-playhead"'));
  assert.ok(panel.includes('secToX(position, 100)'));
});