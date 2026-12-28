import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('the panel grip stays draggable and keyboard-movable while the Mixer is open', () => {
  const at = app.indexOf('className="grip"');
  assert.ok(at > -1, 'the grip exists');
  const grip = app.slice(at, app.indexOf('/>', at));
  assert.ok(grip.includes('tabIndex={0}'), 'the grip stays in the tab order');
  assert.ok(grip.includes('draggable'), 'the grip stays draggable');
  assert.ok(grip.includes("onDragStart={onGripDragStart('reader')}"), 'drag start uses the panel handler');
  assert.ok(grip.includes('onDragEnd={onGripDragEnd}'), 'drag end uses the panel handler');
  assert.ok(grip.includes("onKeyDown={onGripKeyDown('reader')}"), 'keyboard move uses the panel handler');
  assert.ok(grip.includes('title="Move panel"'), 'the grip advertises its drag action');
  assert.ok(grip.includes("aria-label={mixerOpen ? 'Move the Mixer panel' : 'Move the Reader panel'}"), 'the accessible label follows the visible panel');
});