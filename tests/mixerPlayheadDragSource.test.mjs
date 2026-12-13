import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');

const body = (from, to, source = panel) => {
  const at = source.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return source.slice(at, source.indexOf(to, at));
};

test('a press near the playhead scrubs before it pans or draws a range', () => {
  const down = body('const onRulerDown', 'const onRulerMove');
  assert.ok(down.includes('PLAYHEAD_GRAB_PX'), 'grab zone');
  assert.ok(down.includes('onPlayheadPointerDown(event)'), 'starts the scrub');
  assert.ok(down.indexOf('onPlayheadPointerDown(event)') < down.indexOf('onRangeDragDown(event)'), 'before shift range');
  assert.ok(down.indexOf('onPlayheadPointerDown(event)') < down.indexOf('onPanDown(event)'), 'before pan');
  assert.ok(down.includes('.mixer-range-handle'), 'range handles stay clickable');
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
  const move = body('const onPlayheadPointerMove', 'const onPlayheadPointerUp', gestures);
  assert.ok(move.includes('drag.moved = true'), 'first move starts the scrub');
  assert.ok(move.includes('engineRef.current?.pause()'), 'pauses while scrubbing');
  assert.ok(move.includes('paintPlayhead(at)'), 'paints the playhead and readout directly');
  assert.ok(move.includes('seekEngineAt(at, false)'), 'seeks the engine without committing state');
  assert.ok(!move.includes('setPosition'), 'move does not re-render the playhead');
  const up = body('const onPlayheadPointerUp', 'const onPlayheadPointerCancel', gestures);
  assert.ok(up.includes('drag.wasPlaying'), 'remembers whether it was playing');
  assert.ok(up.includes('seekEngineAt(at, true)'), 'commits the final position once');
  assert.ok(up.includes('engineRef.current?.play()'), 'resumes on release');
  assert.ok(up.includes('drag.settled = true'), 'marks the follow-up click');
});

test('the click after a scrub is skipped instead of seeking twice', () => {
  const seek = body('const seekAt', 'const onPlayPause');
  assert.ok(seek.includes('settled'), 'seekAt skips the click after a drag');
});

test('a scrub paints and seeks once per frame and the follow loops wait for it', () => {
  const move = body('const onPlayheadPointerMove', 'const onPlayheadPointerUp', gestures);
  assert.ok(move.includes('drag.pendingX = event.clientX'), 'coalesces pointer moves into one pending position');
  assert.ok(move.includes('drag.raf = requestAnimationFrame'), 'one paint and seek per frame');
  assert.ok(move.includes('playheadTimeAt(drag.pendingX, rect)'), 'maps from the rect read for that frame');
  assert.ok(!move.includes('event.currentTarget.getBoundingClientRect()'), 'does not read the rect per event');
  const up = body('const onPlayheadPointerUp', 'const onPlayheadPointerCancel', gestures);
  assert.ok(up.includes('cancelAnimationFrame(drag.raf)'), 'cancels the pending frame on release');
  assert.ok(up.includes('engineRef.current?.pause()'), 'pauses before the final seek so the seek does not restart audio');
  const guards = panel.match(/playheadDragRef\.current && !playheadDragRef\.current\.settled/g) || [];
  assert.equal(guards.length, 2, 'both follow loops wait for an active scrub');
});

test('the scrub paint positions the playhead as a percentage, not a pixel count', () => {
  const paint = body('const paintPlayhead', 'const onRulerDown');
  assert.ok(paint.includes('secToX(at, 100)'), 'paint converts seconds to a timeline percentage');
  assert.ok(paint.includes("+ '%'"), 'paint appends a percent sign');
  assert.ok(!paint.includes('secToX(at, widthPx)'), 'does not use the pixel width as the percentage');
  const move = body('const onPlayheadPointerMove', 'const onPlayheadPointerUp', gestures);
  assert.ok(!move.includes('paintPlayhead(at, rect.width)'), 'does not pass the pixel width into the paint');
  const up = body('const onPlayheadPointerUp', 'const onPlayheadPointerCancel', gestures);
  assert.ok(!up.includes('paintPlayhead(at, rect.width)'), 'does not pass the pixel width on release');
});