import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the track volume slider shares the pill-slider wrapper class', () => {
  const at = panel.indexOf('aria-label="Voice volume"');
  assert.ok(at > -1, 'expected the voice volume slider');
  const open = panel.lastIndexOf("className={'pill-slider mixer-volume'", at);
  assert.ok(open > -1, 'expected the muted-state wrapper before the slider');
  assert.ok(panel.slice(open, at).includes('mixer-volume-muted'), 'the wrapper must add muted styling');
});

test('no mixer slider wrapper carries the bare slider class that positions it absolutely', () => {
  const at = panel.indexOf('aria-label="Voice volume"');
  const open = panel.lastIndexOf('<div className="', at);
  const name = panel.slice(open + '<div className="'.length, panel.indexOf('"', open + '<div className="'.length));
  assert.equal(name.split(' ').includes('slider'), false, 'the track wrapper must not carry the bare slider class: ' + name);
});

test('the Mixer renders no transport slider of its own', () => {
  assert.equal(panel.includes('aria-label="Seek"'), false, 'the Mixer must not render its own seek slider');
  assert.equal(panel.includes('aria-label="Preview volume"'), false, 'the Mixer must not render its own volume slider');
  assert.equal(panel.includes('type="range"'), true, 'the Mixer still renders the track volume sliders');
});

test('no range input rule gives an input a viewport-sized width or height', () => {
  const rangeRules = css.match(/[^{}]*input\[type="range"\][^{}]*\{[^}]*\}/g) || [];
  assert.ok(rangeRules.length > 0, 'expected the shared range rules');
  for (const rule of rangeRules) {
    assert.equal(/width:\s*\d+(vw|vh)/.test(rule), false, 'viewport width on a range input: ' + rule.trim());
    assert.equal(/height:\s*\d+(vw|vh)/.test(rule), false, 'viewport height on a range input: ' + rule.trim());
  }
});