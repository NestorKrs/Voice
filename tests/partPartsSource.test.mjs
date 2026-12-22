import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = read('src/App.jsx');
const clip = read('src/ClipEditor.jsx');
const mixer = read('src/MixerPanel.jsx');
const strip = read('src/ChunkStrip.jsx');
const parts = read('src/scopeParts.js');

test('the Script, the Clip editor and the Mixer all render the part row from the same component', () => {
  assert.ok(app.includes('<ChunkStrip options={stripOptions}'), 'the Script uses the options row');
  assert.ok(clip.includes('<ChunkStrip options={scopeParts}'), 'the Clip editor uses the options row');
  assert.ok(mixer.includes('<ChunkStrip options={scopeOptions}'), 'the Mixer uses the options row');
  assert.ok(app.includes('partOptions(chunkStatuses'), 'App builds the states');
  assert.ok(app.includes('scopeParts={editorParts}'), 'the editor gets the states');
  assert.ok(app.includes('scopeOptions={mixerVoiceOptions}'), 'the Mixer gets the states');
});

test('a part button shows only Part N as its hover title and keeps the state in the aria-label', () => {
  assert.ok(parts.includes("title: 'Part ' + (index + 1)"), 'the title is the short hint');
  assert.ok(parts.includes("ariaLabel: 'Part ' + (index + 1) + ', ' + STATE_TEXT[state]"), 'the aria-label carries the state');
  assert.ok(strip.includes('option.ariaLabel || option.label'), 'the button uses the aria-label');
  assert.ok(strip.includes("option.title || option.label"), 'the button uses the title');
});

test('the row wheels itself, follows the selected part and never touches the page scroll', () => {
  assert.ok(strip.includes("addEventListener('wheel', onWheel, { passive: false })"), 'native non-passive wheel listener');
  assert.ok(strip.includes('removeEventListener(\'wheel\', onWheel)'), 'listener removed on unmount');
  assert.ok(strip.includes("querySelector('[data-value=\"' + value + '\"]')"), 'the selected part is found by value');
  assert.ok(strip.includes('el.scrollLeft = Math.max(0, button.offsetLeft'), 'the row scrolls the button into view');
  assert.ok(strip.includes('if (max <= 0) return;'), 'a row that cannot scroll leaves the page scroll alone');
});