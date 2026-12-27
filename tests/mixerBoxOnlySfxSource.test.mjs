import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const boxIgnoreReasonSlice = (panel) => {
  const start = panel.indexOf('const boxIgnoreReason =');
  assert.ok(start > -1, 'boxIgnoreReason exists');
  const end = panel.indexOf('\n  };', start);
  assert.ok(end > start, 'boxIgnoreReason has a closing brace');
  return panel.slice(start, end + 4);
};

test('boxIgnoreReason returns not-sfx outside the SFX lane, right after the block return', () => {
  const panel = read('../src/MixerPanel.jsx');
  const reason = boxIgnoreReasonSlice(panel);
  assert.ok(reason.includes("return 'not-sfx'"), 'the not-sfx reason exists');
  assert.ok(reason.includes("target.closest('.mixer-lane')"), 'the lane selector is used');
  const blockLine = "if (target.closest('.mixer-sfx-block')) return 'block';";
  const blockAt = reason.indexOf(blockLine);
  const notSfxAt = reason.indexOf("if (!target.closest('.mixer-lane')) return 'not-sfx';");
  assert.ok(blockAt > -1, 'the block return exists');
  assert.ok(notSfxAt > blockAt, 'not-sfx comes after the block return');
  assert.equal(reason.slice(blockAt, notSfxAt + "if (!target.closest('.mixer-lane')) return 'not-sfx';".length), blockLine + '\n    if (!target.closest(\'.mixer-lane\')) return \'not-sfx\';');
});

test('the old musicLane/blockEl/blockRect block is gone', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(!panel.includes('const musicLane ='), 'the local musicLane is gone');
  assert.ok(!panel.includes('const blockEl ='), 'the local blockEl is gone');
  assert.ok(!panel.includes('const blockRect ='), 'the local blockRect is gone');
  assert.ok(!panel.includes('if (musicLane && musicInfo)'), 'the musicLane/musicInfo guard is gone');
  assert.ok(!panel.includes("target.closest('.mixer-lane-music')"), 'the music lane closest check is gone');
});

test("the block return for effect blocks is still present", () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(panel.includes("if (target.closest('.mixer-sfx-block')) return 'block';"));
});

test('the music block drag still uses edgeCropMove and is untouched by the box change', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(panel.includes("kind: 'block'"), 'the drag still carries kind block');
  assert.ok(panel.includes('edgeCropMove('), 'the music block drag still calls edgeCropMove');
  assert.ok(panel.includes('commitClipRecord'), 'the drag still commits via commitClipRecord');
  // boxIgnoreReason is a separate document-level handler, not part of block drag
  const dragSection = panel.slice(panel.indexOf('const onSfxBlockDown'), panel.indexOf('const onSfxBlockMove'));
  assert.ok(!dragSection.includes('boxIgnoreReason'), 'the block drag does not run the box ignore logic');
});

test('no speech request or speech counter exists in the mix panel', () => {
  const panel = read('../src/MixerPanel.jsx');
  assert.ok(!panel.includes('requestSpeech'), 'no requestSpeech');
  assert.ok(!panel.includes('speak('), 'no speak call');
  assert.ok(!panel.includes('counter'), 'no speech counter');
});