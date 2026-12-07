import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const removeLines = panel.split('\n').filter((l) => l.includes('title={musicInfo ? \'Remove music\''));

test('exactly one button has the title Remove music', () => {
  assert.equal(removeLines.length, 1, 'expected one Remove music button');
});

test('the Remove button sits after the music volume slider', () => {
  const volumeAt = panel.indexOf('aria-label="Music volume"');
  const removeAt = panel.indexOf('aria-label="Remove music"');
  assert.ok(volumeAt > -1 && removeAt > -1, 'both controls must exist');
  assert.ok(volumeAt < removeAt, 'Remove must come after the music volume slider');
});

test('the head no longer contains an X-icon button', () => {
  const portalStart = panel.indexOf('{headSlot ? createPortal(');
  const portalEnd = panel.indexOf(', headSlot) : null}', portalStart);
  const portal = panel.slice(portalStart, portalEnd);
  assert.equal(/aria-label="Remove music"/.test(portal), false, 'the head must not hold the Remove button');
  assert.equal(/M6 6l12 12M18 6L6 18/.test(portal), false, 'the head must not hold an X icon');
});

test('the remove function clears musicFileRef and musicInfo and rebuilds', () => {
  const remove = panel.slice(panel.indexOf('const removeMusic = () => {'), panel.indexOf('const onMusicChosen ='));
  assert.match(remove, /musicFileRef\.current = null/);
  assert.match(remove, /setMusicInfo\(null\)/);
  assert.match(remove, /musicRef\.current = null/);
  assert.match(remove, /musicStartSec: 0/);
});

test('Remove logs the exact line', () => {
  assert.ok(panel.includes("logEvent('Mixer music removed')"), 'expected the removed log');
});