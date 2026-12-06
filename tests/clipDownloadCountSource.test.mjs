import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

function downloadButton() {
  const start = src.indexOf('onClick={() => exportZip(selectedClips)}');
  assert.notEqual(start, -1, 'the Download clips button must exist');
  const open = src.lastIndexOf('<button', start);
  const end = src.indexOf('</button>', start);
  assert.notEqual(end, -1, 'the Download clips button must close');
  return src.slice(open, end);
}

test('the label counts the selected clips', () => {
  const button = downloadButton();
  assert.ok(button.includes("selectedClips.length > 0 ? 'Download clips (' + selectedClips.length + ')'"), 'the label must use the selected count');
});

test('the plain label stays as the fallback', () => {
  const button = downloadButton();
  assert.ok(button.includes(": 'Download clip(s)'"), 'with none selected the label must be unchanged');
});