// Tests for src/mixDrag.js — pure drag maths.
// Every expected value computed by hand. Floats compared with tolerance 1e-9.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pxToSec, trimDragLeft, trimDragRight, fadeDrag } from '../src/mixDrag.js';

const EPS = 1e-9;
const eq = (a, b, msg = '') => assert.ok(Math.abs(a - b) < EPS, `${msg} expected ${b}, got ${a}`);
const deepEq = (a, b, msg = '') => {
  assert.ok(Math.abs(a.startSec - b.startSec) < EPS, `${msg} startSec: expected ${b.startSec}, got ${a.startSec}`);
  assert.ok(Math.abs(a.endSec - b.endSec) < EPS, `${msg} endSec: expected ${b.endSec}, got ${a.endSec}`);
  assert.ok(Math.abs(a.offsetSec - b.offsetSec) < EPS, `${msg} offsetSec: expected ${b.offsetSec}, got ${a.offsetSec}`);
};

describe('pxToSec', () => {
  it('positive', () => eq(pxToSec(100, 50), 2, 'pxToSec(100, 50)'));
  it('negative', () => eq(pxToSec(-25, 50), -0.5, 'pxToSec(-25, 50)'));
  it('zero pxPerSec', () => eq(pxToSec(10, 0), 0, 'pxToSec(10, 0)'));
  it('NaN dPx', () => eq(pxToSec(NaN, 50), 0, 'pxToSec(NaN, 50)'));
  it('NaN pxPerSec', () => eq(pxToSec(100, NaN), 0, 'pxToSec(100, NaN)'));
  it('negative pxPerSec', () => eq(pxToSec(100, -10), 0, 'pxToSec(100, -10)'));
});

describe('trimDragLeft', () => {
  const base = { startSec0: 2, endSec0: 10, offsetSec0: 5 };

  it('d +1.5 → start 3.5, end 10, offset 6.5', () => {
    deepEq(trimDragLeft({ ...base, dSec: 1.5 }), { startSec: 3.5, endSec: 10, offsetSec: 6.5 }, 'd +1.5');
  });

  it('d -1 → start 1, offset 4', () => {
    deepEq(trimDragLeft({ ...base, dSec: -1 }), { startSec: 1, endSec: 10, offsetSec: 4 }, 'd -1');
  });

  it('d -5 limited to -2 → start 0, offset 3 (MIN_TRIM=0.1, maxStart=9.9)', () => {
    deepEq(trimDragLeft({ ...base, dSec: -5 }), { startSec: 0, endSec: 10, offsetSec: 3 }, 'd -5');
  });

  it('d +100 limited to +7.9 → start 9.9, offset 12.9', () => {
    deepEq(trimDragLeft({ ...base, dSec: 100 }), { startSec: 9.9, endSec: 10, offsetSec: 12.9 }, 'd +100');
  });

  it('offset0 59, d +3 → offset limit gives d 1 → start 3, offset 60', () => {
    deepEq(trimDragLeft({ ...base, offsetSec0: 59, dSec: 3 }), { startSec: 3, endSec: 10, offsetSec: 60 }, 'offset limit +');
  });

  it('offset0 -59, d -1.5 → offset limit gives d -1 → start 1, offset -60', () => {
    deepEq(trimDragLeft({ ...base, offsetSec0: -59, dSec: -1.5 }), { startSec: 1, endSec: 10, offsetSec: -60 }, 'offset limit -');
  });

  it('dSec NaN changes nothing', () => {
    deepEq(trimDragLeft({ ...base, dSec: NaN }), { startSec: 2, endSec: 10, offsetSec: 5 }, 'dSec NaN');
  });

  it('idempotent: same input returns equal results', () => {
    const r1 = trimDragLeft({ ...base, dSec: 2.5 });
    const r2 = trimDragLeft({ ...base, dSec: 2.5 });
    deepEq(r1, r2, 'idempotent');
  });

  it('offset clamp syncs start: offset at max, d pushes further', () => {
    // offsetSec0 = 60 (at max), d = +5 → offsetD = 0, actualD = 0 → start stays
    const r = trimDragLeft({ ...base, offsetSec0: 60, dSec: 5 });
    eq(r.offsetSec, 60, 'offset at max');
    eq(r.startSec, base.startSec0, 'start unchanged when offset clamped');
  });
});

