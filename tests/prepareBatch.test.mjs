import test from 'node:test';
import assert from 'node:assert/strict';

import { prepareBatch } from '../src/mixer/prepareBatch.js';
import { normalizeClip, totalDecodedSeconds } from '../src/mixClips.js';

const wav = (name, lastModified = 1) => ({ name, size: 1000, lastModified });

const decode = (seconds) => ({ name: 'x.wav', seconds, channels: [new Float32Array(100)], sampleRate: 8000 });

const counter = () => {
  let n = 0;
  return () => n += 1;
};

test('prepareBatch decodes a repeated file once and gives both items one sourceId', async () => {
  const loads = [];
  const { items, failures } = await prepareBatch([wav('a.wav'), wav('a.wav')], {
    load: async (file) => { loads.push(file.name); return decode(12.5); },
    cached: () => null,
    nextSourceId: counter(),
    reject: () => null,
  });
  assert.deepEqual(loads, ['a.wav']);
  assert.equal(items.length, 2);
  assert.equal(items[0].sourceId, items[1].sourceId);
  assert.equal(items[0].reused, false);
  assert.equal(items[1].reused, true);
  assert.deepEqual(failures, []);
  const clips = items.map((item, index) => normalizeClip({
    id: 'c' + index, name: item.name, sourceId: item.sourceId,
    track: index + 1, offsetSec: 0, fullSec: item.seconds,
    trimStartSec: 0, trimEndSec: item.seconds,
  }));
  assert.equal(totalDecodedSeconds(clips), 12.5);
});

test('prepareBatch reuses a buffer from a previous batch and does not decode it again', async () => {
  const first = await prepareBatch([wav('a.wav')], {
    load: async () => decode(12.5),
    cached: () => null,
    nextSourceId: counter(),
    reject: () => null,
  });
  const loads = [];
  const second = await prepareBatch([wav('a.wav'), wav('b.wav')], {
    load: async (file) => { loads.push(file.name); return decode(7); },
    cached: (file) => file.name === 'a.wav'
      ? { sourceId: first.items[0].sourceId, seconds: 12.5, channels: first.items[0].channels, rate: 8000 }
      : null,
    nextSourceId: counter(),
    reject: () => null,
  });
  assert.deepEqual(loads, ['b.wav']);
  assert.equal(second.items[0].sourceId, first.items[0].sourceId);
  assert.equal(second.items[0].reused, true);
  assert.equal(second.items[1].reused, false);
});