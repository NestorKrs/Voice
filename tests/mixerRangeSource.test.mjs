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
  assert.ok(panel.includes('title="Move end"'), 'out handle title');
  assert.ok(panel.includes('aria-label="Toggle the range"'), 'range toggle button in the mix row');
  assert.ok(panel.includes("Range off"), 'toggle off title');
  assert.ok(panel.includes("Range on"), 'toggle on title');
  assert.ok(panel.includes('M8 4H4v16h4M16 4h4v16h-4'), 'two square brackets icon');
  assert.ok(panel.includes('commitRange(clearRange())'), 'toggle off clears through clearRange');
  assert.ok(panel.includes('commitRange(normalizeRange({ inSec: 0, outSec: mixSecRef.current }'), 'toggle on starts the full mix');
  assert.ok(!panel.includes('mixer-range-clear'), 'the ruler clear button is gone');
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
  assert.ok(panel.includes("'Loop range'"), 'range title');
  assert.ok(panel.includes("'Loop mix'"), 'whole mix title');
  assert.ok(panel.includes('aria-pressed={loopPlay}'), 'aria-pressed driven by loopPlay');
});

test('loopTarget runs in the position loop; startPosition on play', () => {
  const tick = body('const tick = () => {', '}, [playing]);');
  assert.ok(tick.includes('loopTarget('), 'loopTarget consulted in tick');
  assert.ok(tick.includes('engine.seek(target)'), 'tick seeks to loop target');
  assert.ok(panel.includes('startPosition({ positionSec: at, range, enabled: true })'), 'play uses startPosition');
  assert.ok(panel.includes('created.seek(startAt)'), 'engine end with loop seeks to the loop start');
  assert.ok(panel.includes('rangeRef.current ? rangeRef.current.inSec : 0'), 'engine end loops the range, not always 0');
});

test('the range tint and its zoom stop at the last lane bottom inside the lane area', () => {
  assert.ok(panel.includes('const lanesRef = useRef(null)'), 'lanes ref');
  assert.ok(panel.includes('const [rangeArea, setRangeArea] = useState(null)'), 'measured range area state');
  assert.ok(panel.includes('laneTrack && laneTrack.children[1]'), 'measures the lane box for the playhead');
  assert.ok(panel.includes('const rangeLaneRect'), 'the range still uses the track row bottom');
  assert.ok(panel.includes('mixer-range-area'), 'tint and zoom have a lane-area wrapper');
  const areaAt = panel.indexOf('className="mixer-range-area"');
  assert.ok(areaAt > -1, 'lane-area wrapper exists');
  const lanesAt = panel.indexOf('className="mixer-lanes" ref={lanesRef}');
  assert.ok(lanesAt > -1, 'lanes element carries the lanes ref');
  assert.ok(areaAt > lanesAt, 'lane-area wrapper is after the lanes');
  const tintAt = panel.indexOf('className="mixer-range-tint"');
  const zoomAt = panel.indexOf('aria-label="Zoom to the range"');
  assert.ok(tintAt > areaAt, 'tint is inside the lane-area wrapper');
  assert.ok(zoomAt > tintAt, 'zoom is after the tint in the lane-area wrapper');
  const areaEnd = panel.indexOf('</div>', zoomAt);
  assert.ok(areaEnd > zoomAt, 'lane-area wrapper closes after the zoom');
  const buttonStart = panel.lastIndexOf('<button', zoomAt);
  const zoomStyle = panel.slice(buttonStart, panel.indexOf('</button>', zoomAt));
  assert.ok(zoomStyle.includes('bottom: rangeArea ? rangeArea.bottom'), 'zoom bottom is the measured last lane bottom');
  const tintStyle = panel.slice(tintAt, panel.indexOf('/>', tintAt));
  assert.ok(tintStyle.includes('top: rangeArea ? rangeArea.top'), 'tint top is the lanes top');
  assert.ok(tintStyle.includes('bottom: rangeArea ? rangeArea.bottom'), 'tint bottom is the last lane bottom');
  const areaCssAt = css.indexOf('.mixer-range-area {');
  assert.ok(areaCssAt > -1, 'lane-area CSS rule');
  const areaCss = css.slice(areaCssAt, css.indexOf('}', areaCssAt));
  assert.ok(areaCss.includes('position: absolute'), 'lane-area contains the tint and zoom');
  assert.ok(areaCss.includes('left: var(--lane-head-w)'), 'lane-area starts after the head column');
  assert.ok(areaCss.includes('width: calc(100% - var(--lane-head-w))'), 'lane-area is the lane width');
});

