import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

const sliceBetween = (start, end) => {
  const a = panel.indexOf(start);
  assert.ok(a !== -1, `missing ${start}`);
  const b = panel.indexOf(end, a + start.length);
  assert.ok(b !== -1, `missing ${end}`);
  return panel.slice(a, b);
};

test('effects block drag uses edgeCropMove and fitMove', () => {
  const move = sliceBetween('const onSfxBlockMove =', 'const onSfxBlockUp =');
  assert.ok(move.includes('edgeCropMove({'), 'sfx block move must call edgeCropMove');
  assert.ok(move.includes('fitMove({'), 'sfx block move must call fitMove');
  // commitSfxRecord is called in onSfxBlockUp, not in move
  assert.equal(move.includes('commitSfxRecord('), false, 'sfx block move must not commit, only preview');

  const up = sliceBetween('const onSfxBlockUp =', 'const onSfxBlockCancel =');
  assert.ok(up.includes('edgeCropMove({'), 'sfx block up must call edgeCropMove');
  assert.ok(up.includes('fitMove({'), 'sfx block up must call fitMove');
  assert.ok(up.includes('commitSfxRecord('), 'sfx block up must commit via commitSfxRecord');
  assert.ok(up.includes('trimStartSec'), 'commitSfxRecord must include trimStartSec');
  assert.ok(up.includes('offsetSec'), 'commitSfxRecord must include offsetSec');
});

test('music block drag uses edgeCropMove', () => {
  const move = gestures.slice(gestures.indexOf('const onMusicPointerMove ='), gestures.indexOf('const onMusicPointerUp ='));
  assert.ok(move.includes('edgeCropMove({'), 'music block move must call edgeCropMove');
  const flushAt = gestures.indexOf('const flushMusicDrag');
  assert.ok(flushAt > -1, 'the animation-frame flush must exist in createBlockDrag');
  assert.ok(gestures.slice(flushAt, flushAt + 700).includes('commitMusicClip(pending.commit)'), 'music block move commits the newest crop in the flush');
  assert.ok(move.includes('musicStartSec'), 'the pending commit must include musicStartSec');
  assert.ok(move.includes('trimStartSec'), 'the pending commit must include trimStartSec');

  const up = gestures.slice(gestures.indexOf('const onMusicPointerUp ='), gestures.indexOf('const onMusicPointerCancel ='));
  assert.ok(up.includes('edgeCropMove({'), 'music block up must call edgeCropMove');
  assert.ok(up.includes('commitMusicClip({'), 'music block up must commit via commitMusicClip');
  assert.ok(up.includes('musicStartSec'), 'commitMusicClip must include musicStartSec');
  assert.ok(up.includes('trimStartSec'), 'commitMusicClip must include trimStartSec');
});