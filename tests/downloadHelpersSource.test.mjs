import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(here, '../src/App.jsx'), 'utf8');

const count = (needle) => source.split(needle).length - 1;

test('cancelScheduler is defined exactly once', () => {
  assert.equal(count('const cancelScheduler ='), 1);
});

test('cancelScheduler is called at each remaining extracted site (Stop no longer detaches)', () => {
  assert.equal(count('cancelScheduler();'), 4);
});

test('downloadBlob is defined exactly once', () => {
  assert.equal(count('function downloadBlob('), 1);
});

test('downloadBlob is called at each extracted download site', () => {
  assert.equal(count('downloadBlob('), 5);
});

test('the browser download fallback revokes the url after 1000 ms once', () => {
  assert.equal(count('revokeObjectURL(url), 1000'), 1);
});