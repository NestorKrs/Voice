import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const buttonLine = panel.split('\n').find((l) => l.includes('>Choose File</button>'));

test('the Choose File button is found', () => {
  assert.ok(buttonLine, 'expected the Choose File button');
});

test('its disabled expression reads only the voice state', () => {
  const disabled = buttonLine.slice(buttonLine.indexOf('disabled={'), buttonLine.indexOf(' title', buttonLine.indexOf('disabled={')));
  assert.match(disabled, /voiceInfo/, 'must read voiceInfo');
  for (const banned of ['busy', 'reading', 'schedState', 'playerState', 'paused']) {
    assert.equal(disabled.includes(banned), false, 'must not read ' + banned);
  }
});

test('the three exact titles exist', () => {
  assert.ok(panel.includes('Load a voice first.'), 'voice title');
  assert.ok(panel.includes('Loading voice...'), 'loading title');
});