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

test('the summed length uses formatTime', () => {
  const row = selectCount();
  assert.ok(row.includes('formatTime(selectedSamples, rate)'), 'the summed length must be formatted with formatTime');
});

test('the duration is guarded by a positive count', () => {
  const row = selectCount();
  assert.ok(row.includes("selectedClips.length > 0 ? ' · '"), 'the duration must be added only when at least one clip is selected');
});

test('the summed length is computed from the selected segments', () => {
  const start = src.indexOf('const selectedSamples =');
  assert.notEqual(start, -1, 'selectedSamples must be defined');
  const body = src.slice(start, src.indexOf(';', src.indexOf(':', start)) + 1);
  assert.ok(body.includes('selectedClips.includes(segment.index)'), 'the sum must count only selected clips');
  assert.ok(body.includes('segment.end - segment.start'), 'the sum must add the clip length in samples');
});