import test from 'node:test';
import assert from 'node:assert/strict';
import { rulerTicks, formatTickLabel } from '../src/mixView.js';

test('span 100 width 1000: step 10, 11 ticks', () => {
  const ticks = rulerTicks({ viewStartSec: 0, viewSpanSec: 100, widthPx: 1000, minGapPx: 70 });
  assert.equal(ticks.length, 11);
  assert.deepEqual(ticks[0], { sec: 0, x: 0, label: '0:00' });
  assert.deepEqual(ticks[1], { sec: 10, x: 100, label: '0:10' });
  assert.deepEqual(ticks[10], { sec: 100, x: 1000, label: '1:40' });
});

test('start 25 span 20: step 2, ticks 26 to 44', () => {
  const ticks = rulerTicks({ viewStartSec: 25, viewSpanSec: 20, widthPx: 1000, minGapPx: 70 });
  assert.equal(ticks.length, 10);
  assert.deepEqual(ticks[0], { sec: 26, x: 50, label: '0:26' });
  assert.deepEqual(ticks[9], { sec: 44, x: 950, label: '0:44' });
});

test('span 5: step 0.5 with one-decimal labels', () => {
  const ticks = rulerTicks({ viewStartSec: 0, viewSpanSec: 5, widthPx: 1000, minGapPx: 70 });
  assert.equal(ticks.length, 11);
  assert.equal(ticks[1].sec, 0.5);
  assert.equal(ticks[1].x, 100);
  assert.equal(ticks[1].label, '0:00.5');
  assert.equal(ticks[2].sec, 1);
  assert.equal(ticks[2].label, '0:01.0');
});

test('span 10000: first fitting step is 900', () => {
  const ticks = rulerTicks({ viewStartSec: 0, viewSpanSec: 10000, widthPx: 1000, minGapPx: 70 });
  assert.equal(ticks[1].sec, 900);
});

test('invalid input returns []', () => {
  assert.deepEqual(rulerTicks({ viewStartSec: 0, viewSpanSec: 0, widthPx: 1000 }), []);
  assert.deepEqual(rulerTicks({ viewStartSec: 0, viewSpanSec: 10, widthPx: NaN }), []);
  assert.deepEqual(rulerTicks({ viewStartSec: 0, viewSpanSec: 10, widthPx: 1000, minGapPx: 0 }), []);
  assert.deepEqual(rulerTicks({ viewStartSec: NaN, viewSpanSec: 10, widthPx: 1000 }), []);
});

test('formatTickLabel hours and minutes', () => {
  assert.equal(formatTickLabel(3600, 60), '1:00:00');
  assert.equal(formatTickLabel(125, 5), '2:05');
});
