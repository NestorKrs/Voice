import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayheadDrag } from '../src/mixerGestures.js';

// The trim/fade drag tests in the old version of this file targeted
// createTrimDrag/createFadeDrag, which were never extracted into
// mixerGestures.js (docs/mixer-repair.md: the handlers are still in
// MixerPanel as onSfxTrim*/onSfxFade*). Per batch 20261227-7 Task 2 step 4
// they move to UNCLEAR: there is no factory target in the current code.
// This file keeps the 10 playhead tests, which have a live target.

const rect = (left, width) => ({ left, width });

function setup(overrides = {}) {
  const calls = { seeks: [], paints: [], positions: [], playing: [], statuses: [], logs: [], captured: [], released: [], cancelled: 0, pauses: 0, plays: 0, suppressed: 0 };
  const drag = { current: null };
  const engine = {
    seek: (at) => calls.seeks.push(at),
    pause: () => { calls.pauses += 1; },
    play: () => { calls.plays += 1; return true; },
  };
  const frames = [];
  const oldRaf = globalThis.requestAnimationFrame;
  const oldCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = (cb) => { frames.push(cb); return frames.length; };
  globalThis.cancelAnimationFrame = () => { calls.cancelled += 1; };
  const deps = {
    playheadDragRef: drag,
    timelineRef: { current: { getBoundingClientRect: () => rect(208, 800) } },
    laneBox: () => rect(208, 800),
    viewSec: () => ({ startSec: 0, spanSec: 100 }),
    voiceInfo: { total: 100, rate: 1 },
    mixSec: 100,
    engineRef: { current: engine },
    playing: true,
    setPlaying: (v) => calls.playing.push(v),
    setPosition: (v) => calls.positions.push(v),
    showStatus: (message, isError) => calls.statuses.push([message, isError]),
    logEvent: (message) => calls.logs.push(message),
    suppressNextClick: () => { calls.suppressed += 1; },
    paintPlayhead: (at) => calls.paints.push(at),
    movePx: 3,
    ...overrides,
  };
  const handlers = createPlayheadDrag(deps);
  const down = (clientX, { pointerId = 7, button = 0, fromLane = false } = {}) => {
    const box = {
      setPointerCapture: (id) => calls.captured.push(id),
      hasPointerCapture: (id) => id === pointerId,
      releasePointerCapture: (id) => calls.released.push(id),
    };
    handlers.onPlayheadPointerDown({
      pointerId, clientX, button, fromLane,
      currentTarget: box,
      stopPropagation() {}, preventDefault() {},
    }, fromLane);
  };
  const move = (clientX, pointerId = 7) => handlers.onPlayheadPointerMove({ pointerId, clientX });
  const up = (clientX, pointerId = 7, fromLane = false) => {
    const box = {
      hasPointerCapture: (id) => id === pointerId,
      releasePointerCapture: (id) => calls.released.push(id),
    };
    handlers.onPlayheadPointerUp({ pointerId, clientX, currentTarget: box, fromLane });
  };
  const cancel = (clientX, pointerId = 7) => {
    const box = {
      hasPointerCapture: (id) => id === pointerId,
      releasePointerCapture: (id) => calls.released.push(id),
    };
    handlers.onPlayheadPointerCancel({ pointerId, clientX, currentTarget: box });
  };
  const runFrame = () => { const cb = frames.shift(); if (cb) cb(); };
  return { handlers, calls, drag, frames, down, move, up, cancel, runFrame, restore: () => {
    globalThis.requestAnimationFrame = oldRaf;
    globalThis.cancelAnimationFrame = oldCancel;
  } };
}

test('pointer down needs the primary button, a voice, a positive mix and an engine', () => {
  const h = setup();
  h.down(300, { button: 2 });
  assert.equal(h.drag.current, null, 'right button does not start a drag');
  h.restore();

  const noVoice = setup({ voiceInfo: null });
  noVoice.down(300);
  assert.equal(noVoice.drag.current, null, 'no voice does not start a drag');
  noVoice.restore();

  const noMix = setup({ mixSec: 0 });
  noMix.down(300);
  assert.equal(noMix.drag.current, null, 'zero mix does not start a drag');
  noMix.restore();

  const noEngine = setup({ engineRef: { current: null } });
  noEngine.down(300);
  assert.equal(noEngine.drag.current, null, 'no engine does not start a drag');
  noEngine.restore();
});

test('pointer down records the drag, the start X and whether it was playing, and captures the pointer', () => {
  const h = setup({ playing: false });
  h.down(300);
  assert.equal(h.drag.current.pointerId, 7);
  assert.equal(h.drag.current.startX, 300);
  assert.equal(h.drag.current.pendingX, 300);
  assert.equal(h.drag.current.wasPlaying, false);
  assert.equal(h.drag.current.moved, false);
  assert.equal(h.drag.current.settled, false);
  assert.deepEqual(h.calls.captured, [7]);
  h.restore();
});

test('a move with no drag active or another pointer id does nothing', () => {
  const h = setup();
  h.move(500);
  assert.equal(h.calls.paints.length, 0, 'no drag: no paint');
  assert.equal(h.calls.seeks.length, 0, 'no drag: no seek');
  assert.equal(h.frames.length, 0, 'no drag: no frame scheduled');

  h.down(300);
  h.move(500, 8);
  assert.equal(h.calls.paints.length, 0, 'other pointer: no paint');
  assert.equal(h.calls.seeks.length, 0, 'other pointer: no seek');
  assert.equal(h.frames.length, 0, 'other pointer: no frame scheduled');
  h.restore();
});

