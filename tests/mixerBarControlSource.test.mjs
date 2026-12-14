import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const playerBar = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const seekBar = readFileSync(new URL('../src/PlayerSeekBar.jsx', import.meta.url), 'utf8');

test('mixerCtlRef is defined once in App.jsx', () => {
  const declarations = app.match(/const mixerCtlRef = useRef\(null\);/g) || [];
  assert.equal(declarations.length, 1, 'mixerCtlRef must be declared exactly once');
});

test('MixerPanel assigns controlRef.current and clears it in a cleanup', () => {
  assert.ok(panel.includes('controlRef.current = {'), 'MixerPanel must assign controlRef.current');
  assert.ok(panel.includes('controlRef.current = null;'), 'MixerPanel must clear controlRef.current');
  const cleanup = panel.slice(panel.indexOf('controlRef.current = null;'));
  assert.ok(cleanup.includes('onTransportRef.current({ position: 0, total: 0, playing: false })'), 'the cleanup must reset the transport');
});

test('the play/pause handler routes to the Mixer', () => {
  const body = app.slice(app.indexOf('const handlePlayPause = () => {'), app.indexOf('const handlePlayPause = () => {') + 400);
  assert.ok(body.includes('mixerCtlRef.current?.toggle();'), 'handlePlayPause must route to the Mixer');
});

test('the stop handler routes to the Mixer', () => {
  const body = app.slice(app.indexOf('const handlePlayerStop = useCallback(() => {'), app.indexOf('const handlePlayerStop = useCallback(() => {') + 400);
  assert.ok(body.includes('if (mixerOpen) { mixerCtlRef.current?.stop(); return; }'), 'handlePlayerStop must route to the Mixer');
});

test('the seek handler routes to the Mixer', () => {
  const body = app.slice(app.indexOf('const handleSeekChange = useCallback((value) => {'), app.indexOf('const handleSeekChange = useCallback((value) => {') + 400);
  assert.ok(body.includes('if (mixerOpen) { mixerCtlRef.current?.seekTo(value); return; }'), 'handleSeekChange must route to the Mixer');
});

test('the Space handler routes to the Mixer', () => {
  const start = app.indexOf('spaceRef.current = (event, type) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes('mixerCtlRef.current?.toggle();'), 'Space must route to the Mixer');
});

test('the arrow/Home handler routes to the Mixer', () => {
  const start = app.indexOf('seekNudgeRef.current = (event) => {');
  const body = app.slice(start, app.indexOf('useEffect', start));
  assert.ok(body.includes('mixerCtlRef.current?.seekTo(next)'), 'arrows must seek the Mixer');
  assert.ok(body.includes('mixerCtlRef.current?.home()'), 'Home must seek the Mixer to 0');
});

test('the previous/next carry the Mixer title and the speed slider is gone while the Mixer is open', () => {
  assert.ok(playerBar.includes("title={mixerOpen ? 'Not used in the Mixer.' : editorOpen ? 'Not used in the clip editor.' : ''}"), 'previous/next must carry the Mixer title');
  assert.equal(app.includes('Speed is not used in the Mixer.'), false, 'the speed title must be gone');
  assert.ok(playerBar.includes('{(mixerOpen || editorOpen) ? null : ('), 'the speed slider must not render while the Mixer or the clip editor is open');
});

test('the Mixer renders no transport markup of its own', () => {
  assert.equal(panel.includes('type="range"'), true, 'the Mixer still renders the track volume sliders');
  assert.equal(panel.includes('Preview volume'), false, 'the Mixer must not render a preview volume');
  assert.ok(panel.includes("window.addEventListener('keydown', onMixerKeyDown)"), 'the Mixer adds only its effect-removal key handler');
});

test('onTransport is throttled with a 250 constant', () => {
  assert.ok(panel.includes('lastSentRef.current < 250'), 'the transport updates must be throttled to 250 ms');
  assert.ok(panel.includes('onTransportRef.current({ position: at, total, playing: playingRef.current })'), 'the throttled send must use onTransport');
});

test('App.jsx passes controlRef, onTransport and volume to MixerPanel', () => {
  const line = app.split('\n').find((l) => l.includes('<MixerPanel '));
  assert.ok(line, 'expected the MixerPanel element');
  assert.ok(line.includes('controlRef={mixerCtlRef}'), 'controlRef must be passed');
  assert.ok(line.includes('onTransport={setPanelTransport}'), 'onTransport must be passed');
  assert.ok(line.includes('volume={playerState.volume}'), 'volume must be passed');
});

test('panelTransport is declared once, shared by Mixer and clip editor, and used by the bar', () => {
  const declarations = app.match(/const \[panelTransport, setPanelTransport\] = useState\({ position: 0, total: 0, playing: false }\);/g) || [];
  assert.equal(declarations.length, 1, 'panelTransport must be declared exactly once');
  assert.ok(seekBar.includes('panelActive ? panelPosition : snapshot.position'), 'the seek slider must read the shared panel transport');
  assert.ok(playerBar.includes('panelPosition={panelTransport.position}'), 'App feeds the panel transport position to the seek bar');
  assert.ok(app.includes('onTransportState={setPanelTransport}'), 'the clip editor feeds the same transport state as the Mixer');
});