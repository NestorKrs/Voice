import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIDEO_PANEL_MIN_WIDTH_PX, videoAspect, isPortraitVideo, portraitFillWidthPx } from '../src/videoSizing.js';

test('9:16 portrait fills the available height by aspect', () => {
  assert.equal(isPortraitVideo(720, 1280), true);
  assert.equal(videoAspect(720, 1280), 0.5625);
  assert.equal(portraitFillWidthPx({ videoWidth: 720, videoHeight: 1280, availableHeightPx: 800 }), 450);
});

test('16:9 landscape is not portrait and gets no fill width', () => {
  assert.equal(isPortraitVideo(1280, 720), false);
  assert.equal(videoAspect(1280, 720), 16 / 9);
  assert.equal(portraitFillWidthPx({ videoWidth: 1280, videoHeight: 720, availableHeightPx: 800 }), null);
});

test('1:1 square is not portrait and gets no fill width', () => {
  assert.equal(isPortraitVideo(600, 600), false);
  assert.equal(videoAspect(600, 600), 1);
  assert.equal(portraitFillWidthPx({ videoWidth: 600, videoHeight: 600, availableHeightPx: 800 }), null);
});

test('missing or invalid metadata gives no aspect and no fill width', () => {
  for (const [w, h] of [[0, 0], [null, null], [undefined, 720], [720, undefined], [NaN, 100], [-5, 100], [100, 0]]) {
    assert.equal(videoAspect(w, h), null);
    assert.equal(isPortraitVideo(w, h), false);
    assert.equal(portraitFillWidthPx({ videoWidth: w, videoHeight: h, availableHeightPx: 800 }), null);
  }
  assert.equal(portraitFillWidthPx({ videoWidth: 720, videoHeight: 1280, availableHeightPx: 0 }), null);
  assert.equal(portraitFillWidthPx({ videoWidth: 720, videoHeight: 1280, availableHeightPx: NaN }), null);
});

test('the panel minimum width constant is 280', () => {
  assert.equal(VIDEO_PANEL_MIN_WIDTH_PX, 280);
});
