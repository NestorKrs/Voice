import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIDEO_EXTENSIONS, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS,
  isVideoName, videoRejection, videoTargetSec, needsResync, videoRailWidth,
} from '../src/mixVideo.js';

test('the video limits and extensions are the stated values', () => {
  assert.deepEqual(VIDEO_EXTENSIONS, ['.mp4', '.m4v', '.mov', '.webm']);
  assert.equal(MAX_VIDEO_BYTES, 314572800);
  assert.equal(MAX_VIDEO_SECONDS, 600);
});

test('isVideoName matches the four extensions case-insensitively and nothing else', () => {
  for (const ext of VIDEO_EXTENSIONS) {
    assert.equal(isVideoName('clip' + ext), true);
    assert.equal(isVideoName('CLIP' + ext.toUpperCase()), true);
    assert.equal(isVideoName('a.b' + ext), true);
  }
  for (const name of ['clip.mp3', 'clip.wav', 'clip.m4a', 'clip.ogg', 'clip.txt', 'clip', 'clip.mp4.part', '']) {
    assert.equal(isVideoName(name), false, name);
  }
  // The rule is a suffix match, so a bare extension name counts as a video name.
  assert.equal(isVideoName('.mp4'), true);
  assert.equal(isVideoName(undefined), false);
  assert.equal(isVideoName(null), false);
  assert.equal(isVideoName(4), false);
});

test('videoRejection accepts an in-limit non-empty video with a video extension', () => {
  assert.equal(videoRejection('clip.mp4', 1024), '');
  assert.equal(videoRejection('clip.MOV', MAX_VIDEO_BYTES), '');
  assert.equal(videoRejection('clip.webm', MAX_VIDEO_BYTES - 1), '');
});

test('videoRejection rejects a non-video extension with the exact message', () => {
  assert.equal(videoRejection('clip.mp3', 1024), 'Video must be MP4, M4V, MOV or WebM.');
  assert.equal(videoRejection('clip.txt', 0), 'Video must be MP4, M4V, MOV or WebM.');
  assert.equal(videoRejection('clip', 1024), 'Video must be MP4, M4V, MOV or WebM.');
});

test('videoRejection rejects a file over 300 MB with the exact message', () => {
  assert.equal(videoRejection('clip.mp4', MAX_VIDEO_BYTES + 1), 'Video is larger than 300 MB.');
  assert.equal(videoRejection('clip.mov', 314572801), 'Video is larger than 300 MB.');
});

test('videoRejection rejects an empty video with the exact message', () => {
  assert.equal(videoRejection('clip.mp4', 0), 'Video file is empty.');
  assert.equal(videoRejection('clip.webm', 0), 'Video file is empty.');
});

test('videoTargetSec maps the transport position to the video time and visibility', () => {
  assert.deepEqual(videoTargetSec(3, 2, 5), { sec: 1, visible: true });
  assert.deepEqual(videoTargetSec(2, 2, 5), { sec: 0, visible: true });
  assert.deepEqual(videoTargetSec(7, 2, 5), { sec: 5, visible: false });
  assert.deepEqual(videoTargetSec(10, 2, 5), { sec: 5, visible: false });
  assert.deepEqual(videoTargetSec(1, 2, 5), { sec: 0, visible: false });
  assert.deepEqual(videoTargetSec(0, 0, 5), { sec: 0, visible: true });
});

test('videoTargetSec handles a zero duration and a position before the offset', () => {
  assert.deepEqual(videoTargetSec(10, 0, 0), { sec: 0, visible: false });
  assert.deepEqual(videoTargetSec(-3, 0, 5), { sec: 0, visible: false });
});

test('needsResync is true only above the 0.15 s tolerance', () => {
  assert.equal(needsResync(10, 10), false);
  assert.equal(needsResync(10, 10.1499), false);
  assert.equal(needsResync(10.1499, 10), false);
  assert.equal(needsResync(10, 10.1501), true);
  assert.equal(needsResync(10.5, 10), true);
  assert.equal(needsResync(10, 9.5), true);
});

test('videoRailWidth is baseHeight * aspect, rounded and clamped 200..420', () => {
  assert.equal(videoRailWidth(16 / 9), 420, '16:9 is clamped by the max');
  assert.equal(videoRailWidth(2.39), 420, 'an ultrawide is clamped by the max');
  assert.equal(videoRailWidth(1.0), 240);
  assert.equal(videoRailWidth(0.5), 200, 'a tall picture is clamped by the min');
  assert.equal(videoRailWidth(1.5), 360);
  assert.equal(videoRailWidth(1.75), 420);
  assert.equal(videoRailWidth(1.25), 300);
});

test('videoRailWidth falls back to 16:9 for a missing or invalid aspect', () => {
  for (const aspect of [undefined, null, NaN, Infinity, -Infinity, 0, -1]) {
    assert.equal(videoRailWidth(aspect), 420, String(aspect));
  }
});

test('videoRailWidth honours a custom base height and range', () => {
  assert.equal(videoRailWidth(1.0, 300), 300);
  assert.equal(videoRailWidth(2.0, 300, 100, 500), 500);
  assert.equal(videoRailWidth(0.25, 300, 100, 500), 100);
});