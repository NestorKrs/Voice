import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the Mixer full screen is owned by the app root, not the video element', () => {
  assert.ok(app.includes('ref={appRef}'), 'the app root needs a ref');
  assert.ok(app.includes('mixerFullscreen ? "mixer-fullscreen"'), 'the app root must carry the mixer-fullscreen class');
  assert.ok(app.includes('document.fullscreenElement === appRef.current'), 'fullscreenchange must track the app root');
  assert.ok(app.includes('element.requestFullscreen()'), 'full screen must be requested on the app root');
  assert.ok(app.includes('document.exitFullscreen'), 'Esc and the exit button must leave full screen');
  assert.ok(app.includes("event.key === 'Escape'"), 'Esc must exit full screen');
  assert.ok(!panel.includes('toggleVideoFullscreen'), 'the MixerPanel must not own a video-element full-screen toggle');
  assert.ok(!panel.includes('videoFullscreenRef'), 'the video element ref must not drive full screen');
});

test('the app passes the full-screen state and handler to the MixerPanel', () => {
  assert.ok(app.includes('mixerFullscreen={mixerFullscreen}'), 'the MixerPanel must receive mixerFullscreen');
  assert.ok(app.includes('onToggleMixerFullscreen={toggleMixerFullscreen}'), 'the MixerPanel must receive the toggle handler');
  assert.ok(panel.includes('mixerFullscreen = false'), 'the MixerPanel prop must have a default');
  assert.ok(panel.includes('onClick={onToggleMixerFullscreen}'), 'the dock full-screen button must call the App handler');
  assert.ok(panel.includes("mixerFullscreen ? 'Exit full screen' : 'Full screen'"), 'the dock button must toggle its label');
});

test('the MixerPanel shows a corner exit button with the exit title', () => {
  assert.ok(panel.includes('className="mixer-fullscreen-exit"'), 'the corner exit button must exist');
  assert.ok(panel.includes('title="Exit full screen"') && panel.includes('aria-label="Exit full screen"'), 'the exit button needs its title and label');
  assert.ok(panel.includes('onClick={onToggleMixerFullscreen}'), 'the exit button must leave full screen');
});

test('the player bar shows the refusal reason and the dock shows the same error', () => {
  assert.ok(app.includes('mixerFullscreenError'), 'the App must keep the refusal reason');
  assert.ok(app.includes('className="notice" role="alert"'), 'the player bar must show the refusal reason');
  assert.ok(panel.includes('mixerFullscreenError'), 'the MixerPanel must receive the refusal reason');
  assert.ok(panel.includes('mixer-video-fullscreen-error'), 'the dock must show the refusal reason too');
});

test('the video element keeps no native controls and the layout hides the rest of the app', () => {
  assert.ok(video.includes('controls={false}'), 'the video element must not show native controls');
  assert.ok(!video.includes('controls={true}'), 'the video element must not enable native controls');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .topbar'), 'the full-screen CSS must hide the top bar');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .columns > .text-panel'), 'the full-screen CSS must hide the Text panel');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .mixer-video-dock'), 'the full-screen CSS must size the dock');
  assert.ok(css.includes('.mixer-fullscreen-exit'), 'the full-screen CSS must position the corner exit button');
});