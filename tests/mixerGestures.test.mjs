import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlayheadDrag, createTrimDrag, createFadeDrag } from '../src/mixerGestures.js';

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
// Music trim drag (moved from MixerPanel.jsx, batch 20261213-11). Hand values:
// lane 800px at 10px/s full view (40px/s zoomed), trim {2,12}, offset 5,
// full music 20s, voice duration 100s, offset bounds {min:-20, max:100},
// SNAP_PX 12 so the snap threshold at 10px/s is 1.2s, MIN_TRIM_SECONDS 0.1.
function trimSetup(overrides = {}) {
  const calls = { previews: [], dragOffsets: [], snapping: [], commits: [], reloads: 0, captured: [], released: [], stopped: 0, prevented: 0 };
  const deps = {
    trimDragSnapshotRef: { current: null },
    dragRef: { current: null },
    musicLaneRef: { current: { getBoundingClientRect: () => ({ width: 800 }) } },
    musicInfo: { seconds: 20 },
    musicTrim: { startSec: 2, endSec: 12 },
    params: { musicStartSec: 5 },
    durationSec: 100,
    fullMusicSeconds: () => 20,
    offsetBounds: () => ({ min: -20, max: 100 }),
    pxPerSec: () => 10,
    setTrimPreview: (v) => calls.previews.push(v),
    setDragOffset: (v) => calls.dragOffsets.push(v),
    setSnapping: (v) => calls.snapping.push(v),
    commitMusicClip: (patch) => calls.commits.push(patch),
    reloadMusicEngine: () => { calls.reloads += 1; },
    ...overrides,
  };
  const handlers = createTrimDrag(deps);
  const box = {
    setPointerCapture: (id) => calls.captured.push(id),
    hasPointerCapture: (id) => id === 7,
    releasePointerCapture: (id) => calls.released.push(id),
  };
  const down = (side, clientX, opts = {}) => handlers.onTrimHandleDown(side)({
    pointerId: opts.pointerId ?? 7, clientX, button: opts.button ?? 0, ctrlKey: false,
    currentTarget: opts.box ?? box,
    stopPropagation() { calls.stopped += 1; }, preventDefault() { calls.prevented += 1; },
  });
  const move = (clientX, opts = {}) => handlers.onTrimHandleMove({ pointerId: opts.pointerId ?? 7, clientX, ctrlKey: opts.ctrlKey ?? false });
  const up = (clientX, opts = {}) => handlers.onTrimHandleUp({ pointerId: opts.pointerId ?? 7, clientX, currentTarget: box });
  const cancel = (clientX, opts = {}) => handlers.onTrimHandleCancel({ pointerId: opts.pointerId ?? 7, clientX, currentTarget: box });
  return { handlers, calls, deps, box, down, move, up, cancel };
}

test('trim down snapshots the committed trim, offset and lane rate, captures the pointer and previews the base', () => {
  const h = trimSetup();
  h.down('left', 100);
  assert.deepEqual(h.deps.trimDragSnapshotRef.current, { startSec0: 2, endSec0: 12, offsetSec0: 5, x0: 100, pxPerSec0: 10, lanePx: 800, side: 'left', pointerId: 7 });
  assert.deepEqual(h.deps.dragRef.current, { kind: 'trim', side: 'left', pointerId: 7, moved: false });
  assert.deepEqual(h.calls.captured, [7]);
  assert.equal(h.calls.stopped, 1);
  assert.equal(h.calls.prevented, 1);
  assert.deepEqual(h.calls.previews, [{ startSec: 2, endSec: 12 }]);
});

test('trim down does nothing for the wrong button, no music, no lane, a zero lane or a zero rate', () => {
  const wrongButton = trimSetup();
  wrongButton.down('left', 100, { button: 2 });
  assert.equal(wrongButton.deps.trimDragSnapshotRef.current, null);
  const noMusic = trimSetup({ musicInfo: null });
  noMusic.down('left', 100);
  assert.equal(noMusic.deps.trimDragSnapshotRef.current, null);
  const noLane = trimSetup({ musicLaneRef: { current: null } });
  noLane.down('left', 100);
  assert.equal(noLane.deps.trimDragSnapshotRef.current, null);
  const zeroLane = trimSetup({ musicLaneRef: { current: { getBoundingClientRect: () => ({ width: 0 }) } } });
  zeroLane.down('left', 100);
  assert.equal(zeroLane.deps.trimDragSnapshotRef.current, null);
  const zeroRate = trimSetup({ pxPerSec: () => 0 });
  zeroRate.down('left', 100);
  assert.equal(zeroRate.deps.trimDragSnapshotRef.current, null);
  assert.equal(zeroRate.deps.dragRef.current, null);
});

