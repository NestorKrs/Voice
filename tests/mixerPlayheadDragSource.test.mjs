import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const body = (from, to) => {
  const at = panel.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return panel.slice(at, panel.indexOf(to, at));
};

test('a press near the playhead scrubs before it pans or draws a range', () => {
  const down = body('const onRulerDown', 'const onRulerMove');
  assert.ok(down.includes('PLAYHEAD_GRAB_PX'), 'grab zone');
  assert.ok(down.includes('onPlayheadPointerDown(event)'), 'starts the scrub');
  assert.ok(down.indexOf('onPlayheadPointerDown(event)') < down.indexOf('onRangeDragDown(event)'), 'before shift range');
  assert.ok(down.indexOf('onPlayheadPointerDown(event)') < down.indexOf('onPanDown(event)'), 'before pan');
  assert.ok(down.includes('.mixer-range-handle, .mixer-range-clear, .mixer-range-zoom'), 'range controls stay clickable');
});

test('move, up and cancel route the pointer to the scrub handler', () => {
  const move = body('const onRulerMove', 'const onRulerUp');
  assert.ok(move.indexOf('onPlayheadPointerMove(event)') < move.indexOf('onRangeDragMove(event)'), 'move wins over a range drag');
  const up = body('const onRulerUp', 'const onRulerCancel');
  assert.ok(up.indexOf('onPlayheadPointerUp(event)') < up.indexOf('onRangeDragUp(event)'), 'up wins over a range drag');
  const cancel = body('const onRulerCancel', 'const onZoomRangeClick');
  assert.ok(cancel.indexOf('onPlayheadPointerCancel(event)') < cancel.indexOf('onRangeDragCancel(event)'), 'cancel wins over a range drag');
});

test('a drag paints the playhead directly, pauses on the first move and seeks without a state update', () => {
  const move = body('const onPlayheadPointerMove', 'const onPlayheadPointerUp');
  assert.ok(move.includes('drag.moved = true'), 'first move starts the scrub');
  assert.ok(move.includes('engineRef.current?.pause()'), 'pauses while scrubbing');
  assert.ok(move.includes('paintPlayhead(at, rect.width)'), 'paints the playhead and readout directly');
  assert.ok(move.includes('seekEngineAt(at, false)'), 'seeks the engine without committing state');
  assert.ok(!move.includes('setPosition'), 'move does not re-render the playhead');
  const up = body('const onPlayheadPointerUp', 'const onPlayheadPointerCancel');
  assert.ok(up.includes('drag.wasPlaying'), 'remembers whether it was playing');
  assert.ok(up.includes('seekEngineAt(at, true)'), 'commits the final position once');
  assert.ok(up.includes('engineRef.current?.play()'), 'resumes on release');
  assert.ok(up.includes('drag.settled = true'), 'marks the follow-up click');
});

test('the click after a scrub is skipped instead of seeking twice', () => {
  const seek = body('const seekAt', 'const onPlayPause');
  assert.ok(seek.includes('settled'), 'seekAt skips the click after a drag');
});