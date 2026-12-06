import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

function handlerBody(name) {
  const start = source.indexOf(`const ${name} =`);
  assert.notEqual(start, -1, `${name} not found`);
  const end = source.indexOf('\n  };', start);
  assert.notEqual(end, -1, `${name} end not found`);
  return source.slice(start, end + 4);
}

test('Save with an empty input calls the Reset handler and returns', () => {
  const body = handlerBody('handleLibraryRootSave');
  assert.ok(body.includes('libraryRootInput.trim()'), 'trim check missing');
  assert.ok(body.includes('handleLibraryRootReset();'), 'reset call missing');
});