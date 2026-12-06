import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

function followEffect() {
  const start = src.indexOf("const row = list.querySelector('[data-clip-row=\"' + playingClip + '\"]');");
  assert.notEqual(start, -1, 'the follow effect must query the playing row');
  const open = src.lastIndexOf('useEffect(() => {', start);
  const end = src.indexOf('}, [playingClip, playStatus]);', start);
  assert.notEqual(end, -1, 'the follow effect must end with its dependency array');
  return src.slice(open, end);
}

test('the effect writes scrollTop by hand', () => {
  const body = followEffect();
  assert.ok(body.includes('list.scrollTop = next'), 'the effect must set scrollTop');
  assert.ok(!body.includes('scrollIntoView'), 'the effect must not call scrollIntoView');
});

test('the row carries the data attribute the effect queries', () => {
  assert.ok(src.includes('data-clip-row={segment.index}'), 'the row must have data-clip-row');
});

test('the effect does nothing without a playing clip', () => {
  const body = followEffect();
  assert.ok(body.includes("playingClip === null"), 'the effect must return when no clip is playing');
  assert.ok(body.includes("playStatus !== 'playing'"), 'the effect must return when not playing');
});