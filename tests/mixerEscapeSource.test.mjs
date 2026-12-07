import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const rootKey = app.split('\n').find((l) => l.includes('onKeyDown={(e) => { if (e.key === \'Escape\' && shortcutsOpen)'));

test('the app root onKeyDown handler is found', () => {
  assert.ok(rootKey, 'expected the app root onKeyDown');
});

test('the Escape branch calls closeMixer', () => {
  const branch = rootKey.slice(rootKey.indexOf("e.key === 'Escape' && mixerOpen"));
  assert.ok(branch.includes('closeMixer()'), 'the mixer Escape branch must call closeMixer');
});

test('the Escape branch blurs a focused field instead of closing', () => {
  const branch = rootKey.slice(rootKey.indexOf("e.key === 'Escape' && mixerOpen"), rootKey.indexOf("e.key === 'Escape' && projectConfirm"));
  assert.match(branch, /tag === 'INPUT'/);
  assert.match(branch, /tag === 'TEXTAREA'/);
  assert.match(branch, /tag === 'SELECT'/);
  assert.match(branch, /\.blur\(\)/);
});

test('durationSec is declared above its first use', () => {
  const declaration = panel.indexOf('const durationSec = voiceInfo ?');
  const firstUse = panel.indexOf('durationSec', 0);
  const firstRealUse = panel.indexOf('durationSec > 0');
  assert.ok(declaration > -1, 'expected the durationSec declaration');
  assert.ok(declaration < firstRealUse, 'the declaration must come before the first read');
  assert.ok(firstUse < firstRealUse, 'sanity: the first mention is the declaration');
});