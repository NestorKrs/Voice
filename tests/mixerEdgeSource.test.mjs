import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('the three exact edge-case strings exist in MixerPanel.jsx', () => {
  assert.ok(panel.includes('Voice source is no longer available.'), 'missing "Voice source is no longer available."');
  assert.ok(panel.includes('Load a voice first.'), 'missing "Load a voice first."');
  assert.ok(panel.includes("Mixer voice source unavailable: "), 'missing log event for unavailable voice source');
});

test('the scope-disappeared effect watches scope and scopeOptions and unloads the voice', () => {
  const effect = panel.slice(panel.indexOf('If the selected scope disappears'));
  assert.ok(effect.includes('useEffect('), 'effect must exist');
  const body = effect.slice(0, effect.indexOf('}, [scope, scopeOptions])'));
  assert.ok(body.includes('scopeOptions.some((o) => o.value === scope)'), 'must check if scope still exists in options');
  assert.ok(body.includes('voiceRef.current = null'), 'must clear voice ref');
  assert.ok(body.includes("setVoiceText('')"), 'must clear voice text');
  assert.ok(body.includes('setVoiceInfo(null)'), 'must clear voice info');
  assert.ok(body.includes('showStatus(\'Voice source is no longer available.\', true)'), 'must show exact error message');
  assert.ok(body.includes("logEvent('Mixer voice source unavailable: '"), 'must log the event');
});

test('changing the scope stops playback and closes the engine', () => {
  const onScopeChange = panel.slice(panel.indexOf('const handleScopeChange ='), panel.indexOf('const onMusicChosen ='));
  assert.ok(onScopeChange.includes('loadVoiceInto(value)'), 'must call loadVoiceInto');
  const engineEffect = panel.slice(panel.indexOf('Create the engine only when a voice is loaded'));
  const cleanup = engineEffect.slice(0, engineEffect.indexOf('}, [voiceInfo, musicInfo])'));
  assert.ok(cleanup.includes('engineRef.current.close()'), 'engine cleanup must close the engine');
});

test('removing the music keeps the voice and reloads the engine without music', () => {
  assert.ok(panel.includes('removeClips(clips, [\'music\'])'), 'the music removal removes the track-1 clip');
  assert.ok(panel.includes('commitClips(result.list)'), 'the removal commits the remaining clips');
  assert.equal(panel.includes('musicRef.current = null'), false, 'there is no separate music ref');
  assert.equal(panel.includes('setMusicInfo(null)'), false, 'there is no separate music info');
  assert.ok(panel.includes('}, [clips, tracks, voiceInfo, redraw])'), 'the engine effect reloads on clips/tracks');
});

test('music handler checks voice first and shows exact reason', () => {
  const start = panel.indexOf('const applyMusicFile = async (file) => {');
  const end = panel.indexOf('const request = ++musicRequestRef.current', start);
  const head = panel.slice(start, end);
  assert.ok(head.includes('if (!voiceRef.current)'), 'must check voiceRef.current first');
  assert.ok(head.includes('Load a voice first.'), 'must show exact reason');
  assert.ok(head.includes('return;'), 'must return early without decoding');
});

test('MixerPanel.jsx still has no fetch, speak or requestSpeech', () => {
  assert.ok(!panel.includes('fetch('), 'no fetch');
  assert.ok(!/\bspeak\b/.test(panel), 'no speak');
  assert.ok(!panel.includes('requestSpeech'), 'no requestSpeech');
});