test('trim down with no committed trim previews the full music length', () => {
  const h = trimSetup({ musicTrim: null });
  h.down('right', 100);
  assert.deepEqual(h.calls.previews, [{ startSec: 0, endSec: 20 }]);
  assert.equal(h.deps.trimDragSnapshotRef.current.startSec0, 0);
  assert.equal(h.deps.trimDragSnapshotRef.current.endSec0, 20);
});

test('left trim move shifts start and offset together and sets the drag offset readout', () => {
  const h = trimSetup();
  h.down('left', 100);
  h.move(130); // +30px at 10px/s = +3s: start 2->5, offset 5->8
  assert.deepEqual(h.calls.previews.at(-1), { startSec: 5, endSec: 12 });
  assert.deepEqual(h.calls.dragOffsets, [3]);
  assert.deepEqual(h.calls.snapping, [false]);
  assert.equal(h.deps.dragRef.current.moved, true);
});

test('left trim move clamps at zero start (offset floor 0 in move) and at the minimum trim length', () => {
  const h = trimSetup();
  h.down('left', 100);
  h.move(-900); // -100s wanted; start floor -2s and offset floor -5s win, so -2s
  assert.deepEqual(h.calls.previews.at(-1), { startSec: 0, endSec: 12 });
  assert.deepEqual(h.calls.dragOffsets, [-2]);
  const h2 = trimSetup();
  h2.down('left', 100);
  h2.move(1100); // +100s wanted; end-start floor 0.1s caps start at 11.9
  assert.equal(Math.round(h2.calls.previews.at(-1).startSec * 1000), 11900);
  assert.equal(h2.calls.previews.at(-1).endSec, 12);
});

test('right trim move changes only the end, clamps at the full length and at the minimum length', () => {
  const h = trimSetup();
  h.down('right', 100);
  h.move(150); // +5s: end 12->17, offset readout untouched
  assert.deepEqual(h.calls.previews.at(-1), { startSec: 2, endSec: 17 });
  assert.deepEqual(h.calls.dragOffsets, []);
  const h2 = trimSetup();
  h2.down('right', 100);
  h2.move(1100);
  assert.deepEqual(h2.calls.previews.at(-1), { startSec: 2, endSec: 20 });
  const h3 = trimSetup();
  h3.down('right', 100);
  h3.move(-900);
  assert.equal(Math.round(h3.calls.previews.at(-1).endSec * 1000), 2100);
  assert.equal(h3.calls.previews.at(-1).startSec, 2);
});

test('ctrl snaps the left edge to 0 and the right edge to the voice duration; without ctrl nothing snaps', () => {
  const snapped = trimSetup({ params: { musicStartSec: 2 } });
  snapped.down('left', 100);
  snapped.move(90, { ctrlKey: true }); // -1s puts the offset at 1, within 1.2s of 0, so it snaps to 0 (start 0)
  assert.deepEqual(snapped.calls.previews.at(-1), { startSec: 0, endSec: 12 });
  assert.deepEqual(snapped.calls.snapping, [true]);
  assert.deepEqual(snapped.calls.dragOffsets, [-2]);
  const plain = trimSetup({ params: { musicStartSec: 2 } });
  plain.down('left', 100);
  plain.move(90);
  assert.deepEqual(plain.calls.previews.at(-1), { startSec: 1, endSec: 12 });
  assert.deepEqual(plain.calls.snapping, [false]);

  const rightSnapped = trimSetup({ durationSec: 16 });
  rightSnapped.down('right', 100);
  rightSnapped.move(105, { ctrlKey: true }); // +0.5s: right edge 5+10.5=15.5, within 1.2s of 16, so end 13
  assert.deepEqual(rightSnapped.calls.previews.at(-1), { startSec: 2, endSec: 13 });
  assert.deepEqual(rightSnapped.calls.snapping, [true]);
  const rightPlain = trimSetup({ durationSec: 16 });
  rightPlain.down('right', 100);
  rightPlain.move(105);
  assert.deepEqual(rightPlain.calls.previews.at(-1), { startSec: 2, endSec: 12.5 });
  assert.deepEqual(rightPlain.calls.snapping, [false]);
});

