import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');

test('TextReadView is defined only in its own module and App imports and renders it', () => {
  const app = read('App.jsx');
  const view = read('TextReadView.jsx');
  assert.ok(view.includes('export function TextReadView('), 'the new file must export TextReadView');
  assert.equal((view.match(/function TextReadView\(/g) || []).length, 1, 'the new file must declare it once');
  assert.equal((app.match(/function TextReadView\(/g) || []).length, 0, 'App.jsx must not declare TextReadView');
  assert.ok(app.includes("import { TextReadView } from './TextReadView.jsx';"), 'App.jsx must import it');
  assert.ok(app.includes('<TextReadView '), 'App.jsx must render it');
});