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
  const drop = panel.slice(panel.indexOf('const onDrop = (event) => {'), panel.indexOf('// Open: select the first scope'));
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

test('the mixer-drop-active class exists in the CSS with the text tint', () => {
  const rule = css.split('\n').find((l) => l.includes('.mixer-lane.mixer-drop-active'));
  assert.ok(rule, 'expected the mixer-drop-active rule');
  const text = css.split('\n').find((l) => l.includes('textarea.drop-active'));
  assert.ok(text, 'expected the text drop-active rule');
  assert.equal(rule.includes('rgba(79, 169, 162, 0.18)'), text.includes('rgba(79, 169, 162, 0.18)'), 'the tint must match the Text panel');
});

test('the warning element is rendered under the music controls', () => {
  assert.match(panel, /className="mixer-warning" role="alert"/);
  assert.match(css, /\.mixer-warning \{/);
});