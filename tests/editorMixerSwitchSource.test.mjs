import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('both tab labels are in the top bar', () => {
  const topbarAt = panel.indexOf('className="topbar"');
  const tabsAt = panel.indexOf('className="studio-tabs"');
  const topbarBlock = panel.slice(topbarAt, panel.indexOf('</header>', topbarAt));
  assert.ok(tabsAt > topbarAt && topbarBlock.includes('Clip editor'), 'Clip editor tab label missing from the top bar');
  assert.ok(topbarBlock.includes('Mixer'), 'Mixer tab label missing from the top bar');
});

test('the tab strip is in the top bar, before panel actions', () => {
  const topbarAt = panel.indexOf('className="topbar"');
  const tabsAt = panel.indexOf('className="studio-tabs"');
  const actionsAt = panel.indexOf('className="studio-head-actions"');
  assert.ok(topbarAt > 0 && tabsAt > topbarAt && actionsAt > tabsAt, 'the tab strip must be in the top bar before panel actions');

  const topbarBlock = panel.slice(topbarAt, panel.indexOf('</header>', topbarAt));
  assert.ok(topbarBlock.includes('Clip editor') && topbarBlock.includes('Mixer'), 'both tab labels are in the top bar');

  const actionsBlock = panel.slice(actionsAt, actionsAt + 1400);
  assert.ok(actionsBlock.includes('Close mixer'), 'Close mixer is in the actions zone');
  assert.ok(actionsBlock.includes('Close editor'), 'Close editor is in the actions zone');
});

test('each tab calls the existing close and open handlers', () => {
  const mixerHalf = panel.slice(panel.indexOf('ref={mixerTabRef}'), panel.indexOf('ref={editorTabRef}'));
  const editorHalf = panel.slice(panel.indexOf('ref={editorTabRef}'), panel.indexOf('</header>'));
  assert.ok(mixerHalf.includes('closeClipEditor()'), 'Mixer tab must call closeClipEditor');
  assert.ok(mixerHalf.includes('openMixer(true)'), 'Mixer tab must call openMixer(true)');
  assert.ok(editorHalf.includes('closeMixer()'), 'Clip editor tab must call closeMixer');
  assert.ok(editorHalf.includes('openClipEditor()'), 'Clip editor tab must call openClipEditor');
});

test('openMixer takes a force argument that skips only the open-state check', () => {
  assert.match(panel, /const openMixer = \(force\) => \{/);
  assert.match(panel, /if \(!force && \(libraryOpen \|\| editorOpen\)\) return;/);
});

test('the tab copies the target disabled condition and exact reason', () => {
  const tabsAt = panel.indexOf('className="studio-tabs"');
  const actionsAt = panel.indexOf('className="studio-head-actions"');
  assert.ok(tabsAt > 0 && actionsAt > tabsAt, 'the single tab strip exists');

  const strip = panel.slice(tabsAt, actionsAt).replace(/\s+/g, ' ');
  // Clip editor tab: the switch target when in the Mixer (the old Edit clips disabled/title)
  assert.match(strip, /disabled=\{\!editorOpen && \(zipRunning \|\| joinedRunning \|\| editorScopeOptions\(readyFlags\(schedState\.chunks\), editorChunkLabel\)\.length === 0 \|\| window\.matchMedia\('\(max-width: 768px\)'\)\.matches\)\}/);
  assert.match(strip, /title=\{\!editorOpen \? \(window\.matchMedia\('\(max-width: 768px\)'\)\.matches \? 'The clip editor works on desktop only \(window wider than 768px\)\.' : zipRunning \|\| joinedRunning \? 'A download is being prepared\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the clip editor to cut the audio into separate clips'\) : undefined\}/);
  // Mixer tab: the switch target when in the Clip editor
  assert.match(strip, /disabled=\{\!mixerOpen && \(playerState\.status === 'playing' \|\| editorScopes\.length === 0\)\}/);
  assert.match(strip, /title=\{\!mixerOpen \? \(playerState\.status === 'playing' \? 'Stop playback first\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the Mixer to put music under the voice'\) : undefined\}/);
});

test('the tabs are desktop only and render with no view open', () => {
  const mediaLine = css.indexOf('@media (max-width: 768px)');
  assert.ok(css.indexOf('.studio-tabs { display: none; }') > mediaLine, 'studio-tabs phone hide rule must sit inside the media block');

  // One fixed strip, rendered unconditionally in the top bar (also on the front page)
  const tabsAt = panel.indexOf('className="studio-tabs"');
  assert.ok(tabsAt > 0, 'the single tab strip exists');
  assert.equal(panel.slice(Math.max(0, tabsAt - 40), tabsAt).includes('mixerOpen || editorOpen ?'), false, 'the strip is not gated on a view being open');
  assert.equal((panel.match(/className="studio-tabs"/g) || []).length, 1, 'exactly one tab strip, not one per mode');
});

test('new tab labels present and old switch-view-btn class absent', () => {
  // The new tabs use the studio-tab class with labels "Clip editor" and "Mixer"
  assert.ok(panel.includes('Clip editor'), 'new Clip editor tab label missing');
  assert.ok(panel.includes('Mixer'), 'Mixer tab label missing');
  // The old switch buttons had class switch-view-btn - gone
  assert.equal(panel.includes('className="close-editor-btn switch-view-btn"'), false, 'old switch-view-btn class still present');
  // The old Editor card Mixer button is gone; the front-page opener is the header tab
  assert.equal(panel.includes('reader-card-edit'), false, 'the Editor card is gone');
  assert.equal(panel.includes('>Mixer</button>'), false, 'the old card Mixer button is gone');
});

test('tabs have role attributes with aria-selected bound to the mode', () => {
  assert.ok(panel.includes('role="tablist"'), 'tablist role missing');
  assert.ok(panel.includes('role="tab"'), 'tab role missing');
  assert.ok(panel.includes('aria-selected={mixerOpen}'), 'Mixer aria-selected={mixerOpen} missing');
  assert.ok(panel.includes('aria-selected={editorOpen}'), 'Clip editor aria-selected={editorOpen} missing');
});

test('the unused studioTabs helpers are not imported by the app', () => {
  assert.equal(panel.includes("from './studioTabs.js'"), false, 'the app must not import the unused studioTabs helpers');
});