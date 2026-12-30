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

test('PushButton puts the Blender icon first and the send icon second unless showSendIcon is false', () => {
  assert.ok(pushButton.includes('showBlenderIcon = false'), 'the prop defaults off so the Clip editor keeps one icon');
  assert.ok(pushButton.includes('showSendIcon = true'), 'the send icon stays on by default');
  assert.ok(pushButton.includes('showSendIcon ? ('), 'the send icon can be turned off');
  assert.ok(pushButton.includes('data-push-icons={showBlenderIcon ? \'true\' : undefined}'), 'the flex layout is opt-in');
  const blenderAt = pushButton.indexOf('<BlenderIcon />');
  const sendAt = pushButton.indexOf('M14 4h6v6');
  assert.ok(blenderAt > -1 && sendAt > blenderAt, 'the Blender icon comes first and the send icon second');
  assert.ok(pushButton.includes('showBlenderIcon ? <BlenderIcon /> : null'), 'the Blender icon is conditional');
});

test('the Mixer push buttons show the Blender icon first and the second icon after it, with no visible text', () => {
  assert.ok(mixer.includes('getClip={getMixWav} onLog={logEvent} showBlenderIcon'), 'Push to Blender gets the two icons');
  const at = mixer.indexOf('data-push-icons="true"');
  assert.ok(at > -1, 'Push tracks asks for the icon group');
  const button = mixer.slice(at, mixer.indexOf('</button>', at));
  const blenderAt = button.indexOf('<BlenderIcon />');
  const listAt = button.indexOf('M4 6h16M4 12h10M4 18h16');
  assert.ok(blenderAt > -1, 'the Blender mark is there');
  assert.ok(listAt > blenderAt, 'the Blender mark comes first, the list lines second');
  assert.ok(button.includes('aria-label="Push tracks"'), 'Push tracks keeps its accessible name');
  assert.ok(button.includes('title='), 'Push tracks keeps a title');
  const inner = button.slice(button.indexOf('>') + 1);
  const withoutIcons = inner.replace(/<BlenderIcon \/>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
  assert.equal(withoutIcons.trim(), '', 'Push tracks renders only the two icons, no visible text');
});

test('the Clip editor per-clip push shows only the Blender icon', () => {
  assert.ok(clipEditor.includes('<PushButton className="icon-btn clip-push-blender"'), 'the Clip editor per-clip push is the icon button');
  assert.ok(clipEditor.includes('onLog={onLog} showBlenderIcon showSendIcon={false}'), 'the per-clip push asks for the Blender icon and no send icon');
});

test('the two-icon head button is a flex row and the shared head rule is unchanged', () => {
  assert.ok(css.includes('.head-btn[data-push-icons="true"] { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 0; }'), 'the icon button is a centered flex row with a 6px gap and no side padding');
  assert.equal((css.match(/\.head-btn \{/g) || []).length, 1, 'the shared head-btn rule is still the only one');
  assert.ok(css.includes('.head-btn { height: 32px; padding: 0 12px; border-radius: var(--radius, 8px); }'), 'the shared head-btn rule keeps its size and padding');
});