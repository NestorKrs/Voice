import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const removeLines = panel.split('\n').filter((l) => l.includes("'Remove music'"));

test('there is no Remove music button; removal is per track', () => {
  assert.equal(removeLines.length, 0, 'the old Remove music button is gone');
  assert.ok(panel.includes("removeClips(clips, ['music'])"), 'the music is removed as a track clip');
  assert.ok(panel.includes("Duck track "), 'the track header has the Duck control');
  assert.ok(panel.includes("Loop track "), 'the track header has the Loop control');
});

test('the remove path clears the music clip and commits, not a music state', () => {
  const resetAt = panel.indexOf('const resetMusicTrim = (music, file) => {');
  assert.ok(resetAt > -1, 'expected resetMusicTrim');
  const reset = panel.slice(resetAt, panel.indexOf('const applyMusicFile', resetAt));
  assert.ok(reset.includes("removeClips(clips, ['music'])"), 'the removal removes the music clip');
  assert.ok(reset.includes('commitClips(result.list)'), 'the removal commits the remaining clips');
  assert.equal(reset.includes('musicFileRef'), false, 'there is no music file ref');
  assert.equal(reset.includes('setMusicInfo(null)'), false, 'there is no separate music info');
  assert.equal(reset.includes('musicStartSec: 0'), false, 'there is no music start to reset');
});

test('the head no longer contains an X-icon button', () => {
  const portalStart = panel.indexOf('{headSlot ? createPortal(');
  const portalEnd = panel.indexOf(', headSlot) : null}', portalStart);
  const portal = panel.slice(portalStart, portalEnd);
  assert.equal(/aria-label="Remove music"/.test(portal), false, 'the head must not hold the Remove button');
  assert.equal(/M6 6l12 12M18 6L6 18/.test(portal), false, 'the head must not hold an X icon');
});

test('the remove path clears the music clip and commits, not a music state', () => {
  const resetAt = panel.indexOf('const resetMusicTrim = (music, file) => {');
  assert.ok(resetAt > -1, 'expected resetMusicTrim');
  const reset = panel.slice(resetAt, panel.indexOf('const applyMusicFile', resetAt));
  assert.ok(reset.includes("removeClips(clips, ['music'])"), 'the removal removes the music clip');
  assert.ok(reset.includes('commitClips(result.list)'), 'the removal commits the remaining clips');
  assert.equal(reset.includes('musicFileRef'), false, 'there is no music file ref');
  assert.equal(reset.includes('setMusicInfo(null)'), false, 'there is no separate music info');
  assert.equal(reset.includes('musicStartSec: 0'), false, 'there is no music start to reset');
});

test('removing the music logs the bulk line, not a music-specific one', () => {
  assert.equal(panel.includes("logEvent('Mixer music removed')"), false, 'the old music-remove log is gone');
  assert.ok(panel.includes("logEvent('Mixer ' + clipSelectedIds.length + ' clip(s) removed')"), 'the bulk remove logs its own line');
});