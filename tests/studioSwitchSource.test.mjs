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
  const mixerTitle = app.indexOf("title={!mixerOpen ?");
  const editorTitle = app.indexOf("title={!editorOpen ?");
  assert.ok(mixerTitle > -1 && editorTitle > -1);
  assert.ok(!app.slice(mixerTitle, editorTitle).includes('Close the Mixer first.'), 'the Mixer title has no other-mode guard');
  assert.ok(!app.slice(editorTitle, editorTitle + 900).includes('Close the clip editor first.'), 'the Clip editor title has no other-mode guard');
  assert.ok(app.slice(mixerTitle, editorTitle).includes('noReadyReason'), 'the Mixer keeps its own reason');
  assert.ok(app.slice(editorTitle, editorTitle + 900).includes('A download is being prepared.'), 'the Clip editor keeps its download reason');
  assert.ok(app.slice(editorTitle, editorTitle + 900).includes('works on desktop only'), 'the Clip editor keeps its mobile reason');
});