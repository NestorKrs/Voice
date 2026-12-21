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
  assert.ok(actionsBlock.includes('Close tag library'), 'the Tag library Close is in the actions zone');
  assert.equal(actionsBlock.includes('Close mixer'), false, 'no Mixer Close in the actions zone');
  assert.equal(actionsBlock.includes('Close editor'), false, 'no Clip editor Close in the actions zone');
});

test('each tab calls the existing close and open handlers through switchStudio', () => {
  const mixerBlock = panel.slice(panel.indexOf('ref={mixerTabRef}'), panel.indexOf('ref={mixerTabRef}') + 900);
  const editorBlock = panel.slice(panel.indexOf('ref={editorTabRef}'), panel.indexOf('ref={editorTabRef}') + 900);
  assert.ok(mixerBlock.includes("switchStudio('mixer')"), 'Mixer tab must call switchStudio');
  assert.ok(editorBlock.includes("switchStudio('editor')"), 'Clip editor tab must call switchStudio');
  const switchStudio = panel.slice(panel.indexOf('const switchStudio ='), panel.indexOf('return (', panel.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('closeClipEditor()') && switchStudio.includes('openMixer(true)'), 'the Mixer target closes the editor and opens the Mixer');
  assert.ok(switchStudio.includes('closeMixer()') && switchStudio.includes('openClipEditor()'), 'the editor target closes the Mixer and opens the editor');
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
  const topbar = panel.slice(panel.indexOf('className="studio-tabs"'), panel.indexOf('</header>'));
  assert.equal(/disabled=\{/.test(topbar), false, 'the switcher has no disabled tabs');
  assert.ok(strip.includes('aria-selected={!mixerOpen && !editorOpen}'), 'Script is selected when neither view is open');
  assert.ok(!strip.includes('title="Back to the script"'), 'the Script tab has no title');
  assert.ok(strip.includes("switchStudio('script')"), 'the Script tab goes through switchStudio');
  const switchStudio = panel.slice(panel.indexOf('const switchStudio ='), panel.indexOf('return (', panel.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('if (mixerOpen) closeMixer();') && switchStudio.includes('if (editorOpen) closeClipEditor();'), 'the Script branch closes both modes');
  assert.ok(!strip.includes("'Open the clip editor to cut the audio into separate clips'"), 'the Clip editor open title is gone');
  assert.ok(!strip.includes("'Open the Mixer to put music under the voice'"), 'the Mixer open title is gone');
  assert.ok(strip.includes("'Wait for download'"), 'the download reason is kept');
  assert.ok(strip.includes('noReadyReason'), 'the not-ready reason is kept');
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