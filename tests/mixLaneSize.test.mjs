import test from 'node:test';
import assert from 'node:assert/strict';
import { laneHeightPx, BASE_LANE_PX } from '../src/mixLaneSize.js';

test('laneHeightPx maps the slider range to 140..280 with the exact hand values', () => {
  assert.equal(BASE_LANE_PX, 140);
  assert.equal(laneHeightPx(1, 1, 3), 140);
  assert.equal(laneHeightPx(3, 1, 3), 280);
  assert.equal(laneHeightPx(2, 1, 3), 210);
  assert.equal(laneHeightPx(0, 1, 3), 140);
  assert.equal(laneHeightPx(5, 1, 3), 280);
  assert.equal(laneHeightPx(Number.NaN, 1, 3), 140);
  assert.equal(laneHeightPx(2, 3, 3), 140);
  assert.equal(laneHeightPx(1.5, 1, 3), 175);
});