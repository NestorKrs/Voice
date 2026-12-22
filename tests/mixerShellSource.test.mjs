import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const REASONS = [
  // 'Close the clip editor first.' is gone: the Tag library button is hidden while the clip editor is open.
  'Close the Mixer first.',
  'Stop playback first',
];

test('App.jsx imports and renders MixerPanel', () => {
  assert.match(app, /import MixerPanel from '\.\/MixerPanel\.jsx'/);
  assert.match(app, /<MixerPanel scopeOptions=\{mixerVoiceOptions\} scopeValue=\{mixerScope\} onScopeChange=\{setMixerScope\} cutMarkers=\{mixerCutMarkers\} loadVoice=\{loadMixerVoiceEntry\} selectedVoice=\{pushedVoiceId\}/);
});

test('mixerOpen is declared exactly once', () => {
  const declarations = app.match(/const \[mixerOpen, setMixerOpen\] = useState\(false\);/g) || [];
  assert.equal(declarations.length, 1);
});

test('all remaining disabled reasons appear in App.jsx', () => {
  // 'Close the Tag library first.' is gone: the header switch closes the library itself before opening a view.
  for (const reason of REASONS) {
    assert.ok(app.includes(reason), 'missing reason: ' + reason);
  }
});

test('Start Reading carries the Mixer reason', () => {
  const startReason = app.slice(app.indexOf('const startReason ='), app.indexOf('const handleProviderChange'));
  assert.ok(startReason.includes("'Close the Mixer first.'"));
});

test('MixerPanel.jsx makes no network or speech call', () => {
  assert.ok(!panel.includes('fetch('));
  assert.ok(!panel.includes('speak('));
  assert.ok(!panel.includes('requestSpeech'));
});

test('App.css lists mixer-open with the clip editor width rule', () => {
  const rule = css.slice(css.indexOf('.reader-panel.editor-open .chunk-list'));
  const block = rule.slice(0, rule.indexOf('}'));
  assert.ok(block.includes('.reader-panel.mixer-open .chunk-list'));
  assert.ok(css.includes('.columns:has(.reader-panel.mixer-open)'));
});