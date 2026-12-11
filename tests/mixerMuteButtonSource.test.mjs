import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const headerColumn = panel.slice(panel.indexOf('className="mixer-track-heads"'), panel.indexOf('className="mixer-timeline"'));

test('both tracks render a mute button with aria-pressed', () => {
  assert.ok(headerColumn.includes('aria-pressed={params.voiceGain === 0}'), 'voice button aria-pressed');
  assert.ok(headerColumn.includes('aria-pressed={params.musicGain === 0}'), 'music button aria-pressed');
});

test('the four exact title strings exist', () => {
  for (const text of ['Mute voice', 'Unmute voice', 'Mute music', 'Unmute music']) {
    assert.ok(panel.includes("'" + text + "'"), 'missing title string: ' + text);
  }
});

test('the Settings switch markup is gone from the track headers', () => {
  assert.equal(headerColumn.includes('className="switch"'), false, 'no switch in the header column');
  assert.equal(panel.includes('className="switch"'), false, 'no switch anywhere in the panel');
});

test('the muted class sets an opacity in the CSS', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-track-muted .mixer-lane {'));
  assert.ok(rule, 'expected the .mixer-track-muted rule');
  assert.match(rule, /opacity:\s*0\.45/);
});