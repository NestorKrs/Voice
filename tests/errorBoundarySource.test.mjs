import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('main.jsx wraps <App /> in a top-level error boundary', () => {
  const main = read('main.jsx');
  const importAt = main.indexOf("import ErrorBoundary from './ErrorBoundary.jsx'");
  assert.ok(importAt > -1, 'main.jsx must import the top-level error boundary');
  const boundaryOpen = main.indexOf('<ErrorBoundary>');
  assert.ok(boundaryOpen > -1, 'main.jsx must open <ErrorBoundary>');
  assert.ok(boundaryOpen > importAt, 'the import must come before the use');
  const appAt = main.indexOf('<App />');
  assert.ok(appAt > -1, 'main.jsx must render <App />');
  assert.ok(boundaryOpen < appAt, 'App must be inside the boundary');
  const boundaryClose = main.indexOf('</ErrorBoundary>', appAt);
  assert.ok(boundaryClose > appAt, 'the boundary must close after App');
});

test('the top-level boundary shows the message and a Reload button, logs to the console, and never touches storage', () => {
  const component = read('ErrorBoundary.jsx');
  assert.ok(component.includes('getDerivedStateFromError'), 'must be an error boundary');
  assert.ok(component.includes('componentDidCatch'), 'must log the error');
  assert.ok(component.includes('console.error'), 'must log the error to the console');
  assert.ok(/<button[\s\S]*?Reload[\s\S]*?<\/button>/.test(component), 'the fallback must render a Reload button');
  assert.ok(component.includes('window.location.reload()'), 'Reload must reload the page');
  assert.ok(component.includes('error.message'), 'the fallback must show the error message');
  assert.ok(!/localStorage|sessionStorage/.test(component), 'the boundary must not touch storage');
});