describe('trimDragRight', () => {
  const base = { startSec0: 2, endSec0: 10, offsetSec0: 5, totalSec: 20 };

  it('d +3 → end 13', () => {
    const r = trimDragRight({ ...base, dSec: 3 });
    eq(r.endSec, 13, 'd +3');
    eq(r.startSec, 2, 'start unchanged');
    eq(r.offsetSec, 5, 'offset unchanged');
  });

  it('d +100 → end 20 (totalSec)', () => {
    const r = trimDragRight({ ...base, dSec: 100 });
    eq(r.endSec, 20, 'd +100 clamped to total');
    eq(r.startSec, 2, 'start unchanged');
    eq(r.offsetSec, 5, 'offset unchanged');
  });

  it('d -100 → end 2.1 (minEnd = start + 0.1)', () => {
    const r = trimDragRight({ ...base, dSec: -100 });
    eq(r.endSec, 2.1, 'd -100 clamped to minEnd');
    eq(r.startSec, 2, 'start unchanged');
    eq(r.offsetSec, 5, 'offset unchanged');
  });

  it('d -1 → end 9', () => {
    const r = trimDragRight({ ...base, dSec: -1 });
    eq(r.endSec, 9, 'd -1');
    eq(r.startSec, 2, 'start unchanged');
    eq(r.offsetSec, 5, 'offset unchanged');
  });

  it('offset and start stay fixed in all cases', () => {
    for (const d of [3, 100, -100, -1]) {
      const r = trimDragRight({ ...base, dSec: d });
      eq(r.startSec, 2, `start fixed for d=${d}`);
      eq(r.offsetSec, 5, `offset fixed for d=${d}`);
    }
  });

  it('dSec NaN changes nothing', () => {
    const r = trimDragRight({ ...base, dSec: NaN });
    deepEq(r, { startSec: 2, endSec: 10, offsetSec: 5 }, 'dSec NaN');
  });
});

describe('fadeDrag', () => {
  // fade0=1, clip=4, other=1 → max = 3
  const baseIn = { edge: 'in', fadeSec0: 1, clipSec: 4, otherFadeSec: 1 };
  const baseOut = { edge: 'out', fadeSec0: 1, clipSec: 4, otherFadeSec: 1 };

  it('in: d +0.5 → 1.5', () => eq(fadeDrag({ ...baseIn, dSec: 0.5 }), 1.5, 'in +0.5'));
  it('in: d +5 → 3 (max)', () => eq(fadeDrag({ ...baseIn, dSec: 5 }), 3, 'in +5 max'));
  it('in: d -5 → 0 (min)', () => eq(fadeDrag({ ...baseIn, dSec: -5 }), 0, 'in -5 min'));
  it('out: d -0.5 → 1.5 (pointer LEFT grows fade out)', () => eq(fadeDrag({ ...baseOut, dSec: -0.5 }), 1.5, 'out -0.5'));
  it('out: d +5 → 0 (pointer RIGHT shrinks fade out)', () => eq(fadeDrag({ ...baseOut, dSec: 5 }), 0, 'out +5'));
  it('out: d -5 → 3 (pointer LEFT grows to max)', () => eq(fadeDrag({ ...baseOut, dSec: -5 }), 3, 'out -5 max'));
  it('fade0 1, d 0.234, in → 1.23 (rounded to 0.01)', () => eq(fadeDrag({ ...baseIn, dSec: 0.234 }), 1.23, 'rounding'));
  it('clip 4, other 5 → max 0 for any d', () => {
    eq(fadeDrag({ edge: 'in', fadeSec0: 1, clipSec: 4, otherFadeSec: 5, dSec: 10 }), 0, 'other >= clip');
    eq(fadeDrag({ edge: 'out', fadeSec0: 1, clipSec: 4, otherFadeSec: 5, dSec: -10 }), 0, 'other >= clip out');
  });
  it('dSec NaN returns fade0 clamped', () => {
    eq(fadeDrag({ ...baseIn, dSec: NaN }), 1, 'in NaN');
    eq(fadeDrag({ ...baseOut, dSec: NaN }), 1, 'out NaN');
  });
  it('non-finite clipSec or otherFadeSec treated as 0', () => {
    eq(fadeDrag({ edge: 'in', fadeSec0: 1, clipSec: NaN, otherFadeSec: 1, dSec: 0 }), 0, 'NaN clipSec');
    eq(fadeDrag({ edge: 'in', fadeSec0: 1, clipSec: 4, otherFadeSec: NaN, dSec: 0 }), 0, 'NaN otherFadeSec');
  });
});