import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allShortcuts } from '../src/shortcuts.js';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../src/AudioLibrary.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('F is a capture-phase shortcut that toggles the library and stops typing elsewhere', () => {
  assert.ok(panel.includes("document.addEventListener('keydown', onLibraryKeyDown, true)"), 'the F handler is a capture listener');
  assert.ok(panel.includes("event.key === 'f'"), 'the F key is matched');
  assert.ok(panel.includes('event.stopPropagation()'), 'the F handler stops the event');
  assert.ok(panel.includes('setLibraryOpen((value) => !value)'), 'F toggles the library');
  assert.ok(panel.includes("target.closest('.audio-library')"), 'F still toggles while the filter has focus');
  assert.ok(panel.includes('event.ctrlKey || event.metaKey || event.altKey'), 'modified keys are left alone');
});

test('the catalog exposes F for the audio library and its token is in the panel', () => {
  const item = allShortcuts().find((entry) => entry.id === 'mixer-audio-library');
  assert.ok(item, 'the audio library shortcut is in the catalog');
  assert.deepEqual(item.keys, ['F']);
  assert.equal(item.file, 'src/MixerPanel.jsx');
  assert.ok(item.token && panel.includes(item.token), 'the catalog token exists in the panel source');
  const fKeys = allShortcuts().filter((entry) => entry.keys.length === 1 && entry.keys[0] === 'F');
  assert.equal(fKeys.length, 1, 'plain F is not doubled');
  assert.equal(fKeys[0].id, 'mixer-audio-library', 'plain F belongs to the audio library');
});

test('one click previews and the add buttons sit in a flex row', () => {
  assert.ok(lib.includes('onClick={() => onTogglePreview()}'), 'the row click toggles the preview');
  assert.ok(!lib.includes('onDoubleClick'), 'there is no double-click handler');
  const actions = css.slice(css.indexOf('.lib-actions {'), css.indexOf('}', css.indexOf('.lib-actions {')));
  assert.ok(actions.includes('display: inline-flex'), 'the actions row is a flex container');
  assert.ok(!actions.includes('opacity: 0'), 'the add buttons have no hidden state');
  assert.ok(!css.includes('.lib-row:hover .lib-actions'), 'there is no hover-only reveal');
});

test('duration updates keep the file handle and the toggle uses a live ref', () => {
  assert.ok(lib.includes('if (entry.handle) next.handle = entry.handle;'), 'duration updates keep the handle');
  assert.ok(lib.includes('const previewIdRef = useRef(null);'), 'a ref tracks the preview id');
  assert.ok(lib.includes('if (previewIdRef.current === live.id) stopPreview();'), 'the second click stops the same preview');
  assert.ok(lib.includes('const withDuration = (entry, durationSec) => {'), 'the duration helper exists');
});

test('the library wrapper is out of the panel flow and the drag rules are gone', () => {
  assert.ok(panel.includes("mixer-library' + (libraryOpen ? ' is-open' : '')"), 'the panel wraps the library in the new bar');
  assert.ok(css.includes('.mixer-library { position: fixed;'), 'the wrapper is fixed, not a panel item');
  assert.ok(css.includes('bottom: 28px'), 'the wrapper sits above the statusbar');
  assert.ok(css.includes('flex-direction: column'), 'the wrapper stacks the panel and the bar');
  assert.ok(!css.includes('.mixer-panel.lib-dragging .audio-library'), 'the dead drag rule is gone');
  assert.ok(!css.includes('.mixer-library-layer'), 'the old layer class is gone');
});