import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildMixerCues, buildMixerSrt } from '../src/srt.js';

const mixerSegments = [
  { start: 1.5, end: 4.2, text: 'Hello there, this is the first line of text.' },
  { start: 5.0, end: 8.5, text: 'Second segment with a bit more words in it.' },
];

test('buildMixerCues reads the mixer start/end shape, not only startSec/endSec', () => {
  const cues = buildMixerCues(mixerSegments);
  assert.equal(cues.length, 2, 'both mixer segments must become cues');
  assert.equal(cues[0].startSec, 1.5);
  assert.equal(cues[0].endSec, 4.2);
  assert.equal(cues[1].startSec, 5.0);
  assert.equal(cues[1].endSec, 8.5);
  assert.ok(cues.every((c) => typeof c.text === 'string' && c.text.length > 0));
});

test('buildMixerSrt writes the mixer segments as numbered SRT blocks', () => {
  const srt = buildMixerSrt(mixerSegments);
  assert.match(srt, /^1\n00:00:01,500 --> 00:00:04,200\n/m);
  assert.match(srt, /^2\n00:00:05,000 --> 00:00:08,500\n/m);
  assert.ok(srt.endsWith('\n'));
  assert.equal((srt.match(/\n\n/g) || []).length, 1, 'one blank line between the two blocks');
});

test('buildMixerCues still reads startSec/endSec and ignores unusable segments', () => {
  const cues = buildMixerCues([
    { startSec: 0, endSec: 2, text: 'old shape' },
    { start: 3, end: 3, text: 'zero length' },
    { start: 4, end: 6, text: '' },
  ]);
  assert.equal(cues.length, 1, 'only the valid startSec segment survives');
  assert.equal(cues[0].startSec, 0);
  assert.equal(cues[0].endSec, 2);
  assert.equal(cues[0].text, 'old shape');
});

test('the handler exports the same captionSegmentsRef the subtitle strip reads, with no copy', () => {
  const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
  const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
  const handlerAt = panel.indexOf('const onExportVideoSrt');
  assert.ok(handlerAt > -1, 'the Export SRT handler exists');
  const handler = panel.slice(handlerAt, handlerAt + 4000);
  assert.ok(handler.includes('const segments = captionSegmentsRef.current;'), 'the handler must read the caption segments directly');
  assert.ok(handler.includes('buildMixerSrt(segments)'), 'the handler must pass that same array to the SRT builder');
  assert.equal(handler.includes('captionSegments.map'), false, 'the handler must not copy or reshape the segments');
  assert.ok(panel.includes('captionSegments={captionSegments}'), 'the strip reads the same captionSegments state through the video');
  assert.ok(video.includes('const syncCaption = (at) => {'), 'MixerVideo reads that same state for the line');
  assert.ok(panel.includes("const noText = 'No voice text to export yet.'"), 'the exact empty-text message stays');
  assert.ok(handler.includes('if (cues.length === 0)'), 'the message appears only when the shared source yields no cues');
});