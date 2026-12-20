import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const clipSource = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('clip row has onClick calling the playClip handler', () => {
  assert.ok(clipSource.includes('const handleRowClick ='), 'missing handleRowClick declaration');
  assert.ok(clipSource.includes('playClip(segment);'), 'handleRowClick must call playClip');
  const rowOnClick = clipSource.indexOf('onClick={handleRowClick}');
  assert.ok(rowOnClick > -1, 'clip-row must have onClick={handleRowClick}');
});

test('clip row onClick guards against interactive children', () => {
  const clickFn = clipSource.slice(clipSource.indexOf('const handleRowClick ='), clipSource.indexOf('const handleRowKeyDown ='));
  assert.ok(clickFn.includes('closest('), 'must use closest for guards');
  assert.ok(clickFn.includes('.clip-grip'), 'must guard grip');
  assert.ok(clickFn.includes('[aria-label="Clip name"]'), 'must guard name input');
  assert.ok(clickFn.includes('.clip-select'), 'must guard select dot');
  assert.ok(clickFn.includes('.clip-delete'), 'must guard trash button');
  assert.ok(clickFn.includes('.clip-delete-confirm'), 'must guard confirm buttons');
  assert.ok(clickFn.includes('.icon-btn'), 'must guard icon buttons (play, download)');
});

test('clip row has onKeyDown calling playClip with Enter/Space guard', () => {
  assert.ok(clipSource.includes('const handleRowKeyDown ='), 'missing handleRowKeyDown declaration');
  const keyFnStart = clipSource.indexOf('const handleRowKeyDown =');
  const keyFnEnd = clipSource.indexOf('return (', keyFnStart);
  const keyFn = clipSource.slice(keyFnStart, keyFnEnd);
  assert.ok(keyFn.includes("event.target !== event.currentTarget"), 'must guard e.target === e.currentTarget');
  assert.ok(keyFn.includes("event.key === 'Enter' || event.key === ' '"), 'must handle Enter and Space');
  assert.ok(keyFn.includes('event.preventDefault();'), 'must preventDefault');
  assert.ok(keyFn.includes('event.stopPropagation();'), 'must stopPropagation');
  assert.ok(keyFn.includes('playClip(segment);'), 'must call playClip');
  const rowOnKeyDown = clipSource.indexOf('onKeyDown={handleRowKeyDown}');
  assert.ok(rowOnKeyDown > -1, 'clip-row must have onKeyDown={handleRowKeyDown}');
});

test('clip row has tabIndex=0 and role=button', () => {
  assert.ok(clipSource.includes('tabIndex={0}'), 'clip-row must have tabIndex={0}');
  assert.ok(clipSource.includes('role="button"'), 'clip-row must have role="button"');
});

test('play button has stopPropagation', () => {
  const playBtnStart = clipSource.indexOf("className={'icon-btn clip-play-btn'");
  const playBtnEnd = clipSource.indexOf('</button>', playBtnStart);
  const playBtn = clipSource.slice(playBtnStart, playBtnEnd);
  assert.ok(playBtn.includes('e.stopPropagation();'), 'play button must stopPropagation');
  assert.ok(playBtn.includes('playClip(segment)'), 'play button must still call playClip');
});

test('CSS hover rules keep the library accent and give the clip row the hover wash', () => {
  const hoverLibrary = '.library-row:hover { background: var(--accent-fill); border-color: var(--accent); }';
  const hoverClip = '.clip-row:not(.reordering):not(.drop-target):hover { background: var(--bg-hover, #252a31); }';
  assert.ok(css.includes(hoverLibrary) && css.includes(hoverClip), 'each hover selector exists once');
  assert.equal(css.split('.library-row:hover { background: var(--accent-fill); border-color: var(--accent); }').length - 1, 1, 'library hover appears once');
  assert.equal(css.split('.clip-row:not(.reordering):not(.drop-target):hover { background: var(--bg-hover, #252a31); }').length - 1, 1, 'clip hover appears once');
});

test('CSS playing rules keep the library outline and give the clip row its left bar', () => {
  const playingLibrary = '.library-row.playing { outline: 2px solid var(--accent); outline-offset: -2px; border-color: var(--accent); background: #182322; }';
  const playingClip = '.clip-row.playing { background: color-mix(in srgb, var(--accent, #4fa9a2) 8%, transparent); box-shadow: inset 2px 0 0 var(--accent, #4fa9a2); }';
  assert.ok(css.includes(playingLibrary) && css.includes(playingClip), 'each playing selector exists once');
  assert.equal(css.split('.library-row.playing').length - 1, 1, 'library playing appears once');
  assert.equal(css.split('.clip-row.playing {').length - 1, 1, 'clip playing appears once');
});

test('clip-row has cursor: pointer in CSS', () => {
  const clipRowRule = clipSource.includes('cursor: pointer') ? '' : css.slice(css.indexOf('.clip-row {'), css.indexOf('\n', css.indexOf('.clip-row {')));
  assert.ok(css.includes('.clip-row {') && css.slice(css.indexOf('.clip-row {'), css.indexOf('\n', css.indexOf('.clip-row {'))).includes('cursor: pointer'), 'clip-row must have cursor: pointer');
});

test('playing class is added to clip-row when isPlaying', () => {
  const classNameLine = clipSource.slice(clipSource.indexOf('className={\'clip-row\''), clipSource.indexOf('}', clipSource.indexOf('className={\'clip-row\'')) + 1);
  assert.ok(classNameLine.includes('isPlaying ? \' playing\''), 'clip-row className must include playing class when isPlaying');
});

test('reorder/drop-target CSS priority unchanged', () => {
  assert.ok(css.includes('.clip-row.reordering { background: color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent); box-shadow: inset 3px 0 0 var(--accent, #4fa9a2); border-radius: 10px; }'), 'the dragged row is the 30% wash with the 3px left bar');
  assert.ok(css.includes('.clip-row.drop-target:not(.selected) { background: color-mix(in srgb, var(--accent, #4fa9a2) 20%, transparent); border-radius: 10px; }'), 'the drop target is the 20% wash with 10px radius');
});
