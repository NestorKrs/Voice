import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const cssPath = resolve('src/App.css');
const css = readFileSync(cssPath, 'utf-8');

describe('mixer range handle hit source', () => {
  test('.edit-ruler.mixer-ruler rule exists and comes after .edit-ruler', () => {
    const rulerIndex = css.indexOf('.edit-ruler {');
    const mixerRulerIndex = css.indexOf('.edit-ruler.mixer-ruler {');
    assert.ok(rulerIndex !== -1, '.edit-ruler rule should exist');
    assert.ok(mixerRulerIndex !== -1, '.edit-ruler.mixer-ruler rule should exist');
    assert.ok(mixerRulerIndex > rulerIndex, '.edit-ruler.mixer-ruler should come after .edit-ruler');
  });

  test('.mixer-range-handle::before rule exists', () => {
    const handleBeforeIndex = css.indexOf('.mixer-range-handle::before {');
    assert.ok(handleBeforeIndex !== -1, '.mixer-range-handle::before rule should exist');
  });

  test('.mixer-range-handle::before has correct properties', () => {
    const handleBeforeIndex = css.indexOf('.mixer-range-handle::before {');
    assert.ok(handleBeforeIndex !== -1);
    const slice = css.slice(handleBeforeIndex, handleBeforeIndex + 200);
    assert.ok(slice.includes('content: \'\''), 'should have empty content');
    assert.ok(slice.includes('position: absolute'), 'should be absolute positioned');
    assert.ok(slice.includes('top: -14px'), 'should have top -14px');
    assert.ok(slice.includes('bottom: 0'), 'should have bottom 0');
    assert.ok(slice.includes('left: -3px'), 'should have left -3px');
    assert.ok(slice.includes('right: -3px'), 'should have right -3px');
  });
});