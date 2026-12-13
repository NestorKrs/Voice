import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { captionCueAt } from '../src/mixerCues.js';
import { timeFromX, xFromTime } from '../src/mixerTime.js';

const segments = [
  { start: 0, end: 2, text: 'first' },
  { start: 2, end: 5, text: 'second' },
  { start: 7, end: 9, text: 'third' },
];

test('cue lookup: before, inside, between, after', () => {
  assert.equal(captionCueAt(segments, -1), null);
  assert.equal(captionCueAt(segments, 0).text, 'first');
  assert.equal(captionCueAt(segments, 1.999).text, 'first');
  assert.equal(captionCueAt(segments, 2).text, 'second');
  assert.equal(captionCueAt(segments, 4.999).text, 'second');
  assert.equal(captionCueAt(segments, 5), null);
  assert.equal(captionCueAt(segments, 6), null);
  assert.equal(captionCueAt(segments, 7).text, 'third');
  assert.equal(captionCueAt(segments, 8.999).text, 'third');
  assert.equal(captionCueAt(segments, 9), null);
  assert.equal(captionCueAt(segments, Number.NaN), null);
  assert.equal(captionCueAt(null, 1), null);
});

test('cue lookup accepts startSec/endSec segments', () => {
  const shaped = [
    { startSec: 0, endSec: 2, text: 'a' },
    { startSec: 2, endSec: 5, text: 'b' },
  ];
  assert.equal(captionCueAt(shaped, 1).text, 'a');
  assert.equal(captionCueAt(shaped, 2).text, 'b');
  assert.equal(captionCueAt(shaped, 5), null);
});

test('pointer to time round trips with a non-zero lane origin and a zoomed view', () => {
  const boxLeft = 208;
  const boxWidth = 600;
  const startSec = 12.5;
  const spanSec = 4;
  for (const x of [0, 1, 7.5, 300, 599, 600]) {
    const time = timeFromX(boxLeft + x, boxLeft, boxWidth, startSec, spanSec);
    const back = xFromTime(time, startSec, spanSec, boxWidth);
    assert.ok(Math.abs(back - x) < 1e-9, 'x ' + x + ' round trip');
  }
  assert.equal(timeFromX(boxLeft - 10, boxLeft, boxWidth, startSec, spanSec), startSec);
  assert.equal(timeFromX(boxLeft + boxWidth + 10, boxLeft, boxWidth, startSec, spanSec), startSec + spanSec);
});

test('the mixer wires the cue and the lane box', () => {
  const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
  assert.ok(panel.includes("from './mixerCues.js'"), 'MixerPanel must import captionCueAt');
  assert.ok(panel.includes("from './mixerTime.js'"), 'MixerPanel must import the pointer helpers');
  assert.ok(panel.includes('caption={captionCue ? captionCue.text : null}'), 'the dock must pass the current cue');
  assert.ok(panel.includes('const laneBox = () =>'), 'MixerPanel needs the lane box helper');
  assert.ok(panel.includes('timeFromX(event.clientX, rect.left, rect.width'), 'the scrub must use the lane box');
});