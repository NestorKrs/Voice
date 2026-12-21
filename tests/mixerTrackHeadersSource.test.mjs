import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');

const count = (needle) => panel.split(needle).length - 1;

test('the 208px track row column is the grid and the head stretches', () => {
  assert.match(css, /\.mixer-track-row \{[^}]*grid-template-columns: var\(--lane-head-w\) minmax\(0, 1fr\)/);
  assert.match(css, /\.mixer-track-head \{[^}]*align-self: stretch/);
  assert.match(css, /\.mixer-track-head \{[^}]*height: auto/);
});

test('every old lane control appears exactly once and its handler is unchanged', () => {
  const expected = [
    "aria-label={params.voiceGain === 0 ? 'Unmute voice' : 'Mute voice'}",
    'aria-label="Voice volume"',
    'aria-label={sfxMasterGain === 0 ? \'Unmute SFX\' : \'Mute SFX\'}',
    'aria-label="SFX volume"',
    'aria-label="Remove effects"',
    'aria-label="Duck the effects under the voice"',
    'aria-label="Remove music"',
    'aria-label="Duck the music under the voice"',
    'aria-label="Loop the music until the end of the voice"',
    'aria-label="Remove video"',
    'aria-label={videoMuted ? \'Unmute video audio\' : \'Mute video audio\'}',
    'aria-label="Video volume"',
  ];
  for (const needle of expected) assert.equal(count(needle), 1, `expected one occurrence: ${needle}`);
});

test('the under-lane controls row is gone', () => {
  assert.equal((panel.match(/className="mixer-track-controls"/g) || []).length, 0);
});

test('the toolbar row follows the lanes and keeps loop and the range toggle (folder moved to rail)', () => {
  const mixRow = panel.indexOf('className="mixer-mix-row"');
  const ruler = panel.indexOf('className="mixer-ruler edit-ruler"');
  const clipTimeRow = panel.indexOf('className="clip-time-row"');
  const lanes = panel.indexOf('className="mixer-lanes"');
  assert.ok(mixRow > -1 && ruler > -1 && clipTimeRow > -1 && lanes > -1, 'expected all elements');
  assert.ok(clipTimeRow < ruler && ruler < lanes && lanes < mixRow, 'the order must be clip-time-row < ruler < lanes < mixRow');
  // The folder button moved out of the toolbar; the library lives in its own bar
  assert.equal((panel.match(/<button[^>]*aria-label="Audio library"/g) || []).length, 0, 'no audio library button in the mix row');
  assert.ok(lib.includes('aria-label="Audio library"'), 'the library bar keeps the aria label');
  assert.equal((panel.match(/<button[^>]*aria-label="Folder panel"/g) || []).length, 0, 'the old folder button is gone');
  for (const label of ['Loop playback', 'Toggle the range']) {
    assert.equal(count(`aria-label="${label}"`), 1, `toolbar button: ${label}`);
  }
  for (const label of ['Undo', 'Redo', 'Zoom out', 'Zoom in']) {
    assert.equal(count(`aria-label="${label}"`), 0, `toolbar button must be gone: ${label}`);
  }
  assert.ok(panel.includes('zoomIn:') && panel.includes('zoomOut:'), 'zoom stays on the controlRef handle');
});

test('the playhead is one element and the short head stretches to the collapsed lane height', () => {
  assert.equal((panel.match(/className="mixer-playhead"/g) || []).length, 1, 'one playhead element');
  assert.ok(panel.includes('mixer-lane-collapsed'), 'collapsed class applied');
  const collapsed = css.split('\n').find((l) => l.startsWith('.mixer-lane-collapsed {'));
  assert.ok(collapsed, 'collapsed lane rule exists');
  assert.ok(!collapsed.includes('height:'), 'collapsed lane has no fixed height');
  assert.match(css, /\.mixer-track-head \{[^}]*align-self: stretch/);
  assert.match(css, /\.mixer-track-head\.is-short \{[^}]*height: auto/);
  assert.equal(css.includes('.mixer-track-head.is-short .mixer-head-row'), false, 'the short head must keep its volume row visible');
  assert.match(css, /\.mixer-lane-collapsed \{[^}]*border-style: dashed/);
  assert.match(css, /\.mixer-lane-collapsed \{[^}]*border-radius: 6px/);
});

test('"Mixer saved" is logged but not rendered in the strip', () => {
  assert.ok(panel.includes("logEvent('Mixer saved')"), 'the log line stays');
  assert.equal(panel.includes("showStatus('Mixer saved'"), false, 'the in-panel success text is gone');
});