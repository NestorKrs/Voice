import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

test('the offset commit writes no fade value', () => {
  const up = panel.slice(panel.indexOf('const onSfxBlockUp'), panel.indexOf('const onSfxBlockCancel'));
  assert.ok(up.includes('commitClipRecord('), 'the block up commits only the offset/trim');
  assert.ok(up.includes('offsetSec'), 'the offset is committed');
  assert.equal(up.includes('fadeInSec'), false, 'the block up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'the block up must not write fadeOutSec');
});

test('block drag handlers write no fade value', () => {
  const move = panel.slice(panel.indexOf('const onSfxBlockMove'), panel.indexOf('const onSfxBlockUp'));
  assert.equal(move.includes('fadeInSec'), false, 'block move must not write fadeInSec');
  assert.equal(move.includes('fadeOutSec'), false, 'block move must not write fadeOutSec');
  assert.ok(move.includes('edgeCropMove({'), 'block move must use edgeCropMove');
  assert.ok(move.includes('trimStartSec'), 'the preview must carry trimStartSec');
  const up = panel.slice(panel.indexOf('const onSfxBlockUp'), panel.indexOf('const onSfxBlockCancel'));
  assert.equal(up.includes('fadeInSec'), false, 'block up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'block up must not write fadeOutSec');
  assert.ok(up.includes('commitClipRecord('), 'block up commits via commitClipRecord');
  assert.ok(up.includes('trimStartSec') && up.includes('offsetSec'), 'the commit carries trim and offset');
});

test('trim commit writes no fade value', () => {
  const up = panel.slice(panel.indexOf('const onSfxTrimUp'), panel.indexOf('const onSfxTrimDoubleClick'));
  assert.equal(up.includes('fadeInSec'), false, 'trim up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'trim up must not write fadeOutSec');
  assert.ok(up.includes('commitClipRecord(drag.id, drag.side === \'left\''), 'the left trim commits trim and offset');
  assert.ok(up.includes('trimStartSec: nextTrim.startSec, trimEndSec: nextTrim.endSec, offsetSec: preview.offsetSec'), 'the left trim commit carries trim and offset');
  assert.ok(up.includes('trimStartSec: nextTrim.startSec, trimEndSec: nextTrim.endSec }'), 'the right trim commit carries only trim');
  assert.equal(up.includes('fadeInSec'), false, 'trim up must not write fadeInSec');
  assert.equal(up.includes('fadeOutSec'), false, 'trim up must not write fadeOutSec');
});

test('the ramp reads the block edges, not the lane', () => {
  const block = panel.slice(panel.indexOf('const getSfxBlock'), panel.indexOf('const getSfxBlock') + 900);
  assert.ok(block.includes('clipLayout('), 'the block geometry must use clipLayout');
  assert.ok(block.includes('offsetSec: record.offsetSec - view.startSec'), 'the block left edge must come from the clip offset relative to the view');
  assert.ok(block.includes('clipSec: Math.max(record.trimEndSec - record.trimStartSec, 0)'), 'the block length must come from the trim');
  assert.ok(panel.includes('block.clipSec > 0 ? (eff.fadeInSec / block.clipSec) * 100'), 'the fade-in ramp must be a share of the block length');
  assert.ok(panel.includes('x2={fadeInPct}'), 'the fade-in ramp must end at its handle');
  assert.ok(panel.includes('x1={100 - fadeOutPct}'), 'the fade-out ramp must start at its handle');
});
