import test from 'node:test';
import assert from 'node:assert/strict';
import { sfxRowLayout, sfxRowTop } from '../src/mixSfxRows.js';

test('two rows split the lane exactly', () => {
  for (const lane of [123.2, 140, 200, 333.3]) {
    const layout = sfxRowLayout(lane);
    assert.equal(layout.rowHeight, lane / 2);
    assert.equal(layout.blockHeight, lane / 2);
    assert.deepEqual(layout.tops, [0, lane / 2]);
    assert.ok(Math.abs(layout.rowHeight * 2 - lane) < 1e-9, 'the two row heights sum to the lane');
  }
});

test('row tops clamp to the two rows', () => {
  assert.equal(sfxRowTop(0, 140), 0);
  assert.equal(sfxRowTop(1, 140), 70);
  assert.equal(sfxRowTop(2, 140), 70);
  assert.equal(sfxRowTop(-1, 140), 0);
});

test('no lane gives zeros instead of NaN', () => {
  assert.deepEqual(sfxRowLayout(0), { laneHeight: 0, rowHeight: 0, tops: [0, 0], blockHeight: 0 });
  assert.deepEqual(sfxRowLayout(-5), { laneHeight: 0, rowHeight: 0, tops: [0, 0], blockHeight: 0 });
  assert.deepEqual(sfxRowLayout(NaN), { laneHeight: 0, rowHeight: 0, tops: [0, 0], blockHeight: 0 });
  assert.equal(sfxRowTop(1, 0), 0);
});

test('the input lane height is not mutated and the result is plain numbers', () => {
  const lane = 140;
  const layout = sfxRowLayout(lane);
  assert.equal(lane, 140);
  assert.equal(typeof layout.rowHeight, 'number');
  assert.equal(typeof layout.tops[1], 'number');
});