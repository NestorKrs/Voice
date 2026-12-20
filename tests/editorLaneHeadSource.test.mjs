import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const clip = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const mixer = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');

test('--lane-head-w is declared once and used by both editors', () => {
  const declarations = css.match(/-lane-head-w:\s*[^;]+;/g) || [];
  assert.equal(declarations.length, 1, 'the variable must be declared once: ' + declarations.join(' | '));
  assert.match(css, /--lane-head-w:\s*208px/);
  assert.match(css, /\.mixer-ruler-row[^}]*var\(--lane-head-w\)/);
  assert.match(css, /\.mixer-track-row[^}]*var\(--lane-head-w\)/);
  assert.match(css, /\.clip-timeline-grid[^}]*var\(--lane-head-w/);
});

test('the clip editor timeline is a two-column grid with the ruler and frame in the right column', () => {
  assert.match(clip, /className="clip-timeline-grid"/);
  assert.match(clip, /className="clip-lane-left"/);
  assert.match(clip, /className="clip-lane-right"/);
  assert.ok(clip.indexOf('clip-timeline-grid') < clip.indexOf('clip-lane-left'));
  assert.ok(clip.indexOf('clip-time-row') < clip.indexOf('clip-timeline-grid'), 'the timecode row sits above the timeline grid');
  assert.ok(clip.indexOf('clip-lane-right') < clip.indexOf('edit-ruler'));
  assert.ok(clip.indexOf('edit-ruler') < clip.indexOf('clip-wave'));
  assert.match(css, /\.clip-timeline-grid\s*{\s*display: grid;\s*grid-template-columns: var\(--lane-head-w, 200px\) minmax\(0, 1fr\)/);
});

test('edit-lane-head is used by both editors and styled once', () => {
  assert.equal((clip.match(/edit-lane-head/g) || []).length, 1, 'the clip editor declares the class once');
  assert.equal((mixer.match(/edit-lane-head/g) || []).length, 4, 'the Mixer has four lane heads');
  const sharedRule = css.slice(css.indexOf('.edit-lane-head {'), css.indexOf('}', css.indexOf('.edit-lane-head {')));
  assert.equal((css.match(/\.edit-lane-head\s*{/g) || []).length, 1, 'one shared rule');
  assert.ok(sharedRule.includes('box-sizing: border-box'), 'shared rule keeps box-sizing');
  assert.ok(sharedRule.includes('padding: 6px'), 'shared rule keeps padding');
  assert.ok(sharedRule.includes('display: flex'), 'shared rule is a flex column');
  assert.ok(sharedRule.includes('flex-direction: column'), 'shared rule direction');
  assert.ok(sharedRule.includes('gap: 6px'), 'shared rule gap');
  assert.ok(sharedRule.includes('overflow: hidden'), 'shared rule clips');
});

test('the clip VOICE head shows the label and the total duration, with no slider or mute', () => {
  const head = clip.slice(clip.indexOf('className="edit-lane-head"'));
  assert.match(head, /mixer-track-head-name">VOICE</);
  assert.match(head, /mixer-voice-length" title="Voice length">\{formatTime\(total, rate\)\}</);
  assert.equal(/pill-slider|mixer-volume|aria-label="Voice volume"|Mute voice/.test(head), false, 'the clip head must have no slider or mute');
  assert.match(mixer, /mixer-voice-length" title="Voice length">\{voiceText\}/);
});