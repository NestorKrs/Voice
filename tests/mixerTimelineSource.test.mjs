import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('MixerPanel imports peaksForRange and buildPeaks from waveformPeaks.js', () => {
  assert.match(panel, /import \{ buildPeaks, peaksForRange \} from '\.\/waveformPeaks\.js'/);
  assert.ok(panel.includes('buildPeaks('), 'buildPeaks must be called');
  assert.ok(panel.includes('peaksForRange('), 'peaksForRange must be called');
});

test('MixerPanel draws each lane on a canvas', () => {
  assert.ok(panel.includes('getContext(\'2d\')'), 'a 2d canvas context must be used');
  assert.ok((panel.match(/<canvas /g) || []).length >= 2, 'one canvas per lane');
});

test('the scope is auto-selected and loaded in an effect, once', () => {
  assert.match(panel, /useEffect\(\(\) => \{/);
  assert.ok(panel.includes('autoScopeRef'), 'an auto-load guard ref must exist');
  const effect = panel.slice(panel.indexOf('autoScopeRef.current !== null'));
  assert.ok(effect.includes('loadVoiceInto(first)'), 'the first scope must be loaded');
});

test('the new mixer classes exist in MixerPanel.jsx and App.css', () => {
  for (const name of ['mixer-bar', 'mixer-timeline', 'mixer-ruler', 'mixer-track', 'mixer-track-head', 'mixer-lane', 'mixer-lane-empty', 'mixer-playhead']) {
    assert.ok(panel.includes('className="' + name) || panel.includes('className={' + name), name + ' must be used in MixerPanel.jsx');
    assert.ok(css.includes('.' + name + ' {'), name + ' must be defined in App.css');
  }
});

test('the empty voice and music lines are conditional renders, not empty boxes', () => {
  assert.ok(panel.includes('{voiceInfo ? null : <div className="mixer-lane-empty">'), 'voice empty hint must be conditional');
  assert.ok(panel.includes('{musicInfo ? null : <div className="mixer-lane-empty">'), 'music empty hint must be conditional');
});

test('MixerPanel.jsx still has no fetch, speak or requestSpeech', () => {
  assert.ok(!panel.includes('fetch('), 'no fetch');
  assert.ok(!/\bspeak\b/.test(panel), 'no speak');
  assert.ok(!panel.includes('requestSpeech'), 'no requestSpeech');
});