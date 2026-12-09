import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Fails-if notes: without the fixed-size icon wrappers and 300px panel
// minimum the CSS assertions fail. Without expanded/scroll persistence,
// recents, double-click/Enter preview, type-to-jump or used-file badges
// and sizes, the matching assertions fail.

const browser = readFileSync(new URL('../src/MixerBrowser.jsx', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const body = (src, from, to) => { const at = src.indexOf(from); assert.ok(at > -1, 'missing ' + from); return src.slice(at, src.indexOf(to, at)); };

test('icons are fixed-size and the panel never narrows below 300px', () => {
  assert.ok(css.includes('min-width: 300px'), 'panel minimum width');
  assert.ok(css.includes('.mixer-browser-icon { flex: none; width: 14px; height: 14px;'), 'icon wrapper fixed size');
  assert.ok(css.includes('.mixer-browser-icon svg { flex: none; width: 14px; height: 14px; }'), 'icon svg fixed size');
  assert.ok(browser.includes('className="mixer-browser-icon"'), 'icons wrapped in fixed spans');
  assert.ok(!browser.includes('\n          {folderSvg}\n'), 'no bare folder svg as a flex child');
});

test('expanded folders and scroll position persist with the folder', () => {
  assert.ok(browser.includes('setFolderState'), 'folder state saved');
  assert.ok(browser.includes('persistFolderState(next)'), 'toggles persist');
  assert.ok(browser.includes('onScroll'), 'scroll saved on scroll');
  assert.ok(browser.includes('restore.scrollTop'), 'scroll restored');
  assert.ok(browser.includes('restore.expanded'), 'expanded restored');
});

test('recent folders are listed and reconnectable', () => {
  assert.ok(browser.includes('listRecents()'), 'recents listed');
  assert.ok(browser.includes('addRecent(handle, handle.name)'), 'opened folder becomes recent');
  assert.ok(browser.includes('Recent folders:'), 'recents label');
  assert.ok(browser.includes('reconnectRecent(item)'), 'recent click reconnects');
});

test('double-click and Enter preview files, type-to-jump moves focus', () => {
  assert.ok(browser.includes('onDoubleClick={() => runPreviewToggle(row)}'), 'file double-click previews');
  assert.ok(browser.includes("event.key === 'Enter'"), 'Enter handled');
  assert.ok(browser.includes('runPreviewToggle(row)'), 'Enter previews the focused file');
  assert.ok(browser.includes('typeJump(rows, index, buf.text)'), 'type buffer jumps');
  assert.ok(browser.includes('typeJump } from'), 'typeJump imported');
});

test('used-file badges and lazy sizes', () => {
  assert.ok(browser.includes('mixer-browser-badge-music'), 'music badge');
  assert.ok(browser.includes('mixer-browser-badge-sfx'), 'effects badge');
  assert.ok(browser.includes('Current music'), 'music badge title');
  assert.ok(browser.includes('ensureSize(row)'), 'size fetched lazily');
  assert.ok(panel.includes('musicName={musicInfo ? musicInfo.name'), 'panel passes music name');
  assert.ok(panel.includes('effectNames={sfxClips.map'), 'panel passes effect names');
  assert.ok(css.includes('.mixer-browser-badge-music { background: var(--accent); }'), 'music badge is teal');
});
