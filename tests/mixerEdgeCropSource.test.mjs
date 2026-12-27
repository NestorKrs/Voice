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

test('effects block drag uses edgeCropMove and the up handler commits via commitClipRecord', () => {
  const move = sliceBetween('const onSfxBlockMove =', 'const onSfxBlockUp =');
  assert.ok(move.includes('edgeCropMove({'), 'sfx block move must call edgeCropMove');
  assert.equal(move.includes('commitClipRecord('), false, 'sfx block move must not commit, only preview');
  assert.equal(panel.includes('fitMove('), false, 'fitMove is gone; edgeCropMove clamps');

  const up = sliceBetween('const onSfxBlockUp =', 'const onSfxBlockCancel =');
  assert.ok(up.includes('edgeCropMove({'), 'sfx block up must call edgeCropMove');
  assert.ok(up.includes('commitClipRecord('), 'sfx block up must commit via commitClipRecord');
  assert.ok(up.includes('trimStartSec'), 'commitClipRecord must include trimStartSec');
  assert.ok(up.includes('offsetSec'), 'commitClipRecord must include offsetSec');
});

test('the music block drag uses the shared block drag, not a music handler', () => {
  assert.equal(gestures.includes('onMusicPointerMove'), false, 'the music drag was merged into the block drag');
  const move = panel.slice(panel.indexOf('const onSfxBlockMove'), panel.indexOf('const onSfxBlockUp'));
  assert.ok(move.includes('edgeCropMove({'), 'the block move uses edgeCropMove');
  const up = panel.slice(panel.indexOf('const onSfxBlockUp'), panel.indexOf('const onSfxBlockCancel'));
  assert.ok(up.includes('commitClipRecord('), 'the block up commits via commitClipRecord');
  assert.ok(up.includes('trimStartSec') && up.includes('offsetSec'), 'the commit carries trim and offset');
});