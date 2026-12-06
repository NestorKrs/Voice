import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '../src/App.jsx'), 'utf8');

function handlerBody(name) {
  const start = source.indexOf(`  const ${name} =`);
  assert.notEqual(start, -1, `${name} not found`);
  const end = source.indexOf('\n  };', start);
  assert.notEqual(end, -1, `${name} body end not found`);
  return source.slice(start, end);
}

test('handleDropFile clears stale chunk notes', () => {
  assert.ok(handlerBody('handleDropFile').includes('setChunkNotes({})'));
});

test('handleProviderChange clears stale chunk notes', () => {
  assert.ok(handlerBody('handleProviderChange').includes('setChunkNotes({})'));
});

test('the voice/chunk-size effect cancels the scheduler', () => {
  const start = source.indexOf('  }, [provider.id, settings.voice, settings.chunkSize]);');
  assert.notEqual(start, -1, 'effect dependency array not found');
  const effectStart = source.lastIndexOf('  useEffect(() => {', start);
  assert.notEqual(effectStart, -1, 'effect start not found');
  const effect = source.slice(effectStart, start);
  assert.ok(effect.includes('cancelScheduler();'));
});