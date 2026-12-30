import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const mixer = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const pushButton = readFileSync(new URL('../src/blender/PushButton.jsx', import.meta.url), 'utf8');
const blenderIcon = readFileSync(new URL('../src/blender/BlenderIcon.jsx', import.meta.url), 'utf8');
const clipEditor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('BlenderIcon is the brand mark at the icon size, in currentColor', () => {
  assert.ok(blenderIcon.includes('viewBox="0 0 1800 1500"'), 'the logo keeps its own viewBox');
  assert.ok(blenderIcon.includes('width="18" height="15"'), 'the logo is 18x15, its natural aspect');
  assert.ok(blenderIcon.includes('fill="currentColor"'), 'the logo follows the button color');
  assert.ok(blenderIcon.includes('aria-hidden="true"'), 'the brand mark is decorative');
  assert.ok(blenderIcon.includes('matrix(28.215572 0 0 28.232947 -5925.9322 10252.77)'), 'the logo transform is kept');
  assert.ok(blenderIcon.includes('m243.08267-333.67977'), 'the first logo path is intact');
  assert.ok(blenderIcon.includes('m230.94-329.894'), 'the second logo path is intact');
  assert.ok(blenderIcon.trimEnd().endsWith('}'), 'the component is closed');
});

test('PushButton adds the Blender icon only when showBlenderIcon is set', () => {
  assert.ok(pushButton.includes('showBlenderIcon = false'), 'the prop defaults off so the Clip editor keeps one icon');
  assert.ok(pushButton.includes('data-push-icons={showBlenderIcon ? \'true\' : undefined}'), 'the flex layout is opt-in');
  const sendAt = pushButton.indexOf('M14 4h6v6');
  const blenderAt = pushButton.indexOf('<BlenderIcon />');
  assert.ok(sendAt > -1 && blenderAt > sendAt, 'the send icon comes first and the Blender icon second');
  assert.ok(pushButton.slice(sendAt).includes('? <BlenderIcon /> : null'), 'the Blender icon is conditional');
});

test('the Mixer push buttons have the two icons in the requested order and the pre-fix Push tracks label', () => {
  assert.ok(mixer.includes('getClip={getMixWav} onLog={logEvent} showBlenderIcon'), 'Push to Blender gets the second icon');
  const at = mixer.indexOf('data-push-icons="true"');
  assert.ok(at > -1, 'Push tracks asks for the icon group');
  const button = mixer.slice(at, mixer.indexOf('</button>', at));
  const listAt = button.indexOf('M4 6h16M4 12h10M4 18h16');
  const blenderAt = button.indexOf('<BlenderIcon />');
  assert.ok(listAt > -1, 'the list-lines icon is there');
  assert.ok(blenderAt > listAt, 'the list lines come first, the Blender mark second');
  assert.equal(button.includes('aria-label="Push tracks"'), false, 'the pre-fix markup has no aria-label on the visible-label button');
  assert.ok(button.includes('Push tracks'), 'the pre-fix markup shows the visible label after the icons');
  assert.ok(button.indexOf('Push tracks') > button.lastIndexOf('<BlenderIcon />'), 'the label comes after the two icons');
  assert.ok(button.includes('aria-hidden="true"'), 'the icons are decorative');
});

test('the Clip editor per-clip push stays a single icon', () => {
  assert.ok(clipEditor.includes('<PushButton className="icon-btn"'), 'the Clip editor still uses the icon button');
  assert.ok(!clipEditor.includes('showBlenderIcon'), 'the Clip editor does not ask for the second icon');
});

test('the two-icon head button is a flex row and the shared head rule is unchanged', () => {
  assert.ok(css.includes('.head-btn[data-push-icons="true"] { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }'), 'the icon button is a centered flex row with a 6px gap');
  assert.equal((css.match(/\.head-btn \{/g) || []).length, 1, 'the shared head-btn rule is still the only one');
  assert.ok(css.includes('.head-btn { height: 32px; padding: 0 12px; border-radius: var(--radius, 8px); }'), 'the shared head-btn rule keeps its size and padding');
});