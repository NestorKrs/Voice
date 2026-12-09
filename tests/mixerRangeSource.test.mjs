import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { renderMix } from '../src/mixExport.js';
import { sliceRange } from '../src/mixRange.js';

// Fails-if notes: on the old code (no range) the setIn/setOut, loop button,
// sliceRange and suffix assertions fail. If loopTarget were not consulted in
// the position loop, the loop wiring assertion fails. If the download saved
// before slicing or lost the old titles, those assertions fail.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const body = (from, to) => {
  const at = panel.indexOf(from);
  assert.ok(at > -1, 'missing ' + from);
  return panel.slice(at, panel.indexOf(to, at));
};

test('I sets in, O sets out, Alt+X clears, all behind the typing guard', () => {
  const keys = body('const onMixerKeyDown', 'window.addEventListener');
  assert.ok(keys.includes("event.key === 'i'"), 'I handler');
  assert.ok(keys.includes('setIn('), 'I uses setIn');
  assert.ok(keys.includes("event.key === 'o'"), 'O handler');
  assert.ok(keys.includes('setOut('), 'O uses setOut');
  assert.ok(keys.includes("event.key === 'x'"), 'Alt+X branch');
  assert.ok(keys.includes('clearRange()'), 'Alt+X clears through clearRange');
  assert.ok(keys.includes("tag === 'INPUT'"), 'typing guard present');
  assert.ok(keys.includes('isContentEditable'), 'contentEditable guard present');
  assert.ok(keys.includes("event.key !== 'Delete'"), 'Delete behaviour kept');
});

test('ruler Shift+drag uses its own ref; handles commit through setIn/setOut', () => {
  assert.ok(panel.includes('rangeDragRef'), 'range drag ref');
  assert.ok(panel.includes('event.shiftKey'), 'shiftKey check on ruler');
  assert.ok(panel.includes('onRangeHandleDown'), 'handle drag handler');
  assert.ok(panel.includes('pxPerSec0'), 'handle measures pxPerSec at pointerdown');
  assert.ok(panel.includes("setIn(prev, at, mixSecRef.current)"), 'in handle commits via setIn');
  assert.ok(panel.includes("setOut(prev, at, mixSecRef.current)"), 'out handle commits via setOut');
  assert.ok(panel.includes('title="Clear the range"'), 'clear button title');
});

test('loop button copies the clip editor loop svg and both exact titles', () => {
  const dOf = (src, from) => {
    const at = src.indexOf(from);
    assert.ok(at > -1, 'missing ' + from);
    const m = src.slice(at).match(/d="([^"]+)"/);
    assert.ok(m, 'svg path found after ' + from);
    return m[1];
  };
  assert.equal(dOf(panel, 'aria-label="Loop playback"'), dOf(editor, 'aria-label="Loop clips"'), 'same loop path d as clip editor');
  assert.ok(panel.includes('aria-label="Loop playback"'));
  assert.ok(panel.includes("'Loop the range'"), 'range title');
  assert.ok(panel.includes("'Loop the whole mix'"), 'whole mix title');
  assert.ok(panel.includes('aria-pressed={loopPlay}'), 'aria-pressed driven by loopPlay');
});

test('loopTarget runs in the position loop; startPosition on play', () => {
  const tick = body('const tick = () => {', '}, [playing]);');
  assert.ok(tick.includes('loopTarget('), 'loopTarget consulted in tick');
  assert.ok(tick.includes('engine.seek(target)'), 'tick seeks to loop target');
  assert.ok(panel.includes('startPosition({ positionSec: at, range, enabled: true })'), 'play uses startPosition');
  assert.ok(panel.includes('created.seek(0)'), 'engine end with loop seeks to 0');
});

test('download slices only when a range is set, suffix in name, save before first await, old titles kept', () => {
  const dl = body('const onDownloadMix', 'setExporting(true);');
  assert.ok(dl.includes('if (activeRange)'), 'slice conditional on range');
  assert.ok(dl.includes('sliceRange(rendered.left, rendered.right, rendered.rate, activeRange)'), 'slices rendered arrays');
  assert.ok(dl.includes('rangeSuffix(activeRange)'), 'suffix in file name');
  assert.ok(dl.includes("'-mix' + rangeSuffix"), 'base name plus -mix plus suffix');
  assert.ok(panel.includes("' (range)'"), 'success log range marker');
  const saveAt = dl.indexOf('saveFile(fileName');
  const awaitAt = dl.indexOf('await new Promise');
  assert.ok(saveAt > -1 && awaitAt > -1 && saveAt < awaitAt, 'save call stays before first await');
  assert.ok(panel.includes("'Download the mix as WAV'"), 'old WAV title kept');
  assert.ok(panel.includes("'Download the mix as MP3'"), 'old MP3 title kept');
  assert.ok(panel.includes("'Download the selected range as WAV'"), 'range WAV title');
  assert.ok(panel.includes("'Download the selected range as MP3'"), 'range MP3 title');
});

test('tint and band use secToX; no clipView helper receives seconds', () => {
  assert.ok(panel.includes('secToX(range.inSec, 100)'), 'band positioned with secToX');
  assert.ok(panel.includes('secToX(range.outSec, 100)'), 'band end positioned with secToX');
  assert.ok(panel.includes('xToSec(x, drag.width)'), 'drag converts with xToSec');
  for (const call of ['fullView(', 'zoomAt(', 'panByPixels(']) {
    const lines = panel.split('\n').filter((l) => l.includes(call));
    for (const line of lines) {
      assert.ok(!line.includes('inSec') && !line.includes('outSec'), call + ' must not take range seconds: ' + line.trim());
    }
  }
  assert.ok(css.includes('.mixer-range-tint {'), 'tint rule');
  assert.ok(css.includes('.mixer-range-band {'), 'band rule');
  const tintAt = css.indexOf('.mixer-range-tint {');
  const tintRule = css.slice(tintAt, css.indexOf('}', tintAt));
  assert.ok(tintRule.includes('color-mix(in srgb, var(--danger) 8%, transparent)'), 'tint is a slight translucent wash so lane waveforms stay visible');
  assert.ok(tintRule.includes('border-left: 2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'tint marks the range edges in the lanes with faded coral dashes');
  assert.ok(tintRule.includes('pointer-events: none'), 'tint click-through');
});

test('range work adds no speech request', () => {
  assert.ok(!panel.includes('requestSpeech'));
  assert.ok(!panel.includes('counter.'));
});

test('pure fixture: renderMix sliced to the range holds 5 samples at 0.1', () => {
  const voice = new Float32Array(10);
  const music = { channels: [Float32Array.from([0.1, 0.1])] };
  const rendered = renderMix({
    voice, music, rate: 10,
    params: { voiceGain: 0, musicGain: 1, loop: true, musicStartSec: 0 },
    totalSec: 2,
  });
  const sliced = sliceRange(rendered.left, rendered.right, rendered.rate, { inSec: 0.5, outSec: 1.0 });
  assert.equal(sliced.left.length, 5);
  assert.equal(sliced.right.length, 5);
  for (const ch of [sliced.left, sliced.right]) {
    for (const v of ch) assert.ok(Math.abs(v - 0.1) < 1e-6, 'sample ' + v);
  }
});
