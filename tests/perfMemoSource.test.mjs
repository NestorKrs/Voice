import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, '../src/App.jsx'), 'utf8');

test('chunks is memoized on text and chunk size', () => {
  const re = /const chunks = useMemo\(\(\) => chunkText\(text, settings\.chunkSize\), \[text, settings\.chunkSize\]\);/;
  assert.ok(re.test(app), 'chunks must sit inside useMemo with [text, settings.chunkSize] deps');
});

test('stats is memoized on text, chunk size, usedToday and dailyLimit', () => {
  const re = /const stats = useMemo\(\(\) => computeStats\(\{ text, chunkSize: settings\.chunkSize, usedToday, dailyLimit: settings\.dailyLimit \}\), \[text, settings\.chunkSize, usedToday, settings\.dailyLimit\]\);/;
  assert.ok(re.test(app), 'stats must sit inside useMemo with the four deps');
});