import test from 'node:test';
import assert from 'node:assert/strict';
import { scanDirectory } from '../src/audioLibraryScan.js';

function fileHandle(name, size, lastModified, fail) {
  return {
    kind: 'file',
    name,
    async getFile() {
      if (fail) throw new Error('read failed');
      return { size, lastModified };
    },
  };
}

function dirHandle(name, children) {
  return {
    kind: 'directory',
    name,
    async *entries() {
      for (const [childName, child] of children) yield [childName, child];
    },
  };
}

const tree = () => dirHandle('', [
  ['a.mp3', fileHandle('a.mp3', 100, 1)],
  ['b.txt', fileHandle('b.txt', 10, 2)],
  ['x', dirHandle('x', [
    ['c.wav', fileHandle('c.wav', 200, 3)],
    ['y', dirHandle('y', [
      ['d.ogg', fileHandle('d.ogg', 300, 4)],
      ['z', dirHandle('z', [['e.wav', fileHandle('e.wav', 400, 5)]])],
    ])],
  ])],
]);

test('scanDirectory walks depth first to maxDepth 3 and skips non-audio files', async () => {
  const result = await scanDirectory(tree(), { maxDepth: 3 });
  assert.deepEqual(result.entries.map((e) => e.path), ['a.mp3', 'x/c.wav', 'x/y/d.ogg', 'x/y/z/e.wav']);
  assert.equal(result.capped, false);
  assert.equal(result.skipped.nonAudio, 1);
});

test('scanDirectory maxDepth 1 reads the root and one level only', async () => {
  const result = await scanDirectory(tree(), { maxDepth: 1 });
  assert.deepEqual(result.entries.map((e) => e.path), ['a.mp3', 'x/c.wav']);
  assert.equal(result.skipped.nonAudio, 1);
});

test('scanDirectory skips a child whose getFile throws without aborting', async () => {
  const root = dirHandle('', [
    ['a.mp3', fileHandle('a.mp3', 100, 1)],
    ['broken.wav', fileHandle('broken.wav', 1, 2, true)],
    ['x', dirHandle('x', [['c.wav', fileHandle('c.wav', 200, 3)]])],
  ]);
  const result = await scanDirectory(root, { maxDepth: 3 });
  assert.deepEqual(result.entries.map((e) => e.path), ['a.mp3', 'x/c.wav']);
  assert.equal(result.skipped.errors, 1);
});

test('scanDirectory stops at maxFiles and reports capped', async () => {
  const result = await scanDirectory(tree(), { maxFiles: 2 });
  assert.deepEqual(result.entries.map((e) => e.path), ['a.mp3', 'x/c.wav']);
  assert.equal(result.capped, true);
});

test('scanDirectory returns early when the signal is already aborted', async () => {
  const result = await scanDirectory(tree(), { signal: AbortSignal.abort() });
  assert.deepEqual(result.entries, []);
  assert.equal(result.capped, false);
});

test('scanDirectory stops when the signal aborts mid-walk', async () => {
  const controller = new AbortController();
  const root = dirHandle('', [
    ['a.mp3', fileHandle('a.mp3', 1, 1)],
  ]);
  root.entries = async function* () {
    yield ['a.mp3', fileHandle('a.mp3', 1, 1)];
    controller.abort();
    yield ['b.wav', fileHandle('b.wav', 2, 2)];
  };
  const result = await scanDirectory(root, { signal: controller.signal });
  assert.deepEqual(result.entries.map((e) => e.path), ['a.mp3']);
  assert.equal(result.capped, false);
});

test('scanDirectory keeps the file handle on a non-enumerable property', async () => {
  const result = await scanDirectory(tree(), { maxDepth: 1 });
  const entry = result.entries[0];
  assert.equal(entry.handle.kind, 'file');
  assert.equal('handle' in entry, true);
  assert.equal(Object.keys(entry).includes('handle'), false);
  assert.equal(JSON.stringify(entry).includes('"handle"'), false);
});