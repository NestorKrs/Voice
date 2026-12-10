import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

const editorSwitch = panel.indexOf('className="close-editor-btn switch-view-btn" disabled={playerState.status');
const mixerSwitch = panel.indexOf('className="close-editor-btn switch-view-btn" disabled={zipRunning');
const editorClose = panel.indexOf('aria-label="Close editor"');
const mixerClose = panel.indexOf('aria-label="Close mixer"');

test('both switch labels are in the reader head', () => {
  assert.ok(editorSwitch > 0, 'the Mixer switch is missing');
  assert.ok(mixerSwitch > 0, 'the Clip editor switch is missing');
  assert.ok(panel.includes('>Mixer</button>'));
  assert.ok(panel.includes('>Clip editor</button>'));
});

test('each switch sits directly left of its Close button', () => {
  assert.ok(editorSwitch > 0 && editorSwitch < editorClose, 'Mixer switch must be left of Close editor');
  assert.ok(mixerSwitch > 0 && mixerSwitch < mixerClose, 'Clip editor switch must be left of Close mixer');
});

test('each switch calls the existing close and open handlers', () => {
  const editorBody = panel.slice(editorSwitch, editorClose);
  const mixerBody = panel.slice(mixerSwitch, mixerClose);
  assert.match(editorBody, /onClick=\{\(\) => \{ closeClipEditor\(\); openMixer\(true\); \}\}/);
  assert.match(mixerBody, /onClick=\{\(\) => \{ closeMixer\(\); openClipEditor\(\); \}\}/);
});

test('openMixer takes a force argument that skips only the open-state check', () => {
  assert.match(panel, /const openMixer = \(force\) => \{/);
  assert.match(panel, /if \(!force && \(libraryOpen \|\| editorOpen\)\) return;/);
});

test('the switch copies the target disabled condition and exact reason', () => {
  const editorBody = panel.slice(editorSwitch, editorClose);
  const mixerBody = panel.slice(mixerSwitch, mixerClose);
  assert.match(editorBody, /disabled=\{playerState\.status === 'playing' \|\| editorScopes\.length === 0\}/);
  assert.match(editorBody, /title=\{playerState\.status === 'playing' \? 'Stop playback first\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the Mixer to put music under the voice'\}/);
  assert.match(mixerBody, /disabled=\{zipRunning \|\| joinedRunning \|\| editorScopes\.length === 0\}/);
  assert.match(mixerBody, /title=\{zipRunning \|\| joinedRunning \? 'A download is being prepared\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the clip editor to cut the audio into separate clips'\}/);
});

test('the switches are desktop only and hidden from the normal reader', () => {
  const mediaLine = css.indexOf('@media (max-width: 768px)');
  assert.ok(css.indexOf('.switch-view-btn { display: inline-flex;') >= 0 && css.indexOf('.switch-view-btn { display: inline-flex;') < mediaLine, 'the base rule must sit above the phone block');
  assert.ok(css.indexOf('.switch-view-btn { display: none; }') > mediaLine, 'the phone hide rule must sit inside the media block');
  // The editor switch is inside the editorOpen conditional, the mixer switch inside mixerOpen.
  assert.ok(panel.lastIndexOf('{editorOpen ? (', editorSwitch) > editorSwitch - 2000);
  assert.ok(panel.lastIndexOf('{mixerOpen ? (', mixerSwitch) > mixerSwitch - 2000);
});

test('ClipEditor flushes a pending marker/name/fade save on unmount, after the 400 ms debounce', () => {
  assert.match(editor, /const mountedRef = useRef\(true\);/);
  assert.match(editor, /useEffect\(\(\) => \(\) => \{ mountedRef\.current = false; \}, \[\]\);/);
  const saveAt = editor.indexOf('const timer = setTimeout');
  assert.ok(saveAt > 0, 'the debounce timer is missing');
  const debounceEnd = editor.indexOf('}, 400);', saveAt);
  assert.ok(debounceEnd > saveAt, 'the 400 ms debounce must stay');
  const flushAt = editor.indexOf('Unmount: the debounce never fires');
  assert.ok(flushAt > 0, 'the unmount flush is missing');
  const cleanupEnd = editor.indexOf('if (!mountedRef.current && storeRef.current && cuts && audioKey && audio)', flushAt);
  assert.ok(cleanupEnd > 0, 'the flush condition is missing');
  assert.match(editor.slice(cleanupEnd, cleanupEnd + 260), /store\.save\(audioKey, total, rate, cuts\.markers, namesRef\.current, fadesRef\.current\)/);
});