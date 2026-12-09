import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mixSeconds, clipEndSec, padToSeconds } from '../src/mixTimeline.js';

describe('mixTimeline', () => {
  describe('mixSeconds', () => {
    it('voice 120, musicEnd 300, sfxEnds [10] = 300', () => {
      assert.equal(mixSeconds({ voiceSec: 120, musicEndSec: 300, sfxEndsSec: [10] }), 300);
    });
    it('voice 120, musicEnd 100 = 120', () => {
      assert.equal(mixSeconds({ voiceSec: 120, musicEndSec: 100 }), 120);
    });
    it('musicEnd 900 capped at MAX_MIX_SECONDS 660', () => {
      assert.equal(mixSeconds({ voiceSec: 120, musicEndSec: 900 }), 660);
    });
    it('NaN entries ignored', () => {
      assert.equal(mixSeconds({ voiceSec: 120, musicEndSec: NaN, sfxEndsSec: [NaN, 50] }), 120);
    });
    it('voiceSec NaN with music 50 gives 50', () => {
      assert.equal(mixSeconds({ voiceSec: NaN, musicEndSec: 50 }), 50);
    });
    it('negative voiceSec counts as 0', () => {
      assert.equal(mixSeconds({ voiceSec: -10, musicEndSec: 50 }), 50);
    });
    it('result never below finite voiceSec', () => {
      assert.equal(mixSeconds({ voiceSec: 200, musicEndSec: 100 }), 200);
    });
    it('empty sfxEndsSec', () => {
      assert.equal(mixSeconds({ voiceSec: 120, musicEndSec: 300, sfxEndsSec: [] }), 300);
    });
  });

  describe('clipEndSec', () => {
    it('offset 2, trimmed 10 = 12', () => {
      assert.equal(clipEndSec({ offsetSec: 2, trimmedSec: 10, loop: false }), 12);
    });
    it('loop true = 0', () => {
      assert.equal(clipEndSec({ offsetSec: 2, trimmedSec: 10, loop: true }), 0);
    });
    it('offset -3, trimmed 2 = 0 (negative clamped)', () => {
      assert.equal(clipEndSec({ offsetSec: -3, trimmedSec: 2, loop: false }), 0);
    });
    it('non-finite input = 0', () => {
      assert.equal(clipEndSec({ offsetSec: NaN, trimmedSec: 10, loop: false }), 0);
      assert.equal(clipEndSec({ offsetSec: 2, trimmedSec: NaN, loop: false }), 0);
    });
  });

  describe('padToSeconds', () => {
    it('[1,2,3] at rate 10, totalSec 0.5 = [1,2,3,0,0]', () => {
      const out = padToSeconds(new Float32Array([1, 2, 3]), 10, 0.5);
      assert.deepEqual(Array.from(out), [1, 2, 3, 0, 0]);
    });
    it('totalSec 0.2 (shorter than input) returns copy', () => {
      const input = new Float32Array([1, 2, 3]);
      const out = padToSeconds(input, 10, 0.2);
      assert.deepEqual(Array.from(out), [1, 2, 3]);
      assert.notStrictEqual(out, input); // different object
    });
    it('NaN rate returns copy', () => {
      const input = new Float32Array([1, 2, 3]);
      const out = padToSeconds(input, NaN, 0.5);
      assert.deepEqual(Array.from(out), [1, 2, 3]);
      assert.notStrictEqual(out, input);
    });
    it('input array unchanged', () => {
      const input = [1, 2, 3];
      const out = padToSeconds(input, 10, 0.5);
      assert.deepEqual(input, [1, 2, 3]);
      assert.deepEqual(Array.from(out), [1, 2, 3, 0, 0]);
    });
    it('non-Float32Array input converted', () => {
      const out = padToSeconds([1, 2, 3], 10, 0.5);
      assert.ok(out instanceof Float32Array);
      assert.deepEqual(Array.from(out), [1, 2, 3, 0, 0]);
    });
  });
});