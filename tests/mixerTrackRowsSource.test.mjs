import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes:
// - a track is not one grid row -> the row/head/lane counts fail.
// - the old heads column returns -> the old-class test fails.
// - the ruler row or a track row leaves the rows wrapper -> containment fails.
// - the playhead is duplicated, outside the layer, or the layer is not at 208px -> fails.
// - the chip row moves after the timeline -> fails.
// - the timeline still has a 1060px limit -> fails.
// - the second hint returns or the remaining hint loses its background -> fails.
// - a handler or ref from V3/V5 is renamed -> fails.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const count = (haystack, needle) => haystack.split(needle).length - 1;

const rule = (selector) => {
  const at = css.indexOf(selector + ' {');
  assert.ok(at > -1, 'missing .css rule for ' + selector);
  return css.slice(at, css.indexOf('}', at));
};

test('four track rows, each with one head and one lane, in VOICE SFX MUSIC VIDEO order', () => {
  const names = ['VOICE', 'SFX', 'MUSIC', 'VIDEO'];
  const rows = [];
  let cursor = 0;
  for (let index = 0; index < 4; index += 1) {
    const at = panel.indexOf("className={'mixer-track-row", cursor);
    assert.ok(at > -1, 'track row ' + (index + 1) + ' is missing');
    const end = index === 3 ? panel.length : panel.indexOf("className={'mixer-track-row", at + 1);
    assert.ok(end > at, 'track row ' + (index + 1) + ' is empty');
    rows.push(panel.slice(at, end));
    cursor = end;
  }
  assert.equal(rows.length, 4, 'there must be exactly four track rows');
  rows.forEach((row, index) => {
    const name = names[index];
    if (index === 0) {
      assert.ok(row.includes('<LaneHeader'), 'VOICE row uses the shared lane header');
      assert.ok(row.includes('label="VOICE"'), 'the VOICE label is passed to the lane header');
      assert.equal((row.match(/mixer-track-head-name">VOICE<\/span>/g) || []).length, 0, 'VOICE is not duplicated inline');
    } else {
      assert.ok(row.includes('<span className="mixer-track-head-name">' + name + '</span>'), name + ' head is missing in row ' + (index + 1));
    }
    const headCount = index === 0
      ? (row.match(/<LaneHeader/g) || []).length
      : (row.match(/className="mixer-track-head( edit-lane-head)?"/g) || []).length + (row.match(/className=\{?'mixer-track-head( edit-lane-head)?'[^}]*'/g) || []).length;
    assert.equal(headCount, 1, name + ' must have exactly one head');
    if (index === 3) {
      assert.equal((row.match(/<VideoAudioLane/g) || []).length, 1, 'VIDEO must have exactly one VideoAudioLane');
      assert.equal((row.match(/className="mixer-lane"/g) || []).length, 0, 'VIDEO uses the VideoAudioLane component, not a plain lane');
    } else {
      const laneCount = (row.match(/className="mixer-lane"/g) || []).length + (row.match(/className=\{?'mixer-lane/g) || []).length;
      assert.equal(laneCount, 1, name + ' must have exactly one lane');
    }
  });
});

test('the old separate heads column and its spacer are gone', () => {
  assert.equal(panel.includes('mixer-track-heads'), false, 'the old heads column class is gone');
  assert.equal(css.includes('.mixer-track-heads'), false, 'the old heads column rule is gone');
  assert.equal(panel.includes('mixer-head-spacer'), false, 'the old head spacer is gone');
  assert.equal(css.includes('.mixer-head-spacer'), false, 'the old head spacer rule is gone');
  assert.equal(css.includes('.mixer-track {'), false, 'the old .mixer-track rule is gone');
  assert.equal(panel.includes("className={'mixer-track'"), false, 'the old track class is not used');
});

test('the track row is a 208px / flexible grid and the head stretches', () => {
  assert.match(rule('mixer-track-row'), /display: grid/);
  assert.match(rule('mixer-track-row'), /grid-template-columns: var\(--lane-head-w\) minmax\(0, 1fr\)/);
  assert.match(rule('mixer-track-head'), /align-self: stretch/);
  assert.match(rule('mixer-track-head'), /height: auto/);
});

test('the ruler row and every track row are inside mixer-timeline-rows', () => {
  const rowsAt = panel.indexOf('className="mixer-timeline-rows"');
  const rulerAt = panel.indexOf('className="mixer-ruler-row"');
  const firstRowAt = panel.indexOf("className={'mixer-track-row'");
  const lastRowAt = panel.lastIndexOf("className={'mixer-track-row");
  assert.ok(rowsAt > -1, 'mixer-timeline-rows exists');
  assert.ok(rulerAt > rowsAt, 'the ruler row is inside mixer-timeline-rows');
  assert.ok(firstRowAt > rulerAt, 'the first track row is after the ruler row');
  assert.ok(lastRowAt > firstRowAt, 'there are several track rows');
});

test('the playhead is one element inside the 208px layer with the same percent conversion', () => {
  assert.equal((panel.match(/className="mixer-playhead"/g) || []).length, 1, 'one playhead element');
  assert.equal(panel.includes('mixer-playhead-handle'), false, 'the old separate handle is gone');
  const layerAt = panel.indexOf('className="mixer-playhead-layer"');
  const playheadAt = panel.indexOf('className="mixer-playhead"');
  assert.ok(layerAt > -1, 'the playhead layer exists');
  assert.ok(playheadAt > layerAt, 'the playhead is inside the layer');
  const layerStyle = panel.slice(layerAt, panel.indexOf('/>', layerAt));
  assert.ok(layerStyle.includes("left: 'var(--lane-head-w)'"), 'the layer starts at the head column');
  assert.ok(layerStyle.includes('top: 0') && layerStyle.includes('bottom: 0'), 'the layer covers the timeline vertically');
  assert.ok(layerStyle.includes("pointerEvents: 'none'"), 'the layer does not capture events');
  const playheadStyle = panel.slice(playheadAt, panel.indexOf('/>', playheadAt));
  assert.ok(playheadStyle.includes('left: playheadLeft'), 'the playhead keeps its percent conversion');
  assert.ok(playheadStyle.includes('top: 0') && playheadStyle.includes('bottom: 0'), 'the playhead is full height');
});

test('the timer chip sits inside the timeline rows above the lanes', () => {
  const chipAt = panel.indexOf('className="mixer-chip-row"');
  const rowsAt = panel.indexOf('className="mixer-timeline-rows"');
  const lanesAt = panel.indexOf('className="mixer-lanes-wrap"');
  assert.ok(chipAt > -1, 'the chip row exists');
  assert.ok(rowsAt > -1, 'the timeline rows exist');
  assert.ok(chipAt > rowsAt, 'the chip row is inside the timeline rows');
  assert.ok(chipAt < lanesAt, 'the chip row is above the lanes wrap');
  assert.match(rule('mixer-chip-row'), /grid-template-columns: minmax\(0, 1fr\)/, 'the chip row is one column once the dead spacer is gone');
  assert.ok(rule('mixer-chip-row').includes('margin-bottom: 20px'), 'the chip row keeps the raised 20px gap');
});

test('the timeline fills the rows area and the 1060px limit is gone', () => {
  assert.equal(panel.includes('mixer-timeline"'), false, 'the old timeline element is gone');
  assert.equal(css.includes('.mixer-timeline {'), false, 'the old timeline rule is gone');
  const rowsCss = rule('mixer-timeline-rows');
  assert.ok(rowsCss.includes('flex: 1 1 auto'), 'the timeline rows fill the rows area');
  assert.ok(rowsCss.includes('width: auto'), 'the timeline rows size to the rows area');
  assert.ok(rowsCss.includes('min-width: 0'), 'the timeline rows do not overflow');
  assert.match(rule('mixer-rows-area'), /display: flex/);
  assert.match(rule('mixer-rows-area'), /flex-direction: row/);
  assert.equal(/1060/.test(css + panel), false, 'no 1060px limit remains');
});

test('one hint per empty lane: the long text once, the old uppercase text zero times', () => {
  const longHint = 'Click or drop sound effects here (';
  assert.equal(count(panel, longHint), 1, 'the long SFX hint appears once');
  assert.equal(count(panel, 'CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS'), 0, 'the old uppercase hint appears zero times');
  assert.equal(css.includes('.mixer-sfx-hint'), false, 'the old hint rule is gone');
  assert.equal(css.includes('.mixer-sfx-divider'), false, 'the old centre line is gone');
  assert.equal(panel.includes('mixer-sfx-divider'), false, 'the old centre line element is gone');
  const emptyCss = rule('mixer-lane-empty');
  assert.ok(emptyCss.includes('background: var(--bg-panel)'), 'the remaining hint has the panel background');
  assert.ok(emptyCss.includes('padding: 2px 10px'), 'the remaining hint has padding');
  assert.ok(emptyCss.includes('position: absolute'), 'the remaining hint is positioned absolute');
  assert.ok(emptyCss.includes('z-index: 1'), 'the remaining hint is above the centre line');
});

test('the V3 video handlers and the V5 playhead/timeline refs still exist', () => {
  for (const name of ['toggleVideoMute', 'setVideoAudioVolume', 'handleRemoveVideo', 'onExportVideoSrt', 'beginVideoDrag', 'moveVideoDrag', 'endVideoDrag', 'resetVideoOffset']) {
    assert.ok(panel.includes('const ' + name), name + ' must still exist');
  }
  for (const name of ['playheadRef', 'playheadHandleRef', 'timelineRef', 'lanesWrapRef', 'lanesRef', 'rulerCanvasRef', 'voiceCanvasRef', 'musicCanvasRef']) {
    assert.ok(panel.includes('const ' + name), name + ' must still exist');
  }
  assert.ok(panel.includes('secToX(position, 100)'), 'the playhead conversion is unchanged');
  assert.ok(panel.includes('const seekAt ='), 'seekAt still exists');
  assert.ok(panel.includes('lanesWrapRef') && panel.includes('voiceCanvasRef'), 'rangeArea still uses the lanes wrap and voice canvas');
});