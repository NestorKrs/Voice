import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');

function selectCount() {
  const start = src.indexOf('className="clip-select-count"');
  assert.notEqual(start, -1, 'the Selected row must exist');
  const end = src.indexOf('</span>', start);
  assert.notEqual(end, -1, 'the Selected row must close');
  return src.slice(start, end);
}

test('the selected count shows n/N without a summed duration', () => {
  const row = selectCount();
  assert.ok(row.includes('Selected: '), 'the count must keep its label');
  assert.ok(row.includes('{selectedClips.length}/{clipSegments.length}'), 'the count must show the selected and total clip numbers');
  assert.ok(!row.includes('·'), 'the count must not append a duration');
  assert.ok(!row.includes('formatTime(selectedSamples, rate)'), 'the count must not format a summed length');
});

test('the count has no summed-length computation', () => {
  assert.ok(!src.includes('const selectedSamples'), 'the selected-samples sum must be gone with the count duration');
  assert.ok(!selectCount().includes('selectedSamples'), 'the count must not read the selected-samples sum');
});