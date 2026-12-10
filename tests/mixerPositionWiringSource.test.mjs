import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('Mixer restores saved zoom and playhead when a voice loads, then persists updates', () => {
  assert.match(panel, /import \{ readMixerPosition, restoreMixerPosition, writeMixerPosition \} from '\.\/mixPositionStore\.js'/);
  assert.ok(panel.includes('readMixerPosition(() => window.localStorage)'));
  assert.ok(panel.includes('const resumeAt = Math.min(mixSecRef.current || 0, pendingSeekRef.current);'));
  assert.ok(panel.includes('restoreMixerPosition(\n        pendingMixerViewRef.current,'));
  assert.ok(panel.includes('setMixView(restored ? restored.view : fullView(mixSamples))'));
  assert.ok(panel.includes('writeMixerPosition(() => window.localStorage'));
  assert.ok(panel.includes('}, [mixView, position, voiceInfo]);'));
});

test('Mixer restores the playhead clamped to the mix length, not the voice', () => {
  assert.ok(panel.includes('pendingSeekRef.current = savedMixerPosition?.positionSec || 0;'));
  assert.ok(panel.includes('mixSamples,\n        mixSec,\n        voiceInfo.rate,'));
  assert.ok(!panel.includes('voiceInfo.total / voiceInfo.rate,\n        voiceInfo.rate,'));
});
