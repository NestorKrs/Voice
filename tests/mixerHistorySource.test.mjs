import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const body = (from, to) => {
  const at = panel.indexOf(from);
  return panel.slice(at, panel.indexOf(to, at));
};

test('MixerPanel imports the history helpers', () => {
  assert.match(panel, /import \{ createHistory, push, redo, undo \} from '\.\/mixHistory\.js'/);
});

test('push is called by the commit helper; music pointermove commits periodically', () => {
  assert.match(body('const commitMusicClip =', 'const applyMusicClip ='), /push\(historyRef\.current, mixerPresent\(next\)\)/);
  const fadeAt = gestures.indexOf('const onFadeHandleMove =');
  const fadeMove = gestures.slice(fadeAt, gestures.indexOf('const onFadeHandleUp =', fadeAt));
  assert.equal(fadeMove.includes('push('), false, 'fade move must not push');
  assert.equal(fadeMove.includes('commitMusicClip('), false, 'fade move must not commit');
  const trimAt = gestures.indexOf('const onTrimHandleMove =');
  const trimMove = gestures.slice(trimAt, gestures.indexOf('const onTrimHandleUp =', trimAt));
  assert.equal(trimMove.includes('push('), false, 'trim move must not push');
  assert.equal(trimMove.includes('commitMusicClip('), false, 'trim move must not commit');
  // Music block pointermove previews through flushMusicDrag, which commits
  // the newest crop once per animation frame.
  const musicFlush = gestures.slice(gestures.indexOf('const flushMusicDrag ='), gestures.indexOf('const onMusicPointerDown'));
  assert.ok(musicFlush.includes('commitMusicClip(pending.commit)'), 'music pointermove commits the newest crop in the flush');
});

test('undo, redo and zoom live on the controlRef handle, not in the icon row', () => {
  assert.ok(panel.includes('undo: onMixerUndo'));
  assert.ok(panel.includes('redo: onMixerRedo'));
  assert.ok(panel.includes('zoomIn:') && panel.includes('zoomOut:'));
  assert.equal((panel.match(/aria-label="Undo"/g) || []).length, 0, 'the Undo button is gone from the row');
  assert.equal((panel.match(/aria-label="Redo"/g) || []).length, 0, 'the Redo button is gone from the row');
  assert.equal((panel.match(/aria-label="Zoom out"/g) || []).length, 0, 'the Zoom out button is gone');
  assert.equal((panel.match(/aria-label="Zoom in"/g) || []).length, 0, 'the Zoom in button is gone');
});

test('the key combinations appear in the Mixer key handler', () => {
  const at = app.indexOf('mixerUndoRef.current = (event) => {');
  const handler = app.slice(at, app.indexOf('useEffect', at));
  assert.match(handler, /event\.code !== 'KeyZ' && event\.code !== 'KeyY'/);
  assert.match(handler, /event\.code === 'KeyY' \|\| event\.shiftKey/);
  assert.match(handler, /mixerCtlRef\.current\?\.undo\(\)/);
  assert.match(handler, /mixerCtlRef\.current\?\.redo\(\)/);
  assert.match(handler, /event\.preventDefault\(\)/);
  assert.match(handler, /tag === 'INPUT' \|\| tag === 'TEXTAREA' \|\| tag === 'SELECT'/);
});

test('a fresh history is created when music is loaded or removed', () => {
  assert.equal((panel.match(/historyRef\.current = createHistory\(/g) || []).length, 1);
  const reset = body('const resetMusicTrim =', '// Rebuilds the engine');
  assert.match(reset, /historyRef\.current = createHistory\(/);
  assert.ok(panel.indexOf('resetMusicTrim(music)') > -1, 'loading music must reset the history');
  assert.ok(panel.indexOf('resetMusicTrim(null)') > -1, 'removing music must reset the history');
});

test('undo and redo apply the five numbers and reload the engine when the trim changed', () => {
  const applied = body('const applyMusicClip =', 'const onMixerUndo =');
  assert.match(applied, /trimChanged/);
  assert.match(applied, /reloadMusicEngine\(\)/);
  const clip = body('const musicClipState =', '// The params state');
  for (const key of ['musicStartSec', 'trimStartSec', 'trimEndSec', 'fadeInSec', 'fadeOutSec']) {
    assert.ok(clip.includes(key + ':'), 'the clip state must hold ' + key);
  }
});