test('one frame paints and seeks without committing state, and pauses on the first moved frame', () => {
  const h = setup({ playing: true });
  h.down(300);
  h.move(400);
  assert.equal(h.frames.length, 1, 'one frame scheduled per burst');
  h.runFrame();
  assert.deepEqual(h.calls.paints, [24], 'paints the mapped time');
  assert.deepEqual(h.calls.seeks, [24], 'seeks without committing');
  assert.deepEqual(h.calls.positions, [], 'move does not setPosition');
  assert.deepEqual(h.calls.playing, [false], 'pauses and clears playing on the first moved frame');
  assert.equal(h.calls.pauses, 1);
  h.restore();
});

test('a second move in the same burst is coalesced and does not schedule another frame', () => {
  const h = setup({ playing: false });
  h.down(300);
  h.move(350);
  h.move(360);
  assert.equal(h.frames.length, 1, 'one frame for two moves');
  h.runFrame();
  assert.deepEqual(h.calls.paints, [19], 'last pending position');
  assert.deepEqual(h.calls.seeks, [19]);
  h.restore();
});

test('the mapping clamps at both ends and follows the zoom window', () => {
  const h = setup();
  h.down(208);
  h.move(0);
  h.runFrame();
  assert.deepEqual(h.calls.paints, [0], 'before the lane clamps to the window start');

  const h2 = setup();
  h2.down(1008);
  h2.move(2000);
  h2.runFrame();
  assert.deepEqual(h2.calls.paints, [100], 'after the lane clamps to the window end');

  const zoomed = setup({ viewSec: () => ({ startSec: 10, spanSec: 5 }) });
  zoomed.down(208);
  zoomed.move(608);
  zoomed.runFrame();
  assert.deepEqual(zoomed.calls.paints, [12.5], 'zoomed view maps the middle');

  const zoomedEnd = setup({ viewSec: () => ({ startSec: 10, spanSec: 5 }) });
  zoomedEnd.down(208);
  zoomedEnd.move(0);
  zoomedEnd.runFrame();
  assert.deepEqual(zoomedEnd.calls.paints, [10], 'zoomed start');

  const zoomedFull = setup({ viewSec: () => ({ startSec: 10, spanSec: 5 }) });
  zoomedFull.down(1008);
  zoomedFull.move(2000);
  zoomedFull.runFrame();
  assert.deepEqual(zoomedFull.calls.paints, [15], 'zoomed end');
  h.restore(); h2.restore(); zoomed.restore(); zoomedEnd.restore(); zoomedFull.restore();
});

test('release commits once, resumes when it was playing and moved, and skips the click from a lane', () => {
  const h = setup({ playing: true });
  h.down(300, { fromLane: true });
  h.move(700);
  h.runFrame();
  h.calls.paints.length = 0;
  h.calls.seeks.length = 0;
  h.up(700);
  assert.deepEqual(h.calls.paints, [61.5], 'paints the final time');
  assert.deepEqual(h.calls.seeks, [61.5], 'one committed seek');
  assert.deepEqual(h.calls.positions, [61.5], 'commits the position once');
  assert.equal(h.calls.pauses, 2, 'paused on the first move and again before the final seek');
  assert.equal(h.calls.plays, 1, 'resumes on release');
  assert.deepEqual(h.calls.playing, [false, true], 'clears playing on move, restores on release');
  assert.equal(h.calls.suppressed, 1, 'lane scrub skips the next click');
  assert.equal(h.drag.current.settled, true, 'marks the drag settled');
  h.restore();
});

test('a plain click commits without pausing, resuming or skipping the click', () => {
  const h = setup({ playing: true });
  h.down(300);
  h.up(301);
  assert.deepEqual(h.calls.seeks, [11.625], 'seeks the click time');
  assert.deepEqual(h.calls.positions, [11.625], 'commits it');
  assert.equal(h.calls.pauses, 0, 'does not pause on a click');
  assert.equal(h.calls.plays, 0, 'does not resume on a click');
  assert.equal(h.calls.suppressed, 0, 'does not suppress the click');
  h.restore();
});

test('cancel commits the final time and does not suppress the click', () => {
  const h = setup({ playing: true });
  h.down(300);
  h.move(700);
  assert.equal(h.frames.length, 1, 'a frame is pending');
  h.cancel(700);
  assert.equal(h.calls.cancelled, 1, 'cancels the pending frame');
  assert.deepEqual(h.calls.seeks, [61.5], 'commits the final time');
  assert.deepEqual(h.calls.positions, [61.5]);
  assert.equal(h.calls.suppressed, 0, 'cancel does not skip a click');
  assert.equal(h.drag.current.settled, true);
  h.restore();
});

test('release cancels a pending frame before committing', () => {
  const h = setup({ playing: false });
  h.down(300);
  h.move(700);
  assert.equal(h.frames.length, 1);
  h.up(700);
  assert.equal(h.calls.cancelled, 1, 'the pending frame is cancelled');
  assert.deepEqual(h.calls.seeks, [61.5], 'still commits once');
  h.restore();
});