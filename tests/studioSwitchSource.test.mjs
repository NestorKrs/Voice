import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('switchStudio is defined once and handles the three targets', () => {
  assert.equal((app.match(/const switchStudio = /g) || []).length, 1, 'defined once');
  assert.match(app, /const switchStudio = \(target\) =>/);
  assert.ok(app.includes("target === 'mixer'") && app.includes("target === 'editor'"), 'the studio and editor targets');
  assert.ok(app.includes("switchStudio('mixer')") && app.includes("switchStudio('editor')"), 'the two segments call it');
  assert.ok(app.includes("switchStudio('script')"), 'the Script tab calls it');
  assert.ok(app.includes("if (mixerOpen) closeMixer();") && app.includes("if (editorOpen) closeClipEditor();"), 'the script branch closes both');
});

test('the two segments no longer carry the reciprocal guard and keep their real reasons', () => {
  const mixerAt = app.indexOf("title={!mixerOpen ?");
  const editorAt = app.indexOf("title={!editorOpen ?");
  assert.ok(mixerAt > -1 && editorAt > -1);
  const mixerBlock = app.slice(mixerAt, mixerAt + 900);
  const editorBlock = app.slice(editorAt, editorAt + 900);
  assert.ok(!mixerBlock.includes('Close the Mixer first.'), 'the Mixer title has no other-mode guard');
  assert.ok(!editorBlock.includes('Close the clip editor first.'), 'the Clip editor title has no other-mode guard');
  assert.ok(mixerBlock.includes('noReadyReason'), 'the Mixer keeps its own reason');
  assert.ok(editorBlock.includes('Wait for download'), 'the Clip editor keeps its download reason');
  assert.ok(editorBlock.includes('Desktop only'), 'the Clip editor keeps its mobile reason');
});