import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const playerBar = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the app keeps its root full screen for the shortcut, and the Mixer button owns the stage', () => {
  assert.ok(app.includes('ref={appRef}'), 'the app root needs a ref');
  assert.ok(app.includes('mixerFullscreen ? "mixer-fullscreen"'), 'the app root must carry the mixer-fullscreen class');
  assert.ok(app.includes('document.fullscreenElement === appRef.current'), 'fullscreenchange must track the app root');
  assert.ok(app.includes('element.requestFullscreen()'), 'full screen must be requestable on the app root for the shortcut');
  assert.ok(app.includes('document.exitFullscreen'), 'Esc and the exit must leave full screen');
  assert.ok(app.includes("event.key === 'Escape'"), 'Esc must exit full screen');
  assert.ok(panel.includes('onToggleVideoFullscreen'), 'the Mixer button owns the stage full screen');
  assert.ok(panel.includes('videoStageRef'), 'the Mixer must hold the video stage ref');
  assert.ok(!panel.includes('videoFullscreenRef'), 'the video element ref must not drive full screen');
});

test('the app passes the shortcut handler and the Mixer owns the stage state', () => {
  assert.ok(app.includes('mixerFullscreen={mixerFullscreen}'), 'the App still passes its root full-screen state');
  assert.ok(app.includes('onToggleMixerFullscreen={toggleMixerFullscreen}'), 'the MixerPanel must receive the shortcut handler');
  assert.ok(panel.includes('const [videoFullscreen, setVideoFullscreen] = useState(false)'), 'the panel owns the stage full-screen state');
  assert.ok(panel.includes('onClick={onToggleVideoFullscreen}'), 'the dock full-screen button must call the stage handler');
  assert.ok(panel.includes("videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'"), 'the dock button must toggle its label');
});

test('full screen has exactly one control: the icon on the video, and no corner exit button', () => {
  assert.equal(panel.includes('mixer-fullscreen-exit'), false, 'the corner exit button must be gone');
  assert.equal(css.includes('.mixer-fullscreen-exit'), false, 'the corner exit CSS must be gone');
  assert.equal((panel.match(/mixer-video-fullscreen-btn/g) || []).length, 1, 'exactly one full screen button on the video');
  assert.ok(panel.includes("aria-label={videoFullscreen ? 'Exit fullscreen' : 'Fullscreen'}"), 'the one button must toggle its label');
  assert.ok(panel.includes('onClick={onToggleVideoFullscreen}'), 'the one button must leave full screen');
});

test('the player bar shows the refusal reason and the dock shows the same error', () => {
  assert.ok(app.includes('mixerFullscreenError'), 'the App must keep the refusal reason');
  assert.ok(playerBar.includes('className="notice" role="alert"'), 'the player bar must show the refusal reason');
  assert.ok(panel.includes('mixerFullscreenError'), 'the MixerPanel must receive the refusal reason');
  assert.ok(panel.includes('mixer-video-fullscreen-error'), 'the dock must show the refusal reason too');
});

test('the video element keeps no native controls and the layout hides the rest of the app', () => {
  assert.ok(video.includes('controls={false}'), 'the video element must not show native controls');
  assert.ok(!video.includes('controls={true}'), 'the video element must not enable native controls');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .topbar'), 'the full-screen CSS must hide the top bar');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .columns > .text-panel'), 'the full-screen CSS must hide the Text panel');
  assert.ok(css.includes('.app.mixer-mode.mixer-fullscreen .mixer-video-dock'), 'the full-screen CSS must size the dock');
  assert.equal(css.includes('.mixer-fullscreen-exit'), false, 'no second full-screen control in CSS');
});