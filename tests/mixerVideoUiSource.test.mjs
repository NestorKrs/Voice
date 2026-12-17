import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the lane height reads equal-height grid layout and the video width variable, computed once', () => {
  const lane = css.split('\n').find((l) => l.startsWith('.mixer-lane {')) || '';
  assert.ok(lane.includes('min-height: 0'), 'lanes have min-height 0');
  assert.ok(lane.includes('height: auto'), 'lanes have height auto');
  assert.ok(lane.includes('flex: none'), 'lanes have flex none');
  assert.ok(panel.includes("import { videoWidthPx as computeVideoWidthPx, FOLDER_PANEL_PX } from './mixVideoWidth.js'"), 'the width helper is imported');
  assert.equal((panel.match(/computeVideoWidthPx\(/g) || []).length, 1, 'the helper is used once');
  assert.ok(panel.includes("'--mixer-video-w': computeVideoWidthPx(videoDockWidth, stageRowWidth, browserOpen ? FOLDER_PANEL_PX : 0)"), 'the stage row gets the video width variable');
  assert.ok(panel.includes('resizeTick={redraw}'), 'the video lane redraws on the lane resize tick');
});

test('the slider drives video width, not the dock width or the video scale', () => {
  assert.ok(panel.includes('onChange={(e) => setVideoDockWidth(Number(e.target.value))}'), 'the slider still updates its state');
  assert.equal(panel.includes("width: dockSizeValue + 'px'"), false, 'the dock no longer takes its width from the slider');
  assert.ok(css.includes('var(--mixer-video-w)'), 'the dock width comes from the video width variable');
  assert.ok(!css.includes('max-width: 45%'), 'dock has no hardcoded max-width cap');
});

test('the full screen button requests the stage and Escape does not close the Mixer', () => {
  assert.ok(panel.includes('stage.requestFullscreen()'), 'the handler requests the stage');
  assert.ok(panel.includes('document.exitFullscreen()'), 'the handler exits the stage');
  assert.ok(panel.includes('document.fullscreenElement === videoStageRef.current'), 'the handler checks the stage');
  assert.ok(panel.includes("if (event.key === 'Escape' && document.fullscreenElement === videoStageRef.current) event.stopPropagation();"), 'the Escape guard stops the Mixer close');
  assert.ok(panel.includes('onClick={onToggleVideoFullscreen}'), 'the button calls the stage handler');
  assert.ok(panel.includes("aria-label={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'}"), 'the button label follows the stage');
});

test('the old app-root full screen path is gone from the button', () => {
  assert.equal(panel.includes('onClick={onToggleMixerFullscreen}'), false, 'the button no longer calls the app handler');
  assert.ok(!panel.includes('mixer-fullscreen'), 'the panel carries no old pseudo-full-screen class');
});

test('Remove video is the same X as the SFX remove and Replace video is the refresh arrow', () => {
  const sfxRemove = panel.indexOf('aria-label="Remove effects"');
  assert.ok(sfxRemove > -1, 'the SFX remove exists');
  const sfxPath = panel.slice(sfxRemove, sfxRemove + 900).match(/<path d="([^"]+)"/);
  assert.ok(sfxPath, 'the SFX remove has a path');
  const videoRemove = panel.indexOf('aria-label="Remove video"');
  assert.ok(videoRemove > -1, 'the video remove exists');
  const videoPath = panel.slice(videoRemove, videoRemove + 900).match(/<path d="([^"]+)"/);
  assert.ok(videoPath, 'the video remove has a path');
  assert.equal(videoPath[1], sfxPath[1], 'both remove buttons use the same X path');
  assert.ok(panel.slice(videoRemove, videoRemove + 900).includes('width="18"'), 'the video remove is the same size');

  const replaceAt = panel.indexOf('aria-label="Replace video"');
  assert.ok(replaceAt > -1, 'the replace button exists');
  const replaceSvg = panel.slice(replaceAt, replaceAt + 1200);
  assert.ok(replaceSvg.includes('M21 12a9 9 0 1 1-3-6.7L21 8'), 'the replace icon is the refresh arrow');
  assert.ok(replaceSvg.includes('M21 3v5h-5'), 'the refresh arrow has its second path');
  assert.ok(!replaceSvg.includes('M17 1l4 4-4 4'), 'the replace icon is not the loop arrow');
});