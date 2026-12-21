import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const srcDir = new URL('../src/', import.meta.url);
const files = readdirSync(srcDir).filter((f) => /\.(js|jsx)$/.test(f)).map((f) => 'src/' + f);
const exprRe = /title\s*=\s*(\{(?:[^{}]*)\}|"[^"]*"|'[^']*'|`[^`]*`)/g;
const literalRe = /'([^']*)'|"([^"]*)"|`([^`]*)`/g;

const longTitles = [];
for (const file of files) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  source.split('\n').forEach((line, index) => {
    let match;
    exprRe.lastIndex = 0;
    while ((match = exprRe.exec(line)) !== null) {
      const literals = [...match[1].matchAll(literalRe)].map((l) => l[1] ?? l[2] ?? l[3]);
      for (const literal of literals) {
        const cleaned = literal.replace(/\[[^\]]*\]/g, '');
        const words = cleaned.trim().split(/\s+/).filter(Boolean);
        if (words.length > 3) longTitles.push({ file, line: index + 1, literal });
      }
    }
  });
}

test('no hover title has more than 3 words', () => {
  assert.deepEqual(longTitles, []);
});