import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('wheel listener is native passive:false with matching removal and drag guard', () => {
  assert.ok(panel.includes("wrap.addEventListener('wheel', onWheel, { passive: false })"));
  assert.ok(panel.includes("wrap.removeEventListener('wheel', onWheel, { passive: false })"));
  assert.ok(panel.includes('zoomAt(base, mixSamples, wheelFactor(event.deltaY), anchorSample)'));
  assert.ok(panel.includes('if (dragRef.current || panRef.current) return;'));
  const wheelAt = panel.indexOf("wrap.addEventListener('wheel'");
  const wheelSlice = panel.slice(wheelAt - 900, wheelAt);
  assert.ok(wheelSlice.indexOf('if (dragRef.current || panRef.current) return;') < wheelSlice.indexOf('event.preventDefault()'), 'preventDefault only after the drag guard');
});

test('pan uses panByPixels from the snapshot with a 4 px threshold (ruler and middle pan)', () => {
  assert.ok(panel.includes('Math.abs(dx) < 4'));
  assert.ok(panel.includes('panByPixels(pan.view, mixSamples, -dx, pan.width)'));
  assert.ok(panel.includes('setPointerCapture(event.pointerId)'));
  // Retargeted 2026-12-09: the voice lane left pan was removed by the
  // 0.2.235 box task; the pan still lives on the ruler and the middle-mouse lanes wrap.
  assert.ok(panel.includes('onPointerDown={onRulerDown}'), 'the ruler pan remains');
  assert.ok(panel.includes('onPointerDownCapture={onMidPanDown}'), 'the middle-mouse pan remains');
});

test('double-click shows full view through setMixView', () => {
  assert.ok(panel.includes('setMixView(fullView(mixSamples))'));
  assert.ok(panel.includes('onDoubleClick={showFullView}'));
  assert.ok(panel.includes('if (insideBlock) {'));
});

test('zoom buttons exist with the four titles and disabled expressions', () => {
  assert.ok(panel.includes('aria-label="Zoom out"'));
  assert.ok(panel.includes('aria-label="Zoom in"'));
  assert.ok(panel.includes("'Already showing everything.'"));
  assert.ok(panel.includes("'Maximum zoom.'"));
  assert.ok(panel.includes("'Zoom out'"));
  assert.ok(panel.includes("'Zoom in'"));
  assert.ok(panel.includes('disabled={isFullView(currentMixView, mixSamples)}'));
  assert.ok(panel.includes('disabled={currentMixView.span <= MIN_SPAN}'));
  const outAt = panel.indexOf('aria-label="Zoom out"');
  const rowAt = panel.indexOf('className="mixer-mix-row"');
  assert.ok(outAt > rowAt, 'zoom buttons sit in the row under all lanes');
});

test('ensureVisible is used only inside a playing branch', () => {
  const followAt = panel.indexOf('Playhead follow while playing');
  assert.ok(followAt > -1);
  const slice = panel.slice(followAt, followAt + 1200);
  assert.ok(slice.includes('if (!playing) return undefined;'));
  assert.ok(slice.includes('playingRef.current'));
  assert.ok(slice.includes('ensureVisible(base, mixSamples'));
  assert.ok(slice.indexOf('playingRef.current') < slice.indexOf('ensureVisible('));
});

test('every view write in zoom paths goes through setMixView', () => {
  assert.equal((panel.match(/setMixViewState\(/g) || []).length, 1);
  assert.ok(panel.includes('setMixView(zoomAt('));
  assert.ok(panel.includes('setMixView(panByPixels('));
  assert.ok(panel.includes('setMixView(fullView('));
});
