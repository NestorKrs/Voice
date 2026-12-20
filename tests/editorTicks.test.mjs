import test from 'node:test';
import assert from 'node:assert/strict';
import { rulerTicks } from '../src/editorTicks.js';

test('rulerTicks (0, 130, 1300) gives step 10, 14 ticks, labels 0:00 to 2:10', () => {
  const ticks = rulerTicks({ startSec: 0, endSec: 130, widthPx: 1300 });
  assert.equal(ticks.length, 14, '14 ticks');
  assert.equal(ticks[0].sec, 0);
  assert.equal(ticks[13].sec, 130);
  assert.equal(ticks[0].label, '0:00');
  assert.equal(ticks[13].label, '2:10');
  for (const tick of ticks) {
    assert.equal(tick.major, true, 'every tick is major');
    assert.equal(tick.label.indexOf(':'), 1, 'm:ss label, minutes not padded');
  }
});

test('rulerTicks (0, 10, 1000) gives step 1, 11 ticks, first 0:00 last 0:10', () => {
  const ticks = rulerTicks({ startSec: 0, endSec: 10, widthPx: 1000 });
  assert.equal(ticks.length, 11, '11 ticks');
  assert.equal(ticks[0].label, '0:00');
  assert.equal(ticks[10].label, '0:10');
  for (const tick of ticks) assert.ok(tick.label.match(/^\d:\d\d$/), 'm:ss label for step >= 1: ' + tick.label);
});

test('rulerTicks (2, 3, 1000) gives step 0.1, 11 ticks, first 0:02.0 last 0:03.0', () => {
  const ticks = rulerTicks({ startSec: 2, endSec: 3, widthPx: 1000 });
  assert.equal(ticks.length, 11, '11 ticks');
  assert.equal(ticks[0].label, '0:02.0');
  assert.equal(ticks[10].label, '0:03.0');
  for (const tick of ticks) assert.ok(tick.label.match(/^0:\d\d\.\d$/), 'm:ss.d label for step < 1: ' + tick.label);
});

test('rulerTicks (0, 600, 600) gives pxPerSec 1, step 120, last label 10:00', () => {
  const ticks = rulerTicks({ startSec: 0, endSec: 600, widthPx: 600 });
  assert.equal(ticks.length, 6, 'ticks every 120 s');
  assert.equal(ticks[0].sec, 0);
  assert.equal(ticks[5].sec, 600);
  assert.equal(ticks[5].label, '10:00');
});

test('rulerTicks invalid inputs give []', () => {
  assert.deepEqual(rulerTicks({ startSec: 0, endSec: 10, widthPx: 0 }), []);
  assert.deepEqual(rulerTicks({ startSec: 5, endSec: 5, widthPx: 100 }), []);
  assert.deepEqual(rulerTicks({ startSec: 10, endSec: 0, widthPx: 100 }), []);
  assert.deepEqual(rulerTicks({ startSec: NaN, endSec: 10, widthPx: 100 }), []);
  assert.deepEqual(rulerTicks({ startSec: 0, endSec: Infinity, widthPx: 100 }), []);
});