test('the playhead is one layer covering the timeline rows', () => {
  const layerAt = panel.indexOf('className="mixer-playhead-layer"');
  assert.ok(layerAt > -1, 'playhead layer exists');
  assert.ok(panel.includes("left: 'var(--lane-head-w)'"), 'the layer starts at the head column');
  const at = panel.indexOf('className="mixer-playhead"');
  assert.ok(at > layerAt, 'playhead line is inside the layer');
  const style = panel.slice(at, panel.indexOf('/>', at));
  assert.ok(style.includes('top: 0'), 'playhead top is the layer top');
  assert.ok(style.includes('bottom: 0'), 'playhead bottom is the layer bottom');
});

test('download slices only when a range is set, suffix in name, save before first await, old titles kept', () => {
  const dl = body('const onDownloadMix', 'setExporting(true);');
  assert.ok(panel.includes('if (activeRange)'), 'the shared render slices only when a range is set');
  assert.ok(dl.includes('range: activeRange'), 'the download passes its range to the shared render');
  assert.ok(panel.includes('sliceRange(rendered.left, rendered.right, rendered.rate, activeRange)'), 'the shared render slices the rendered arrays');
  assert.ok(dl.includes('rangeSuffix(activeRange)'), 'suffix in file name');
  assert.ok(dl.includes("'-mix' + rangeSuffix"), 'base name plus -mix plus suffix');
  assert.ok(panel.includes("' (range)'"), 'success log range marker');
  const saveAt = dl.indexOf('saveFile(fileName');
  const awaitAt = dl.indexOf('await new Promise');
  assert.ok(saveAt > -1 && awaitAt > -1 && saveAt < awaitAt, 'save call stays before first await');
  assert.ok(!panel.includes("'Download the mix as WAV'"), 'old WAV title is gone');
  assert.ok(!panel.includes("'Download the mix as MP3'"), 'old MP3 title is gone');
  assert.ok(!panel.includes("'Download the selected range as WAV'"), 'old range WAV title is gone');
  assert.ok(!panel.includes("'Download the selected range as MP3'"), 'old range MP3 title is gone');
  assert.ok(panel.includes('title={mixExportDisabledReason || undefined}'), 'Download uses the disabled reason only');
});

test('tint and band use secToX; no clipView helper receives seconds', () => {
  assert.ok(panel.includes('secToX(range.inSec, 100)'), 'band positioned with secToX');
  assert.ok(panel.includes('secToX(range.outSec, 100)'), 'band end positioned with secToX');
  assert.ok(panel.includes('timeFromX(event.clientX, drag.left, drag.width'), 'range drag converts with the lane box and timeFromX');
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
  assert.ok(tintRule.includes('color-mix(in srgb, var(--accent) 10%, transparent)'), 'tint is a slight faded teal wash so lane waveforms stay visible');
  assert.ok(tintRule.includes('border-left: 2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'tint marks the range edges in the lanes with faded coral dashes');
  assert.ok(tintRule.includes('pointer-events: none'), 'tint click-through');
  assert.match(css, /\.mixer-range-handle \{[^}]*top: 14px; bottom: 0;/, 'range handles sit below ruler labels without clipping');
});

test('range work adds no speech request', () => {
  assert.ok(!panel.includes('requestSpeech'));
  assert.ok(!panel.includes('counter.'));
});

test('pure fixture: renderMix sliced to the range holds 5 samples at 0.1', () => {
  const voice = new Float32Array(10);
  const music = { channels: [Float32Array.from([0.1, 0.1])] };
  const tracks = [
    { track: 1, volume: 1, mute: false },
    { track: 2, volume: 1, mute: false }, { track: 3, volume: 1, mute: false },
    { track: 4, volume: 1, mute: false }, { track: 5, volume: 1, mute: false },
    { track: 6, volume: 1, mute: false },
  ];
  const musicClip = { id: 'music', track: 1, offsetSec: 0, fullSec: 0.2, trimStartSec: 0, trimEndSec: 0.2, gain: 1, fadeInSec: 0, fadeOutSec: 0, loop: true, duck: false, channels: [Float32Array.from([0.1, 0.1])], rate: 10 };
  const rendered = renderMix({ voice, items: [musicClip], tracks, rate: 10, params: {}, totalSec: 2 });
  const sliced = sliceRange(rendered.left, rendered.right, rendered.rate, { inSec: 0.5, outSec: 1.0 });
  assert.equal(sliced.left.length, 5);
  assert.equal(sliced.right.length, 5);
  for (const ch of [sliced.left, sliced.right]) {
    for (const v of ch) assert.ok(Math.abs(v - 0.1) < 1e-6, 'sample ' + v);
  }
});
