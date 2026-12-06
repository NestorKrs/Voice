import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

const buttonLine = panel.split('\n').find((l) => l.includes('>Choose music file</button>'));
const removeLine = panel.split('\n').find((l) => l.includes('>Remove</button>'));

test('the Choose music file button is found', () => {
  assert.ok(buttonLine, 'expected the Choose music file button');
});

test('its disabled expression reads only the voice state', () => {
  const disabled = buttonLine.slice(buttonLine.indexOf('disabled={'), buttonLine.indexOf('} onClick', buttonLine.indexOf('disabled={')));
  assert.match(disabled, /voiceInfo/, 'must read voiceInfo');
  assert.match(disabled, /busy/, 'must read busy');
  for (const banned of ['reading', 'schedState', 'playerState', 'paused']) {
    assert.equal(disabled.includes(banned), false, 'must not read ' + banned);
  }
});

test('the three exact titles exist', () => {
  assert.ok(panel.includes('Load a voice first.'), 'voice title');
  assert.ok(panel.includes('Loading voice...'), 'loading title');
  assert.ok(panel.includes('No music loaded.'), 'remove title');
});

test('the Remove button is disabled only when no music is loaded', () => {
  assert.ok(removeLine, 'expected the Remove button');
  const disabled = removeLine.slice(removeLine.indexOf('disabled={'), removeLine.indexOf(' title', removeLine.indexOf('disabled={')));
  assert.equal(disabled, 'disabled={!musicRef.current}', 'Remove must read only musicRef');
});