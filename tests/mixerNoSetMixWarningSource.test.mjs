import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('loadClipsVoice never calls the undefined setMixWarning and shows both reasons through showStatus and logEvent', () => {
  const m = read('MixerPanel.jsx');
  assert.ok(!m.includes('setMixWarning'), 'setMixWarning must be gone; it is not defined anywhere');
  const rateAt = m.indexOf("const message = 'Load a voice first.'");
  assert.ok(rateAt > -1, 'the no-voice message must stay');
  const rateTail = m.slice(rateAt, rateAt + 400);
  assert.ok(rateTail.includes('showStatus(message, true)'), 'the no-voice reason must go through showStatus');
  assert.ok(rateTail.includes("logEvent('Mixer blocks: ' + message)"), 'the no-voice reason must go through logEvent');
  const longAt = m.indexOf("'Voice is too long for the Mixer ('");
  assert.ok(longAt > -1, 'the too-long message must stay');
  const longTail = m.slice(longAt, longAt + 600);
  assert.ok(longTail.includes('showStatus(message, true)'), 'the too-long reason must go through showStatus');
  assert.ok(longTail.includes("logEvent('Mixer blocks too long: ' + message)"), 'the too-long reason must go through logEvent');
});