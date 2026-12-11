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
  return src.slice(open, end + 9); // include </button>
}

test('the label is static "Download"', () => {
  const button = downloadButton();
  assert.ok(button.includes('>Download</button>'), 'the label must be "Download"');
});

test('the title is dynamic based on selection', () => {
  const button = downloadButton();
  assert.ok(button.includes('title='), 'the button must have a title attribute');
  assert.ok(button.includes('exportDisabledReason') || button.includes('Select clips in the list first') || button.includes('Download the selected clips as one ZIP file'), 'title must reflect selection state');
});