import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixerPanel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rule = (selector) => css.split('\n').map((l) => l.trim()).find((l) => l.startsWith(selector + ' {'));

test('the Mixer lane header column is flat: no card border or background, same width and padding', () => {
  const head = rule('.mixer-track-head');
  assert.ok(head, '.mixer-track-head rule must exist');
  assert.ok(head.includes('border: 0'), 'no header border');
  assert.ok(head.includes('background: transparent'), 'no header background');
  assert.ok(head.includes('border-radius: 0'), 'no header card radius');
  assert.ok(head.includes('padding: 6px'), 'padding kept');
  assert.ok(head.includes('gap: 6px'), 'header gap kept');
  assert.ok(head.includes('height: auto'), 'header height kept');
  const row = rule('.mixer-track-row');
  assert.ok(row.includes('grid-template-columns: var(--lane-head-w) minmax(0, 1fr)'), 'the header column width is unchanged');
});

test('lane labels are small uppercase faint labels and values are mono 12px text-dim', () => {
  const label = rule('.mixer-track-head-name');
  assert.ok(label, '.mixer-track-head-name rule must exist');
  assert.ok(label.includes('font-size: 11px'), 'label 11px');
  assert.ok(label.includes('text-transform: uppercase'), 'label uppercase');
  assert.ok(label.includes('letter-spacing: 0.08em'), 'label tracking');
  assert.ok(label.includes('color: var(--text-faint, #6a7078)'), 'label faint');
  const value = rule('.mixer-voice-length');
  assert.ok(value, '.mixer-voice-length rule must exist');
  assert.ok(value.includes('font-family: var(--font-mono)'), 'voice length mono');
  assert.ok(value.includes('font-size: 12px'), 'voice length 12px');
  assert.ok(value.includes('color: var(--text-dim, #a0a5ac)'), 'voice length text-dim');
  assert.equal(rule('.mixer-music-length'), undefined, 'the old music length rule is gone');
});

test('the lanes are 6px apart with no divider lines between them', () => {
  const wrap = rule('.mixer-lanes-wrap');
  assert.ok(wrap, '.mixer-lanes-wrap rule must exist');
  assert.ok(wrap.includes('gap: 6px'), 'lanes 6px apart');
  const head = rule('.mixer-track-head');
  assert.ok(!head.includes('border: 1px'), 'the header is not a divider line');
  assert.equal((css.match(/\.mixer-track-head \{/g) || []).length, 1, 'one header rule');
});

test('the video preview panel is the app-surface frame with a small label title', () => {
  const dock = rule('.mixer-video-dock');
  assert.ok(dock, '.mixer-video-dock rule must exist');
  assert.ok(dock.includes('background: var(--bg-app, #0e1013)'), 'preview surface');
  assert.ok(dock.includes('border: 1px solid var(--line, #262b32)'), 'preview border');
  assert.ok(dock.includes('border-radius: var(--radius, 8px)'), 'preview radius');
  assert.ok(!dock.includes('box-shadow'), 'preview has no shadow');
  const title = rule('.mixer-video-dock-title');
  assert.ok(title, '.mixer-video-dock-title rule must exist');
  assert.ok(title.includes('font-size: 11px'), 'title 11px');
  assert.ok(title.includes('text-transform: uppercase'), 'title uppercase');
  assert.ok(title.includes('letter-spacing: 0.08em'), 'title tracking');
  assert.ok(title.includes('color: var(--text-faint, #6a7078)'), 'title faint');
});

test('the Mixer uses the clip editor side padding and the 4px head-to-timecode gap', () => {
  const panel = rule('.mixer-panel');
  assert.ok(panel, '.mixer-panel rule must exist');
  assert.ok(panel.includes('padding: 16px 20px'), '20px side padding');
  assert.ok(panel.includes('gap: 4px'), 'head-to-timecode gap 4px');
  const editor = rule('.clip-editor');
  assert.ok(editor.includes('gap: 4px'), 'the clip editor value is 4px');
});

test('there is no custom audio file popup: the Mixer uses hidden OS file inputs', () => {
  assert.equal(css.includes('.mixer-file-popup'), false, 'no custom audio popup rule exists');
  assert.ok((mixerPanel.match(/type="file"/g) || []).length >= 3, 'the Mixer still uses hidden OS file inputs');
  assert.ok(mixerPanel.includes('onChange={(e) => onMusicChosen'), 'the music input keeps its change handler');
});

test('the lane header buttons keep their handlers and titles', () => {
  for (const title of ['Mute voice', 'Duck', 'Loop', 'Mute video audio', 'Remove video', 'Replace video']) {
    assert.ok(mixerPanel.includes(title), 'missing header button: ' + title);
  }
  assert.ok(mixerPanel.includes('muteLabel="Mute video audio"'), 'the video mute label is passed');
  assert.equal(mixerPanel.includes('Duck the music under the voice'), false, 'the old music Duck label is gone');
  assert.equal(mixerPanel.includes('aria-label="Remove music"'), false, 'the old music Remove label is gone');
  assert.equal(mixerPanel.includes('title="Remove music"'), false, 'the old music Remove title is gone');
});