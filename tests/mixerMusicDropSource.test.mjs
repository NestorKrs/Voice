import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const rootLine = panel.split('\n').find((l) => l.includes('className="mixer-panel"'));

test('the panel root carries the drop handlers', () => {
  assert.ok(rootLine, 'expected the mixer panel root');
  for (const handler of ['onDragEnter', 'onDragOver', 'onDragLeave', 'onDrop']) {
    assert.ok(rootLine.includes(handler + '={'), 'missing ' + handler);
  }
});

test('dragover calls preventDefault and copies', () => {
  const over = panel.slice(panel.indexOf('const onDragOver = (event) => {'), panel.indexOf('const onDragLeave = (event) => {'));
  assert.match(over, /event\.preventDefault\(\)/);
  assert.match(over, /dropEffect = 'copy'/);
});

test('the drag types check for Files exists', () => {
  assert.match(panel, /includes\('Files'\)/);
});

test('the drop calls applyMusicFile and warns on two files', () => {
  // Retargeted 2026-12-09 (batch 20261209-2 task 5): onDrop is async (in-app
  // browser drags await getFile), and the browser branch also warns on two.
  const drop = panel.slice(panel.indexOf('const onDrop = async (event) => {'), panel.indexOf('// Open: select the first scope'));
  assert.match(drop, /applyMusicFile\(files\[0\]\)/);
  assert.ok(panel.includes('Drop one music file at a time.'), 'missing the two-file warning');
  assert.equal(/handleDropFile/.test(panel), false, 'the App text drop handler must not be called');
});

test('the empty hint is built from the mixLoad constants', () => {
  const hint = panel.slice(panel.indexOf('const musicHint ='));
  assert.match(hint, /MUSIC_EXTENSIONS\.join/);
  assert.match(hint, /MAX_MUSIC_BYTES/);
  assert.match(hint, /MAX_MUSIC_SECONDS/);
});

test('the mixer-drop-active class teal-highlights the lane while a file is dragged over it', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-lane.mixer-drop-active'));
  assert.ok(rule, 'expected the mixer-drop-active rule');
  assert.ok(rule.includes('outline: 3px solid var(--accent)'), 'teal outline in the accent var');
  assert.ok(rule.includes('border-color: var(--accent)'), 'teal border');
  assert.ok(rule.includes('rgba(79, 169, 162, 0.25)'), 'teal tint over the lane');
});

test('no inline lane warning is rendered under the music controls', () => {
  assert.equal(panel.includes('className="mixer-warning"'), false, 'the inline music warning element must be gone');
  assert.equal(css.includes('.mixer-warning {'), false, 'the mixer-warning CSS rule must be gone');
  assert.ok(panel.includes("showStatus(reason, true)"), 'the rejection reason still goes to the status bar');
  assert.ok(panel.includes("logEvent('Mixer music rejected: ' + reason)"), 'and to the event log');
});