import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: if range edits stop going through commitRange (or drags
// stop pushing once on release), the history assertions fail. If undo/redo
// stop restoring the range, the apply assertions fail. If the lane wash
// goes back to coral, the CSS assertions fail.

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('range edits commit through the shared Mixer history', () => {
  assert.ok(panel.includes('presentWithRange'), 'range present builder exists');
  assert.ok(panel.includes('const commitRange'), 'commitRange exists');
  assert.ok(panel.includes('historyRef.current = push(historyRef.current, presentWithRange(nextRange))'), 'commitRange pushes history');
  assert.ok(panel.includes('commitRange(clearRange())'), 'Alt+X and the clear button commit');
  assert.ok(panel.includes('commitRange(setIn(rangeRef.current'), 'I commits');
  assert.ok(panel.includes('commitRange(setOut(rangeRef.current'), 'O commits');
  assert.ok(!panel.includes('setRange(clearRange())'), 'no uncommitted clear left');
});

test('range drags push one history entry on release, not per move', () => {
  assert.ok(panel.includes('pushRangeHistory'), 'drag release pushes');
  const upAt = panel.indexOf('const onRangeDragUp');
  assert.ok(panel.slice(upAt, panel.indexOf('const onRulerDown', upAt)).includes('pushRangeHistory()'), 'ruler drag release pushes');
  const handleUpAt = panel.indexOf('const onRangeHandleUp');
  assert.ok(panel.slice(handleUpAt, panel.indexOf('const onRangeHandleCancel', handleUpAt)).includes('pushRangeHistory()'), 'handle release pushes');
});

test('undo and redo restore the range from the present', () => {
  assert.ok(panel.includes('applyRangeFromPresent(next.present)'), 'undo and redo apply the range');
  const at = panel.indexOf('const applyRangeFromPresent');
  const body = panel.slice(at, panel.indexOf('const onMixerUndo', at));
  assert.ok(body.includes("'range' in present"), 'guarded for older presents without a range');
  assert.ok(body.includes('normalizeRange('), 'restored range clamped to the mix');
  assert.ok(panel.includes('range: rangeValue ? { inSec: rangeValue.inSec, outSec: rangeValue.outSec } : null'), 'every present carries the range');
});

test('lane wash is faded teal while the dashed edges stay coral', () => {
  const at = css.indexOf('.mixer-range-tint {');
  const rule = css.slice(at, css.indexOf('}', at));
  assert.ok(rule.includes('background: color-mix(in srgb, var(--accent) 10%, transparent)'), 'teal wash');
  assert.ok(!rule.includes('var(--danger) 8%'), 'no coral wash');
  assert.ok(rule.includes('2px dashed color-mix(in srgb, var(--danger) 65%, transparent)'), 'coral dashed edges kept');
});
