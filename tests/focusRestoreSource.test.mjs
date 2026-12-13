import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const count = (needle) => src.split(needle).length - 1;

test('focusIfConnected is defined exactly once', () => {
  const defs = count('const focusIfConnected =');
  assert.equal(defs, 1, 'there must be exactly one focusIfConnected definition');
});

test('focusIfConnected guards on set, body and isConnected', () => {
  const start = src.indexOf('const focusIfConnected =');
  assert.notEqual(start, -1, 'focusIfConnected must exist');
  const body = src.slice(start, src.indexOf('};', start));
  assert.ok(body.includes('el &&'), 'must check that el is set');
  assert.ok(body.includes('el !== document.body'), 'must ignore document.body');
  assert.ok(body.includes('el.isConnected'), 'must check isConnected');
  assert.ok(body.includes('el.focus()'), 'must call focus');
});

test('each opener ref is assigned from document.activeElement', () => {
  for (const ref of ['drawerOpenerRef', 'shortcutsOpenerRef', 'editorOpenerRef']) {
    assert.equal(count(`const ${ref} = useRef(null);`), 1, `${ref} must be declared once`);
    assert.ok(
      src.includes(`${ref}.current = document.activeElement`),
      `${ref} must be assigned from document.activeElement`,
    );
  }
});

test('focusIfConnected is called at least three times', () => {
  const calls = count('focusIfConnected(');
  assert.ok(calls >= 3, `expected at least 3 calls, found ${calls}`);
});

test('the click-away handlers do not restore focus', () => {
  const rootStart = src.indexOf('<div ref={appRef} className={`app ');
  assert.notEqual(rootStart, -1, 'app root div not found');
  const rootOpen = src.slice(rootStart, src.indexOf('<header', rootStart));
  const clickAway = rootOpen.slice(rootOpen.indexOf('onClick='), rootOpen.indexOf('onMouseDown='));
  assert.ok(clickAway.includes('setDrawerOpen(false)'), 'the drawer click-away must be in the root onClick');
  assert.ok(!clickAway.includes('focusIfConnected'), 'the drawer click-away must not restore focus');
  const mouseDown = rootOpen.slice(rootOpen.indexOf('onMouseDown='), rootOpen.indexOf('onKeyDown='));
  assert.ok(mouseDown.includes('setShortcutsOpen(false)'), 'the shortcuts click-away must be in the root onMouseDown');
  assert.ok(!mouseDown.includes('focusIfConnected'), 'the shortcuts click-away must not restore focus');
});