test('a zoomed view (40px/s) moves the trim by smaller seconds for the same pixels', () => {
  const h = trimSetup({ pxPerSec: () => 40 });
  h.down('left', 100);
  assert.equal(h.deps.trimDragSnapshotRef.current.pxPerSec0, 40);
  h.move(180); // +80px at 40px/s = +2s
  assert.deepEqual(h.calls.previews.at(-1), { startSec: 4, endSec: 12 });
  assert.deepEqual(h.calls.dragOffsets, [2]);
});

test('a trim move with no drag active or another pointer id does nothing', () => {
  const h = trimSetup();
  h.move(200);
  assert.deepEqual(h.calls.previews, []);
  h.down('left', 100);
  h.calls.previews.length = 0;
  h.move(300, { pointerId: 8 });
  assert.deepEqual(h.calls.previews, []);
  assert.deepEqual(h.calls.snapping, []);
  assert.equal(h.deps.dragRef.current.moved, false);
});

test('trim release commits exactly once with trim and offset, reloads once, clears state and releases capture', () => {
  const h = trimSetup();
  h.down('left', 100);
  h.move(130);
  h.up(130);
  assert.deepEqual(h.calls.commits, [{ trimStartSec: 5, trimEndSec: 12, musicStartSec: 8 }]);
  assert.equal(h.calls.reloads, 1);
  assert.deepEqual(h.calls.released, [7]);
  assert.equal(h.deps.trimDragSnapshotRef.current, null);
  assert.equal(h.deps.dragRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.equal(h.calls.dragOffsets.at(-1), null);
  assert.equal(h.calls.snapping.at(-1), false);
  h.up(130);
  assert.equal(h.calls.commits.length, 1, 'a second release commits nothing');
  assert.equal(h.calls.reloads, 1);
});

test('trim release recomputes from the release X and writes no fade value', () => {
  const h = trimSetup();
  h.down('right', 100);
  h.move(150);
  h.up(200); // +10s from the release X: end 12->20 (clamped to the full length)
  assert.deepEqual(h.calls.commits, [{ trimStartSec: 2, trimEndSec: 20, musicStartSec: 5 }]);
  assert.equal('fadeInSec' in h.calls.commits[0], false);
  assert.equal('fadeOutSec' in h.calls.commits[0], false);
});

test('a trim release that never moved commits nothing but still clears the preview', () => {
  const h = trimSetup();
  h.down('left', 100);
  h.up(100);
  assert.deepEqual(h.calls.commits, []);
  assert.equal(h.calls.reloads, 0);
  assert.equal(h.deps.trimDragSnapshotRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.deepEqual(h.calls.released, [7]);
});

test('trim cancel clears the drag and preview and never commits', () => {
  const h = trimSetup();
  h.down('left', 100);
  h.move(130);
  h.cancel(130);
  assert.deepEqual(h.calls.commits, []);
  assert.equal(h.calls.reloads, 0);
  assert.equal(h.deps.trimDragSnapshotRef.current, null);
  assert.equal(h.deps.dragRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.deepEqual(h.calls.released, [7]);
  const idle = trimSetup();
  idle.cancel(100);
  assert.deepEqual(idle.calls.previews, [], 'cancel with no drag does nothing');
});

// Music fade drag: clipSec is the trimmed length (12-2=10), pxPerSec 10 unless overridden.
function fadeSetup(overrides = {}) {
  const calls = { previews: [], dragOffsets: [], snapping: [], commits: [], captured: [], released: [], stopped: 0, prevented: 0 };
  const deps = {
    fadeDragSnapshotRef: { current: null },
    dragRef: { current: null },
    musicLaneRef: { current: { getBoundingClientRect: () => ({ width: 800 }) } },
    musicInfo: { seconds: 20 },
    musicTrim: { startSec: 2, endSec: 12 },
    params: { fadeInSec: 1, fadeOutSec: 2 },
    fullMusicSeconds: () => 20,
    pxPerSec: () => 10,
    setFadePreview: (v) => calls.previews.push(v),
    setDragOffset: (v) => calls.dragOffsets.push(v),
    setSnapping: (v) => calls.snapping.push(v),
    commitMusicClip: (patch) => calls.commits.push(patch),
    ...overrides,
  };
  const handlers = createFadeDrag(deps);
  const box = {
    setPointerCapture: (id) => calls.captured.push(id),
    hasPointerCapture: (id) => id === 7,
    releasePointerCapture: (id) => calls.released.push(id),
  };
  const down = (side, clientX, opts = {}) => handlers.onFadeHandleDown(side)({
    pointerId: opts.pointerId ?? 7, clientX, button: opts.button ?? 0,
    currentTarget: opts.box ?? box,
    stopPropagation() { calls.stopped += 1; }, preventDefault() { calls.prevented += 1; },
  });
  const move = (clientX, opts = {}) => handlers.onFadeHandleMove({ pointerId: opts.pointerId ?? 7, clientX });
  const up = (clientX, opts = {}) => handlers.onFadeHandleUp({ pointerId: opts.pointerId ?? 7, clientX, currentTarget: box });
  const cancel = (clientX, opts = {}) => handlers.onFadeHandleCancel({ pointerId: opts.pointerId ?? 7, clientX, currentTarget: box });
  return { handlers, calls, deps, box, down, move, up, cancel };
}

test('fade down snapshots the committed fades, trimmed length and lane rate, captures and previews the base', () => {
  const h = fadeSetup();
  h.down('in', 100);
  assert.deepEqual(h.deps.fadeDragSnapshotRef.current, { fadeSec0: 1, otherFadeSec: 2, clipSec: 10, x0: 100, pxPerSec0: 10, edge: 'in', pointerId: 7 });
  assert.deepEqual(h.deps.dragRef.current, { kind: 'fade', side: 'in', pointerId: 7, moved: false });
  assert.deepEqual(h.calls.captured, [7]);
  assert.equal(h.calls.stopped, 1);
  assert.equal(h.calls.prevented, 1);
  assert.deepEqual(h.calls.previews, [{ fadeInSec: 1, fadeOutSec: 2 }]);
  const out = fadeSetup();
  out.down('out', 100);
  assert.equal(out.deps.fadeDragSnapshotRef.current.fadeSec0, 2);
  assert.equal(out.deps.fadeDragSnapshotRef.current.otherFadeSec, 1);
  assert.equal(out.deps.fadeDragSnapshotRef.current.edge, 'out');
});

test('fade down does nothing for the wrong button, no music, no lane or a zero lane; a zero rate captures first (old quirk)', () => {
  const wrongButton = fadeSetup();
  wrongButton.down('in', 100, { button: 2 });
  assert.equal(wrongButton.deps.fadeDragSnapshotRef.current, null);
  const noMusic = fadeSetup({ musicInfo: null });
  noMusic.down('in', 100);
  assert.equal(noMusic.deps.fadeDragSnapshotRef.current, null);
  const noLane = fadeSetup({ musicLaneRef: { current: null } });
  noLane.down('in', 100);
  assert.equal(noLane.deps.fadeDragSnapshotRef.current, null);
  const zeroLane = fadeSetup({ musicLaneRef: { current: { getBoundingClientRect: () => ({ width: 0 }) } } });
  zeroLane.down('in', 100);
  assert.equal(zeroLane.deps.fadeDragSnapshotRef.current, null);
  assert.deepEqual(zeroLane.calls.captured, []);
  const zeroRate = fadeSetup({ pxPerSec: () => 0 });
  zeroRate.down('in', 100);
  assert.equal(zeroRate.deps.fadeDragSnapshotRef.current, null);
  assert.equal(zeroRate.deps.dragRef.current, null);
  assert.deepEqual(zeroRate.calls.captured, [7], 'capture happens before the zero-rate return, as in the old code');
});

test('fade down with no committed trim uses the full music length as clipSec', () => {
  const h = fadeSetup({ musicTrim: null });
  h.down('in', 100);
  assert.equal(h.deps.fadeDragSnapshotRef.current.clipSec, 20);
});

test('fade in grows moving right; fade out grows moving left and shrinks moving right', () => {
  const h = fadeSetup();
  h.down('in', 100);
  h.move(120); // +20px at 10px/s = +2s: fade in 1->3
  assert.deepEqual(h.calls.previews.at(-1), { fadeInSec: 3, fadeOutSec: 2 });
  assert.equal(h.deps.dragRef.current.moved, true);
  const out = fadeSetup();
  out.down('out', 100);
  out.move(80); // -20px = -2s: fade out 2->4 (pointer left grows)
  assert.deepEqual(out.calls.previews.at(-1), { fadeInSec: 1, fadeOutSec: 4 });
  out.move(120); // +2s: fade out 2->0 (pointer right shrinks)
  assert.deepEqual(out.calls.previews.at(-1), { fadeInSec: 1, fadeOutSec: 0 });
});

test('fades clamp at 0 and at clipSec minus the other fade; a clamped-to-start move previews nothing', () => {
  const h = fadeSetup();
  h.down('in', 100);
  h.move(10000); // fade in max is 10-2=8
  assert.deepEqual(h.calls.previews.at(-1), { fadeInSec: 8, fadeOutSec: 2 });
  h.move(-10000);
  assert.deepEqual(h.calls.previews.at(-1), { fadeInSec: 0, fadeOutSec: 2 });
  const out = fadeSetup();
  out.down('out', 100);
  out.move(-10000); // fade out max is 10-1=9
  assert.deepEqual(out.calls.previews.at(-1), { fadeInSec: 1, fadeOutSec: 9 });
  const full = fadeSetup({ params: { fadeInSec: 1, fadeOutSec: 9 } });
  full.down('in', 100);
  full.move(150); // max is 10-9=1, which equals the start, so no new preview
  assert.equal(full.calls.previews.length, 1);
});

test('a fade move with no drag active, another pointer id, or a sub-0.001s delta does nothing', () => {
  const h = fadeSetup();
  h.move(200);
  assert.deepEqual(h.calls.previews, []);
  h.down('in', 100);
  h.calls.previews.length = 0;
  h.move(300, { pointerId: 8 });
  assert.deepEqual(h.calls.previews, []);
  assert.equal(h.deps.dragRef.current.moved, false);
  h.move(100.005); // 0.0005s at 10px/s, below the 0.001s guard
  assert.deepEqual(h.calls.previews, []);
  assert.equal(h.deps.dragRef.current.moved, false);
});

test('a zoomed view (40px/s) moves the fade by smaller seconds for the same pixels', () => {
  const h = fadeSetup({ pxPerSec: () => 40 });
  h.down('in', 100);
  assert.equal(h.deps.fadeDragSnapshotRef.current.pxPerSec0, 40);
  h.move(180); // +80px at 40px/s = +2s
  assert.deepEqual(h.calls.previews.at(-1), { fadeInSec: 3, fadeOutSec: 2 });
});

test('fade release commits exactly once, clears state and releases capture; a second release commits nothing', () => {
  const h = fadeSetup();
  h.down('in', 100);
  h.move(120);
  h.up(120);
  assert.deepEqual(h.calls.commits, [{ fadeInSec: 3 }]);
  assert.deepEqual(h.calls.released, [7]);
  assert.equal(h.deps.fadeDragSnapshotRef.current, null);
  assert.equal(h.deps.dragRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.deepEqual(h.calls.dragOffsets, [null]);
  assert.deepEqual(h.calls.snapping, [false]);
  h.up(120);
  assert.equal(h.calls.commits.length, 1, 'a second release commits nothing');
});

test('fade release recomputes from the release X; fade out commits on a leftward release', () => {
  const h = fadeSetup();
  h.down('in', 100);
  h.move(120);
  h.up(150); // +50px = +5s from the release X: fade in 1->6
  assert.deepEqual(h.calls.commits, [{ fadeInSec: 6 }]);
  const out = fadeSetup();
  out.down('out', 100);
  out.move(80);
  out.up(80); // -2s: fade out 2->4
  assert.deepEqual(out.calls.commits, [{ fadeOutSec: 4 }]);
});

test('a fade release that never moved commits nothing but still clears the preview', () => {
  const h = fadeSetup();
  h.down('out', 100);
  h.up(100);
  assert.deepEqual(h.calls.commits, []);
  assert.equal(h.deps.fadeDragSnapshotRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.deepEqual(h.calls.released, [7]);
});

test('fade cancel resets the drag offset and preview and never commits', () => {
  const h = fadeSetup();
  h.down('in', 100);
  h.move(120);
  h.cancel(120);
  assert.deepEqual(h.calls.commits, []);
  assert.equal(h.deps.fadeDragSnapshotRef.current, null);
  assert.equal(h.deps.dragRef.current, null);
  assert.equal(h.calls.previews.at(-1), null);
  assert.deepEqual(h.calls.dragOffsets, [null]);
  assert.deepEqual(h.calls.snapping, [false]);
  assert.deepEqual(h.calls.released, [7]);
  const idle = fadeSetup();
  idle.cancel(100);
  assert.deepEqual(idle.calls.previews, [], 'cancel with no drag does nothing');
});
