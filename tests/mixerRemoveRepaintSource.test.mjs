import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const draw = readFileSync(new URL('../src/mixerDraw.js', import.meta.url), 'utf8');

test('the Remove button uses the app X icon and not the trash icon', () => {
  const at = panel.indexOf('aria-label="Remove music"');
  assert.ok(at > -1, 'the Remove button must exist');
  const start = panel.lastIndexOf('<button', at);
  const end = panel.indexOf('</button>', at);
  const button = panel.slice(start, end);
  assert.ok(button.includes('M6 6l12 12M18 6L6 18'), 'the button must carry the X path');
  assert.ok(!button.includes('M4 7h16'), 'the trash path must be gone');
  assert.ok(button.includes('title={musicInfo ? \'Remove music\' : \'No music loaded.\'}'), 'the title must stay');
});

test('the music draw effect depends on the music state and clears the canvas when empty', () => {
  const effectAt = panel.indexOf('Draw both lanes');
  assert.ok(effectAt > -1, 'the draw effect must exist');
  // Retargeted 2026-12-09 (batch 20261209-2 task 5): browserOpen joins the deps.
  const depsAt = panel.indexOf('}, [voiceInfo, musicInfo, redraw, params.musicStartSec, mixSec, mixSamples, trimPreview, dragOffset, mixView, browserOpen]);', effectAt);
  assert.ok(depsAt > effectAt, 'the effect dependency array must include musicInfo');
  const body = draw.slice(draw.indexOf('export function drawMusicLane'), draw.indexOf('export function drawRuler'));
  const clearAt = body.indexOf('if (!info) return;');
  assert.ok(clearAt > -1, 'the no-music branch must exist');
  const branch = body.slice(0, clearAt + 200);
  assert.ok(/clearRect\(0, 0, deviceWidth, deviceHeight\)/.test(branch), 'the branch must clear the whole canvas');
  assert.ok(branch.slice(clearAt).includes('return;'), 'the branch must draw nothing else');
});