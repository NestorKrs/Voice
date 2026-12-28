import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('the mixer grip is not draggable or keyboard-movable while the Mixer is open', () => {
  const at = app.indexOf('className="grip"');
  assert.ok(at > -1, 'the grip exists');
  const grip = app.slice(at, app.indexOf('/>', at));
  assert.ok(grip.includes('draggable={!mixerOpen}'), 'the grip is draggable only outside the Mixer');
  assert.ok(grip.includes('tabIndex={mixerOpen ? -1 : 0}'), 'the Mixer grip is not in the tab order');
  assert.ok(grip.includes("onDragStart={mixerOpen ? undefined : onGripDragStart('reader')}"), 'drag start is guarded by the Mixer state');
  assert.ok(grip.includes('onDragEnd={mixerOpen ? undefined : onGripDragEnd}'), 'drag end is guarded by the Mixer state');
  assert.ok(grip.includes("onKeyDown={mixerOpen ? undefined : onGripKeyDown('reader')}"), 'keyboard move is guarded by the Mixer state');
  assert.ok(grip.includes("title={mixerOpen ? 'Not draggable' : 'Move panel'}"), 'the Mixer grip says it is not draggable');
  assert.ok(grip.includes("aria-label={mixerOpen ? 'Mixer panel is not draggable' : 'Move the Reader panel'}"), 'the accessible label follows the state');
  assert.ok(grip.includes('aria-disabled={mixerOpen || undefined}'), 'the Mixer grip is marked disabled');
});