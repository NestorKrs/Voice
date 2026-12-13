import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

test('clip editor gestures apply one animation frame with the latest value', () => {
  // One queue: the newest flush replaces the pending one and a single rAF runs.
  assert.ok(source.includes('const pendingRef = useRef({});'), 'a pending map exists');
  assert.ok(source.includes('const frameRef = useRef(0);'), 'a frame handle exists');
  assert.ok(source.includes('pendingRef.current[key] = flush;'), 'the latest flush replaces the pending one');
  assert.ok(source.includes('if (frameRef.current) return;'), 'a frame already scheduled is reused');
  assert.ok(source.includes('Object.keys(pending).forEach((name) => pending[name]());'), 'the frame runs every pending update once');

  // Scrub, marker, pan, zoom and fade all go through the queue.
  assert.ok(source.includes("scrubSampleRef.current = sampleAtX(base, event.clientX - box.left, box.width);"), 'scrub keeps the latest sample');
  assert.ok(source.includes("requestFrame('scrub'"), 'scrub is queued');
  assert.ok(source.includes("markerPreviewRef.current = { index: markerDrag.index, sample: at }"), 'marker keeps the latest preview');
  assert.ok(source.includes("requestFrame('marker'"), 'marker preview is queued');
  assert.ok(source.includes("requestFrame('pan'"), 'pan is queued');
  assert.ok(source.includes("requestFrame('zoom'"), 'wheel zoom is queued');
  assert.ok(source.includes("requestFrame('fade'"), 'fade drag is queued');

  // The old per-event writes are gone from the gesture handlers.
  assert.ok(source.includes("viewRef.current = next;\n    requestFrame('pan'"), 'the pan writes the latest view and queues the render');
  assert.ok(!source.includes('setFades(next);\n    const base = next[drag.index]'), 'no immediate setFades per fade step');
  assert.ok(!source.includes('setDragPreview({ index: markerDrag.index, sample: at });'), 'no immediate marker preview per move');
  assert.ok(!source.includes('applySpan(base.span / wheelFactor(event.deltaY), anchorSample);'), 'no immediate wheel applySpan');
  assert.ok(source.includes('zoomAt(base, total, wheelFactor(event.deltaY), anchorSample)'), 'wheel zoom passes wheelFactor as the factor');
  assert.ok(!source.includes('zoomAt(base, total, base.span / wheelFactor(event.deltaY), anchorSample)'), 'wheel zoom does not divide by the span');

  // Pointer up commits the exact final value itself.
  assert.ok(source.includes('flushFrame(\'scrub\');'), 'pointer up flushes the scrub');
  assert.ok(source.includes('flushFrame(\'pan\');'), 'pointer up flushes the pan');
  assert.ok(source.includes('flushFrame(\'fade\');'), 'pointer up flushes the fade');
  assert.ok(source.includes('applyCuts(moveMarker(cutsRef.current, markerDrag.index, snapIf(markerDrag.sample, event.shiftKey)));'), 'pointer up commits the marker with one undo step');
  assert.ok(source.includes('seekTo(sample);\n          clipRangeRef.current = null;'), 'pointer up on the waveform seeks through the same commit path');

  // Pending frames are cancelled on unmount and on an audio change.
  assert.ok(source.includes('useEffect(() => () => {\n    cancelFrame();'), 'unmount cancels the pending frame');
  assert.ok(source.includes('useEffect(() => {\n    cancelFrame();\n    const next = audio ? fullView'), 'an audio change cancels the pending frame');
});