import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMixerCues, buildMixerSrt, wrapMixerText, srtUnavailableReason } from '../src/srt.js';

test('wrapMixerText keeps one line at 42 characters and two lines after it', () => {
  const exactly42 = 'a'.repeat(42);
  assert.equal(wrapMixerText(exactly42), exactly42);
  const two = 'aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj kkkk llll mmmm';
  const lines = wrapMixerText(two).split('\n');
  assert.ok(lines.length >= 2);
  for (const line of lines) assert.ok(line.length <= 42, 'a line must not exceed 42 characters');
  assert.ok(lines.length <= 2, 'there must be at most two lines');
});

test('wrapMixerText hard-splits an overlong word and caps at two lines', () => {
  const long = 'x'.repeat(100);
  const lines = wrapMixerText(long).split('\n');
  assert.equal(lines.length, 2);
  for (const line of lines) assert.ok(line.length <= 42);
  const three = 'one two three four five six seven eight nine ten eleven twelve';
  assert.equal(wrapMixerText(three).split('\n').length, 2);
});

test('buildMixerCues keeps one hour timestamps and formats them HH:MM:SS,mmm', () => {
  const srt = buildMixerSrt([{ startSec: 3661.0075, endSec: 3662.5, text: 'Past the hour.' }]);
  assert.ok(srt.includes('01:01:01,008 --> 01:01:02,500'), srt);
});

test('buildMixerCues stretches a short cue to one second and cuts a long one to seven', () => {
  const cues = buildMixerCues([
    { startSec: 0, endSec: 0.5, text: 'Short.' },
    { startSec: 10, endSec: 30, text: 'Long.' },
  ]);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].startSec, 0);
  assert.equal(cues[0].endSec, 1);
  assert.equal(cues[1].startSec, 10);
  assert.equal(cues[1].endSec, 17);
});

test('buildMixerCues never overlaps and skips a segment that starts inside the previous cue', () => {
  const cues = buildMixerCues([
    { startSec: 0, endSec: 5, text: 'First.' },
    { startSec: 4, endSec: 10, text: 'Overlaps.' },
  ]);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].endSec, 5);
  assert.ok(cues.every((cue, index) => index === 0 || cue.startSec >= cues[index - 1].endSec));
});

test('buildMixerCues removes delivery and break tags and drops text that is only tags', () => {
  const cues = buildMixerCues([
    { startSec: 0, endSec: 2, text: 'Hello [slowly] world <break time="1.2s"/> here.' },
    { startSec: 3, endSec: 4, text: '[pause]<break time="0.5s"/>' },
  ]);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].text, 'Hello world here.');
});

test('srtUnavailableReason separates absent voice audio from absent text', () => {
  assert.equal(srtUnavailableReason(true, true), '');
  assert.equal(srtUnavailableReason(false, false), 'No voice audio or text to export yet.');
  assert.equal(srtUnavailableReason(false, true), 'No voice audio to export yet.');
  assert.equal(srtUnavailableReason(true, false), 'No voice text to export yet.');
});

test('buildMixerSrt numbers cues from one and ends with a newline', () => {
  const srt = buildMixerSrt([
    { startSec: 0, endSec: 2, text: 'One.' },
    { startSec: 5, endSec: 7, text: 'Two.' },
  ]);
  assert.equal(
    srt,
    '1\n00:00:00,000 --> 00:00:02,000\nOne.\n\n2\n00:00:05,000 --> 00:00:07,000\nTwo.\n',
  );
});