import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const mixer = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const marker = readFileSync(new URL('../src/markerOverlay.js', import.meta.url), 'utf8');

test('App computes cut markers read-only from the stored record and passes them to the Mixer', () => {
  assert.ok(/<MixerPanel scopeOptions=\{mixerVoiceOptions\}[^>]*cutMarkers=\{mixerCutMarkers\}/.test(app), 'MixerPanel receives cutMarkers');
  assert.match(app, /import \{ STORE_KEY, audioKeyFrom \} from '\.\/clipMarkerStore\.js';/);
  const block = app.slice(app.indexOf('const [mixerCutMarkers'));
  assert.ok(!block.slice(0, 3000).includes('.save('), 'the Mixer path never saves the marker store');
  assert.ok(block.includes('markersFromStoredRecord('), 'the markers are read from the stored record');
  assert.ok(!block.slice(0, 3000).includes('loadEditorAudio'), 'the marker path never decodes audio');
  assert.ok(!block.slice(0, 3000).includes('decodeChunk'), 'the marker path never calls decodeChunk');
  assert.ok(block.includes('audioKeyFrom(keysUsed)'), 'the clip editor key function is reused');
});

test('MixerPanel imports the overlay and renders it inside the voice lane', () => {
  assert.match(mixer, /import \{ markerOverlay \} from '\.\/markerOverlay\.js';/);
  assert.ok(mixer.includes('cutMarkers = { samples: [], rate: 1 }'), 'the prop has a safe default');
  const laneAt = mixer.indexOf('className="mixer-lane" onClick={seekAt} onDoubleClick={showFullView}');
  const overlayAt = mixer.indexOf('className="edit-cutmarks"');
  assert.ok(overlayAt > laneAt, 'the overlay is inside the voice lane element');
  assert.ok(mixer.includes('markerOverlay({ markers: cutMarkers.samples'), 'the markers go through the pure helper');
  assert.ok(mixer.includes('className="edit-cutmark"'), 'one span per marker');
});

test('the overlay is non-interactive and the marker colour is the amber one', () => {
  const block = css.slice(css.indexOf('.edit-cutmarks {'));
  assert.ok(block.includes('pointer-events: none'), 'the overlay must not swallow lane clicks');
  assert.ok(css.includes('.edit-cutmark b'), 'the marker shows a number flag');
  assert.ok(marker.includes('#e9b25f') || css.includes('--marker, #e9b25f'), 'the amber marker colour');
});