import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const panel = readFileSync(fileURLToPath(new URL('../src/MixerPanel.jsx', import.meta.url)), 'utf8');
const css = readFileSync(fileURLToPath(new URL('../src/App.css', import.meta.url)), 'utf8');

const between = (start, end) => {
  const at = panel.indexOf(start);
  assert.ok(at > -1, `start anchor present: ${start}`);
  const endAt = panel.indexOf(end, at);
  assert.ok(endAt > at, `end anchor present after start: ${end}`);
  return panel.slice(at, endAt);
};

test('portrait pins the dock to the lanes height and caps the width at the filled width', () => {
  const portrait = between('const dock = dockRef.current;\n      setDockHeight(dock ? lanesRect.height : 0);\n      const lastTrack', 'portraitAppliedRef.current !== key');
  assert.ok(portrait.includes('setDockHeight(dock ? lanesRect.height : 0)'), 'portrait dock height is the lanes height');
  assert.equal(portrait.includes('setDockHeight(0)'), false, 'the portrait branch must not leave the dock auto-height');
  assert.ok(portrait.includes('setPortraitPanelWidth'), 'portrait panel width is computed');
  assert.ok(panel.includes('setVideoDockWidth(100)'), 'portrait starts at the slider maximum');
  const at = panel.indexOf('<div className="mixer-stage-row"');
  assert.ok(at > -1, 'stage row exists');
  const row = panel.slice(at, at + 400);
  assert.ok(row.includes('computeVideoWidthPx(videoDockWidth, stageRowWidth, 0, portraitVideo ? portraitPanelWidth : null)'), 'the stage row passes the portrait cap');
});

test('the portrait size slider is disabled with its reason and the dock class beats the narrow cap', () => {
  assert.ok(panel.includes('disabled={portraitVideo}'), 'slider disabled for portrait');
  assert.ok(panel.includes('Portrait video is sized to the lane height.'), 'disabled reason');
  assert.ok(panel.includes('mixer-video-dock-portrait'), 'portrait dock class');
  const ruleAt = css.indexOf('.mixer-video-dock.mixer-video-dock-portrait');
  assert.ok(ruleAt > -1, 'portrait dock CSS rule exists');
  const rule = css.slice(ruleAt, css.indexOf('}', ruleAt));
  assert.ok(rule.includes('width: var(--mixer-video-w)'), 'portrait width uses the fill variable');
  assert.ok(rule.includes('flex-basis: var(--mixer-video-w)'), 'portrait flex basis uses the fill variable');
});