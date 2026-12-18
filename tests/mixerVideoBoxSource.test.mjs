import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const panel = readFileSync(join(root, 'src/MixerPanel.jsx'), 'utf8');
const css = readFileSync(join(root, 'src/App.css'), 'utf8');
const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
const shortcuts = readFileSync(join(root, 'src/shortcuts.js'), 'utf8');
const readme = readFileSync(join(root, 'README.md'), 'utf8');

const rule = (selector) => {
  const at = css.indexOf('.' + selector + ' {');
  assert.ok(at > -1, '.' + selector + ' rule must exist');
  return css.slice(at, css.indexOf('}', at));
};

test('the subtitle strip scales with the video width and has one fixed height for two lines', () => {
  assert.match(rule('mixer-video-stage'), /container-type:\s*inline-size/, 'the box is a size container');
  const caption = rule('mixer-video-caption');
  assert.match(caption, /font-size:\s*clamp\(9px,\s*3\.4cqw,\s*22px\)/, 'the text scales with the box width');
  assert.match(caption, /padding:\s*4px 10px/, 'the strip padding is the compact one');
  assert.match(caption, /line-height:\s*1\.3/);
  assert.match(caption, /-webkit-line-clamp:\s*2/, 'at most two lines');
  assert.match(caption, /overflow:\s*hidden/);
  assert.equal(/#/.test(caption), false, 'no literal colour in the caption rule');
  assert.match(caption, /height:\s*calc\(clamp\(9px,\s*3\.4cqw,\s*22px\) \* 2 \* 1\.3 \+ 8px\)/, 'one fixed height for a given video size, with no cue, one line or two');
  assert.equal(caption.includes('min-height'), false, 'the height itself is fixed, not a minimum above one line');
});

test('the size slider uses the shared thumb and a Size bubble', () => {
  const sizeRowAt = panel.indexOf('mixer-video-dock-size-row');
  assert.ok(sizeRowAt > -1, 'the size row exists');
  const sizeRow = panel.slice(sizeRowAt, panel.indexOf('mixer-video-fullscreen-error', sizeRowAt) > -1 ? panel.indexOf('mixer-video-fullscreen-error', sizeRowAt) : panel.indexOf('</VideoPanelBoundary>', sizeRowAt));
  assert.ok(sizeRow.includes('slider-bubble'), 'the size slider carries the shared Size bubble');
  assert.ok(sizeRow.includes('>Size<'), 'the bubble says Size');
  assert.equal(sizeRow.includes('mixer-video-dock-size-label'), false, 'the old separate size title is gone');
  assert.equal(panel.includes('mixer-video-dock-size-label'), false, 'no size title label anywhere in the panel');
  assert.equal(css.includes('.mixer-video-dock-size-label'), false, 'the size title CSS is gone');
  assert.ok(sizeRow.includes('aria-label="Video width"'), 'the slider keeps its accessible name');
  assert.ok(sizeRow.includes('min="0"') && sizeRow.includes('max="100"'), 'the slider runs 0 to 100');
  const thumbAt = css.indexOf('.pill-slider input[type="range"]::-webkit-slider-thumb');
  const thumb = css.slice(thumbAt, css.indexOf('}', thumbAt));
  assert.ok(thumb.includes('background: var(--text'), 'the thumb uses the shared text variable');
  assert.ok(thumb.includes('#e9e7e2'), 'the thumb carries a literal fallback');
  assert.equal(thumb.includes('#4fa9a2'), false, 'the thumb no longer uses the accent');
});

test('the fullscreen button is inside the video box, not in the icon row', () => {
  const stageAt = panel.indexOf("className={'mixer-video-stage'");
  assert.ok(stageAt > -1, 'the video stage exists');
  const fullAt = panel.indexOf("aria-label={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'}");
  assert.ok(fullAt > stageAt, 'the fullscreen button is inside the stage');
  const stageEnd = panel.indexOf('mixer-video-dock-size-row', fullAt);
  assert.ok(stageEnd > fullAt, 'the button is before the size row, inside the stage');
  const dockAt = panel.indexOf("className={'mixer-video-dock'");
  const dock = panel.slice(dockAt, panel.indexOf('mixer-message', dockAt));
  assert.equal(dock.includes('Export SRT'), false, 'Export SRT moved out of the dock to the header');
  assert.equal((panel.match(/mixer-video-fullscreen-btn/g) || []).length, 1, 'exactly one fullscreen button');
});

test('Ctrl+Shift+Space toggles the video full screen only with a video, and App keeps the text branch', () => {
  assert.ok(panel.includes('if (!videoUrl) return undefined;'), 'the Mixer handler must require a video');
  assert.ok(panel.includes("event.ctrlKey && event.shiftKey && (event.code === 'Space' || event.key === ' ')"), 'the Mixer handles Ctrl+Shift+Space');
  assert.ok(panel.includes('onToggleMixerFullscreen'), 'the Mixer calls the fullscreen toggle');
  assert.ok(panel.includes('onVideoAvailabilityChange'), 'the Mixer reports video availability to the app');
  assert.ok(app.includes('mixerHasVideo'), 'the app tracks whether the Mixer has a video');
  assert.ok(app.includes('if (mixerOpen && mixerHasVideo) return;'), 'the app skips the text toggle only with the Mixer open and a video');
  assert.ok(app.includes('setTextFullscreen'), 'the app keeps its text fullscreen branch');
});

test('the shortcut entry and the README line exist', () => {
  assert.ok(shortcuts.includes("id: 'mixer-video-fullscreen'"), 'the shortcuts entry exists');
  assert.ok(shortcuts.includes("keys: ['Ctrl', 'Shift', 'Space']"), 'the shortcut keys are right');
  assert.ok(readme.includes('Toggle the video full screen'), 'the README line exists');
});

test('the fullscreen box reaches the bottom: no bottom padding or margin and the stage fills', () => {
  const at = css.indexOf('.app.mixer-mode.mixer-fullscreen .mixer-video-dock { padding-bottom: 0; margin-bottom: 0; }');
  assert.ok(at > -1, 'the fullscreen dock drops its bottom padding and margin');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .mixer-video-stage { flex: 1 1 auto; min-height: 0; }'), 'the stage fills the remaining height');
  assert.equal(/#/.test(css.slice(at, at + 400)), false, 'no literal colour in the fullscreen rules');
});