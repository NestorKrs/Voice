import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, '..', 'src', p), 'utf8');

test('MixerPanel imports VIDEO_EXTENSIONS from mixVideo.js and uses it in the video file input', () => {
  const m = read('MixerPanel.jsx');
  const importLine = m.split('\n').find((line) => line.includes("from './mixVideo.js'"));
  assert.ok(importLine, 'MixerPanel must import video helpers from mixVideo.js');
  assert.ok(importLine.includes('VIDEO_EXTENSIONS'), 'VIDEO_EXTENSIONS must be imported with the other video helpers');
  const acceptAt = m.indexOf("accept={VIDEO_EXTENSIONS.join(',')}");
  assert.ok(acceptAt > -1, 'the video file input must use VIDEO_EXTENSIONS in its accept');
  const importAt = m.indexOf("from './mixVideo.js'");
  assert.ok(importAt > -1 && acceptAt > importAt, 'the accept use must come after the import');
  assert.equal(m.split('VIDEO_EXTENSIONS').length - 1, 2, 'VIDEO_EXTENSIONS must appear once in the import and once in the accept');
});

test('App wraps the whole MixerPanel in an error boundary with a Close button', () => {
  const app = read('App.jsx');
  assert.ok(app.includes("import { MixerErrorBoundary } from './MixerErrorBoundary.jsx'"), 'App must import the mixer error boundary');
  const boundaryOpen = app.indexOf('<MixerErrorBoundary');
  const mixerAt = app.indexOf('<MixerPanel');
  assert.ok(boundaryOpen > -1, 'the Mixer must be wrapped in MixerErrorBoundary');
  assert.ok(mixerAt > boundaryOpen, 'MixerPanel must be inside the boundary');
  const boundaryClose = app.indexOf('</MixerErrorBoundary>', mixerAt);
  assert.ok(boundaryClose > mixerAt, 'the boundary must close after MixerPanel');
  const boundary = app.slice(boundaryOpen, boundaryClose + '</MixerErrorBoundary>'.length);
  assert.ok(boundary.includes('onClose={closeMixer}'), 'the Close button must close the Mixer');
  assert.ok(boundary.includes('onError='), 'the boundary must log the error');

  const component = read('MixerErrorBoundary.jsx');
  const fallback = component.slice(component.indexOf('Mixer error:'));
  assert.ok(/<button[\s\S]*?Close[\s\S]*?<\/button>/.test(fallback), 'the fallback must render a Close button');
  assert.ok(component.includes('this.props.onClose'), 'the Close button must call onClose');
  assert.ok(component.includes('getDerivedStateFromError'), 'the component must be an error boundary');
});