import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const sliderStart = panel.indexOf('aria-label="Offset seconds"');
const sliderOpen = panel.lastIndexOf('<div className="', sliderStart);
const sliderName = panel.slice(sliderOpen + '<div className="'.length, panel.indexOf('"', sliderOpen + '<div className="'.length));

test('the offset slider has min -60, max 60 and step 0.1', () => {
  const line = panel.slice(sliderStart - 400, sliderStart + 200);
  assert.match(line, /min="-60"/);
  assert.match(line, /max="60"/);
  assert.match(line, /step="0.1"/);
});

test('the offset slider uses the track volume slider wrapper class', () => {
  assert.ok(sliderName.split(' ').includes('mixer-volume'), 'missing mixer-volume: ' + sliderName);
  assert.ok(sliderName.split(' ').includes('pill-slider'), 'missing pill-slider: ' + sliderName);
});

test('the exact title string exists', () => {
  assert.ok(panel.includes('Positive: the music starts later. Negative: the music starts earlier and its first seconds are skipped.'), 'expected the offset title');
});

test('a double-click handler resets the offset to 0', () => {
  const line = panel.slice(sliderStart - 400, sliderStart + 120);
  assert.match(line, /onDoubleClick=\{\(\) => applyOffset\(0\)\}/);
});

test('the typed Offset input is gone', () => {
  assert.equal(panel.includes('mixer-num-offset'), false, 'the typed offset input class must be gone');
  assert.equal(panel.includes('onOffsetTyped'), false, 'the typed offset handler must be gone');
  const offsetInputs = panel.split('\n').filter((l) => l.includes('aria-label="Offset seconds"'));
  assert.equal(offsetInputs.length, 1, 'exactly one offset control');
});