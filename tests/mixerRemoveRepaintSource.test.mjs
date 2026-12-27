import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('the Remove music button is gone; the video remove uses the X icon', () => {
  assert.equal(panel.includes('aria-label="Remove music"'), false, 'the Remove music button is gone');
  const videoAt = panel.indexOf('aria-label="Remove video"');
  assert.ok(videoAt > -1, 'the video remove must exist');
  const start = panel.lastIndexOf('<button', videoAt);
  const end = panel.indexOf('</button>', videoAt);
  const button = panel.slice(start, end);
  assert.ok(button.includes('M6 6l12 12M18 6L6 18'), 'the video remove carries the X path');
  assert.ok(!button.includes('M4 7h16'), 'the trash path is gone');
});

test('the draw effect uses the current deps and the shared lane clears when empty', () => {
  const effectAt = panel.indexOf('// Draw both lanes like ClipEditor draws its waveform canvas.');
  assert.ok(effectAt > -1, 'the draw effect must exist');
  const depsAt = panel.indexOf('}, [voiceInfo, musicClip, redraw, mixSec, mixSamples, mixView]);', effectAt);
  assert.ok(depsAt > effectAt, 'the effect dependency array must use the current lanes');
  assert.equal(panel.includes('}, [voiceInfo, musicInfo, redraw'), false, 'the old musicInfo dep is gone');
  assert.ok(draw.includes('export function drawSfxLane'), 'the shared lane draw exists');
  assert.ok(draw.includes('ctx.clearRect(0, 0, deviceWidth, deviceHeight)'), 'the shared lane clears when empty');
});