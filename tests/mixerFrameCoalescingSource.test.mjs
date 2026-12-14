import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const gestures = readFileSync(new URL('../src/mixerGestures.js', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');

const slice = (from, to) => {
  const at = panel.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return panel.slice(at, panel.indexOf(to, at));
};

const sliceGestures = (from, to) => {
  const at = gestures.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return gestures.slice(at, gestures.indexOf(to, at));
};

test('the playback loop paints every frame and commits the position at most 250 ms', () => {
  const loop = slice('// Playhead and readout follow getPosition', '// The bottom bar reads the Mixer position');
  assert.ok(loop.includes('paintPlayhead(at)'), 'the loop paints the playhead and readout every frame');
  assert.ok(loop.includes('POSITION_COMMIT_MS'), 'the position state commits on the 250 ms throttle');
  assert.ok(loop.includes('if (now - lastCommitted >= POSITION_COMMIT_MS)'), 'the commit is time-gated');
  assert.ok(loop.includes('cancelAnimationFrame(raf)'), 'the loop stops on pause/unmount');
  assert.ok(loop.includes('loopTarget('), 'the loop still checks the range/loop target every frame');
});

test('the zoomed follow still reads the engine position every frame', () => {
  const follow = slice('// Playhead follow while playing', '// The trim and offset the strip shows');
  assert.ok(follow.includes('engine.getPosition()'), 'the follow reads the engine position each frame');
  assert.ok(follow.includes('ensureVisible(base, mixSamples'), 'the follow keeps the playhead visible');
});

test('the mixer passes the live engine ref and the caption segments to the video', () => {
  assert.ok(panel.includes('positionRef={engineRef}'), 'the video gets the engine ref for the live position');
  assert.ok(panel.includes('captionSegments={captionSegments}'), 'the video gets the caption segments');
  assert.equal(panel.includes('visible={videoTargetSec('), false, 'the panel no longer computes the throttled visible flag');
  assert.equal(panel.includes('caption={captionCue'), false, 'the panel no longer passes the throttled caption');
});

test('the video reads the live position and changes caption state only on a cue change', () => {
  assert.ok(video.includes('const livePosition = () =>'), 'the video has a live position reader');
  assert.ok(video.includes('positionRef.current'), 'the reader uses the engine ref');
  assert.ok(video.includes('if (text === captionTextRef.current) return;'), 'the caption state is set only on a cue change');
  assert.ok(video.includes('applyPosition(video, positionSec, false)'), 'paused applies the committed position');
  assert.ok(video.includes('requestAnimationFrame(tick)'), 'the live loop runs while playing');
});

test('the wheel composes every delta and applies one view per animation frame', () => {
  const wheel = slice('// Wheel zoom around the pointer', '// A music-drag frame pending');
  assert.ok(wheel.includes('pendingRef.view = zoomAt(base, mixSamples, wheelFactor(event.deltaY), anchorSample)'), 'each wheel event composes onto the pending view');
  assert.ok(wheel.includes('if (!pendingRef.raf) pendingRef.raf = requestAnimationFrame(flush)'), 'one frame is scheduled per burst');
  assert.ok(wheel.includes('const next = pendingRef.view;'), 'the flush takes the latest view');
  assert.ok(wheel.includes('if (next) setMixView(next);'), 'the flush applies exactly one state update');
  assert.ok(wheel.includes('cancelAnimationFrame(pendingRef.raf)'), 'the pending frame is cancelled on unmount');
});

test('the music drag stores the latest preview and applies it in one frame', () => {
  const move = sliceGestures('const onMusicPointerMove =', 'const onMusicPointerUp =');
  assert.ok(move.includes('drag.pending = {'), 'the move stores the latest preview');
  assert.ok(move.includes('if (!drag.raf) drag.raf = requestAnimationFrame(() => flushMusicDrag(drag))'), 'one frame per burst');
  assert.ok(!move.includes('setDragOffset('), 'the move does not set state directly');
  const flush = sliceGestures('const flushMusicDrag = (drag) => {', 'const onMusicPointerDown =');
  assert.ok(flush.includes('setSnapping(pending.snapping);'), 'the flush applies snapping');
  assert.ok(flush.includes('setTrimPreview(pending.trimPreview);'), 'the flush applies the trim preview');
  assert.ok(flush.includes('setDragOffset(pending.dragOffset);'), 'the flush applies the offset readout');
  assert.ok(flush.includes('commitMusicClip(pending.commit)'), 'the flush commits the newest crop');
});

test('music drag up and cancel drop the pending frame', () => {
  const up = sliceGestures('const onMusicPointerUp =', 'const onMusicPointerCancel =');
  assert.ok(up.includes('cancelAnimationFrame(drag.raf)'), 'up cancels the pending frame');
  assert.ok(up.includes('drag.pending = null;'), 'up drops the pending preview');
  const cancel = sliceGestures('const onMusicPointerCancel =', 'return { onMusicPointerDown');
  assert.ok(cancel.includes('cancelAnimationFrame(drag.raf)'), 'cancel cancels the pending frame');
  assert.ok(cancel.includes('drag.pending = null;'), 'cancel drops the pending preview');
});