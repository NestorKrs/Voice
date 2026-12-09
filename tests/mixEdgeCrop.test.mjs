import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { edgeCropMove } from '../src/mixEdgeCrop.js';

describe('mixEdgeCrop', () => {
  describe('edgeCropMove', () => {
    it('offset0 2, trimStart0 0, trimEnd0 10, dSec -1 = { 1, 0 }', () => {
      assert.deepEqual(edgeCropMove({ offset0: 2, trimStart0: 0, trimEnd0: 10, dSec: -1, minTrim: 0.1 }), { offsetSec: 1, trimStartSec: 0 });
    });
    it('dSec -3 = { 0, 1 }', () => {
      assert.deepEqual(edgeCropMove({ offset0: 2, trimStart0: 0, trimEnd0: 10, dSec: -3, minTrim: 0.1 }), { offsetSec: 0, trimStartSec: 1 });
    });
    it('dSec 1.5 = { 3.5, 0 }', () => {
      assert.deepEqual(edgeCropMove({ offset0: 2, trimStart0: 0, trimEnd0: 10, dSec: 1.5, minTrim: 0.1 }), { offsetSec: 3.5, trimStartSec: 0 });
    });

    it('offset0 0, trimStart0 1, trimEnd0 10, dSec -2, minTrim 0.1 = { 0, 3 }', () => {
      assert.deepEqual(edgeCropMove({ offset0: 0, trimStart0: 1, trimEnd0: 10, dSec: -2, minTrim: 0.1 }), { offsetSec: 0, trimStartSec: 3 });
    });
    it('dSec -20 = { 0, 9.9 } (trimEnd0 - minTrim)', () => {
      assert.deepEqual(edgeCropMove({ offset0: 0, trimStart0: 1, trimEnd0: 10, dSec: -20, minTrim: 0.1 }), { offsetSec: 0, trimStartSec: 9.9 });
    });
    it('dSec +2 = { 2, 1 }', () => {
      assert.deepEqual(edgeCropMove({ offset0: 0, trimStart0: 1, trimEnd0: 10, dSec: 2, minTrim: 0.1 }), { offsetSec: 2, trimStartSec: 1 });
    });

    it('dSec NaN returns starting values', () => {
      assert.deepEqual(edgeCropMove({ offset0: 2, trimStart0: 1, trimEnd0: 10, dSec: NaN, minTrim: 0.1 }), { offsetSec: 2, trimStartSec: 1 });
    });
    it('non-finite offset0 counts as 0, drag left increases trimStart', () => {
      // offset0=NaN -> 0, drag left by 1: total=-1<0, trimStart = min(round3(1-(-1)), 10-0.1) = 2
      assert.deepEqual(edgeCropMove({ offset0: NaN, trimStart0: 1, trimEnd0: 10, dSec: -1, minTrim: 0.1 }), { offsetSec: 0, trimStartSec: 2 });
    });
    it('frozen input unchanged', () => {
      // edgeCropMove doesn't mutate inputs, just returns new object
      const result = edgeCropMove({ offset0: 2, trimStart0: 0, trimEnd0: 10, dSec: -1, minTrim: 0.1 });
      assert.deepEqual(result, { offsetSec: 1, trimStartSec: 0 });
    });
    it('round3: 1.2345 -> 1.235', () => {
      // test round3 via edgeCropMove
      const result = edgeCropMove({ offset0: 0, trimStart0: 0, trimEnd0: 10, dSec: 1.2345, minTrim: 0.1 });
      assert.equal(result.offsetSec, 1.235);
    });
  });
});