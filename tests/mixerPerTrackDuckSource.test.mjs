import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the duck envelope follows clips and tracks and is built only when one is on', () => {
  const keyAt = panel.indexOf('const voiceDuck = clips.some((clip) => clip.duck) || tracks.some((track) => track.duck);');
  assert.ok(keyAt > -1, 'voiceDuck must follow clips and tracks');
  const keyEnd = panel.indexOf('].join(\'|\')', keyAt);
  assert.ok(keyEnd > keyAt, 'the cache key must follow voiceDuck');
  assert.ok(panel.slice(keyAt, keyEnd).includes('voiceDuck ? 1 : 0'), 'the cache key includes the duck state');
  const fnEnd = panel.indexOf('const env = combineDuck', keyAt);
  assert.ok(fnEnd > keyAt, 'the envelope must be built after the key');
  const fn = panel.slice(keyAt, fnEnd);
  assert.ok(fn.includes('const voiceEnv = voiceDuck ? getVoiceDuckEnv() : null;'), 'the voice envelope is built only when a clip or track ducks');
  assert.ok(fn.includes('if (!voiceDuck && !params.videoDuck) return null;'), 'no envelope when nothing ducks');
});

test('engineItems gives every clip the duck env of its track, not only its own flag', () => {
  const at = panel.indexOf('const engineItems = () => {');
  assert.ok(at > -1, 'engineItems exists');
  const trackAt = panel.indexOf('const trackDuck = tracks.some((track) => track.track === clip.track && track.duck);', at);
  assert.ok(trackAt > at, 'the per-track check is inside engineItems');
  const envAt = panel.indexOf('duckEnv: clip.duck || trackDuck ? combinedDuck : null', trackAt);
  assert.ok(envAt > trackAt, 'the clip env uses the track duck as well as the clip flag');
  assert.ok(panel.slice(at, envAt).includes('duck: clip.duck'), 'the clip keeps its own duck flag');
});

test('the export passes the combined env and the playback effect feeds engineItems', () => {
  const callAt = panel.indexOf('const out = renderMixAudio({');
  assert.ok(callAt > -1, 'the shared export render call exists');
  const callEnd = panel.indexOf('});', callAt);
  const call = panel.slice(callAt, callEnd);
  assert.ok(call.includes('items: engineItems()'), 'export uses engineItems');
  assert.ok(call.includes('duckEnv,'), 'export passes the combined duck env');
  const effectAt = panel.indexOf('engine.setClips(engineItems(), engineTracks())');
  assert.ok(effectAt > -1, 'the playback effect pushes engineItems');
});