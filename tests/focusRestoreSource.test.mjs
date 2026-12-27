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

test('each opener ref is assigned at its open site', () => {
  for (const ref of ['drawerOpenerRef', 'shortcutsOpenerRef']) {
    assert.equal(count(`const ${ref} = useRef(null);`), 1, `${ref} must be declared once`);
    assert.ok(
      src.includes(`${ref}.current = document.activeElement`),
      `${ref} must be assigned from document.activeElement`,
    );
  }
  // The Mixer and Clip editor open only from the header switch, so their opener
  // refs take the matching tab element, declared above the open handlers.
  for (const [ref, tabRef] of [['editorOpenerRef', 'editorTabRef'], ['mixerOpenerRef', 'mixerTabRef']]) {
    assert.equal(count(`const ${ref} = useRef(null);`), 1, `${ref} must be declared once`);
    assert.equal(count(`const ${tabRef} = useRef(null);`), 1, `${tabRef} must be declared once`);
    assert.ok(src.includes(`${ref}.current = ${tabRef}.current`), `${ref} must take ${tabRef}`);
    assert.ok(src.includes(`ref={${tabRef}}`), `${tabRef} must be attached to its switch half`);
    assert.ok(src.indexOf(`const ${tabRef} = useRef(null);`) < src.indexOf('const openClipEditor ='), `${tabRef} must be declared above openClipEditor`);
  }
});

test('focusIfConnected is called at least three times', () => {
  const calls = count('focusIfConnected(');
  assert.ok(calls >= 3, `expected at least 3 calls, found ${calls}`);
});

test('clicking outside does not close Settings and does not restore focus', () => {
  const rootStart = src.indexOf('<div ref={appRef} className={`app ');
  assert.notEqual(rootStart, -1, 'app root div not found');
  const rootOpen = src.slice(rootStart, src.indexOf('<header', rootStart));
  const clickAway = rootOpen.slice(rootOpen.indexOf('onClick='), rootOpen.indexOf('onMouseDown='));
  assert.ok(!clickAway.includes('setDrawerOpen(false)'), 'clicking outside must not close Settings');
  assert.ok(!clickAway.includes('focusIfConnected'), 'the drawer click-away must not restore focus');
  const mouseDown = rootOpen.slice(rootOpen.indexOf('onMouseDown='), rootOpen.indexOf('onKeyDown='));
  assert.ok(mouseDown.includes('setShortcutsOpen(false)'), 'the shortcuts click-away must be in the root onMouseDown');
  assert.ok(!mouseDown.includes('focusIfConnected'), 'the shortcuts click-away must not restore focus');
});