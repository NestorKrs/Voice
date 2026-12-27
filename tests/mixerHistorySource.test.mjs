import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('MixerPanel imports the history helpers', () => {
  assert.match(panel, /import \{ createHistory, push, redo, undo \} from '\.\/mixHistory\.js'/);
});

test('push is called by the commit helper; drag moves do not commit', () => {
  assert.ok(panel.includes('historyRef.current = push(historyRef.current, mixerPresent('), 'the commit helper pushes the present');
  assert.ok(panel.includes('commitClipRecord = (id, patch)'), 'the clip commit helper exists');
  const fadeMove = panel.slice(panel.indexOf('const onSfxFadeMove'), panel.indexOf('const onSfxFadeUp'));
  assert.equal(fadeMove.includes('push('), false, 'fade move must not push');
  assert.equal(fadeMove.includes('commitClipRecord('), false, 'fade move must not commit');
  const trimMove = panel.slice(panel.indexOf('const onSfxTrimMove'), panel.indexOf('const onSfxTrimUp'));
  assert.equal(trimMove.includes('push('), false, 'trim move must not push');
  assert.equal(trimMove.includes('commitClipRecord('), false, 'trim move must not commit');
  const blockMove = panel.slice(panel.indexOf('const onSfxBlockMove'), panel.indexOf('const onSfxBlockUp'));
  assert.equal(blockMove.includes('push('), false, 'block move must not push');
  assert.equal(blockMove.includes('commitClipRecord('), false, 'block move must not commit');
  assert.ok(panel.includes('commitClipRecord(drag.id'), 'the block up handler commits the newest crop');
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

test('a fresh history is created at mount and every commit pushes a new entry', () => {
  const hist = readFileSync(new URL('../src/mixHistory.js', import.meta.url), 'utf8');
  assert.match(hist, /export function createHistory/);
  assert.match(hist, /export function push/);
  assert.ok(panel.includes('commitClips(result.list)'), 'the commit helper commits the updated clips');
  assert.ok(panel.includes('historyRef.current = push(historyRef.current, mixerPresent('), 'each commit pushes a new entry');
  const resetBody = panel.slice(panel.indexOf('const resetMusicTrim'), panel.indexOf('const resetMusicTrim') + 1400);
  assert.ok(resetBody.includes("removeClips(clips, ['music'])"), 'resetMusicTrim removes the music clip');
  assert.equal(resetBody.includes('historyRef.current'), false, 'resetMusicTrim does not reset the history');
});

test('undo and redo apply the present', () => {
  const undo = panel.slice(panel.indexOf('const onMixerUndo ='), panel.indexOf('const onMixerRedo ='));
  assert.ok(undo.includes('undo(historyRef.current)'), 'undo pops the history');
  assert.ok(undo.includes('applyPresent(next.present)'), 'undo applies the present');
  const redo = panel.slice(panel.indexOf('const onMixerRedo ='), panel.indexOf('// The voice duck envelope'));
  assert.ok(redo.includes('redo(historyRef.current)'), 'redo pops the history');
  assert.ok(redo.includes('applyPresent(next.present)'), 'redo applies the present');
  for (const key of ['offsetSec', 'trimStartSec', 'trimEndSec', 'fadeInSec', 'fadeOutSec']) {
    assert.ok(panel.includes(key + ':'), 'the clip present must hold ' + key);
  }
  assert.ok(panel.includes('const applyPresent ='), 'the present is applied by applyPresent');
});