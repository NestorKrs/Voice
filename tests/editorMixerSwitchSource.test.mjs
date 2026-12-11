import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('both tab labels are in the reader head', () => {
  // Both labels appear in the studio-tabs sections
  assert.ok(panel.includes('studio-tabs'), 'studio-tabs container missing');
  assert.ok(panel.includes('>Clip editor</button>') || panel.includes('>\n                            Clip editor\n                          </button>'), 'Clip editor tab label missing');
  assert.ok(panel.includes('>Mixer</button>') || panel.includes('>\n                            Mixer\n                          </button>'), 'Mixer tab label missing');
});

test('each tab sits directly left of its Close button', () => {
  // One fixed strip: both tabs in the centre column, the mode Close in the actions zone to its right
  const tabsAt = panel.indexOf('className="studio-tabs"');
  const actionsAt = panel.indexOf('className="studio-head-actions"');
  assert.ok(tabsAt > 0 && actionsAt > tabsAt, 'the single tab strip sits left of the actions zone');

  const tabsBlock = panel.slice(tabsAt, actionsAt);
  assert.ok(tabsBlock.includes('Clip editor') && tabsBlock.includes('Mixer'), 'both tab labels are in the single strip');

  const actionsBlock = panel.slice(actionsAt, actionsAt + 1400);
  assert.ok(actionsBlock.includes('Close mixer'), 'Close mixer is in the actions zone');
  assert.ok(actionsBlock.includes('Close editor'), 'Close editor is in the actions zone');
});

test('each tab calls the existing close and open handlers', () => {
  // Clips tab in mixerOpen branch calls closeMixer(); openClipEditor()
  const mixerOpenStart = panel.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = panel.indexOf(') : editorOpen ? (', mixerOpenStart);
  const mixerOpenBlock = panel.slice(mixerOpenStart, mixerOpenEnd);
  const clipsTabIdx = mixerOpenBlock.indexOf('Clip editor');
  // Handler is before the label in the button element
  const clipsTabSection = mixerOpenBlock.slice(Math.max(0, clipsTabIdx - 500), clipsTabIdx + 200);
  assert.ok(clipsTabSection.includes('closeMixer()'), 'Clip editor tab must call closeMixer');
  assert.ok(clipsTabSection.includes('openClipEditor()'), 'Clip editor tab must call openClipEditor');

  // Mixer tab in editorOpen branch calls closeClipEditor(); openMixer(true)
  const editorOpenStart = panel.indexOf('editorOpen ? (', mixerOpenEnd);
  const editorOpenEnd = panel.indexOf(') : (', editorOpenStart);
  const editorOpenBlock = panel.slice(editorOpenStart, editorOpenEnd);
  const mixTabIdx = editorOpenBlock.indexOf('Mixer');
  const mixTabSection = editorOpenBlock.slice(Math.max(0, mixTabIdx - 500), mixTabIdx + 200);
  assert.ok(mixTabSection.includes('closeClipEditor()'), 'Mixer tab must call closeClipEditor');
  assert.ok(mixTabSection.includes('openMixer(true)'), 'Mixer tab must call openMixer(true)');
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
  // Clip editor tab: the switch target when in the Mixer
  assert.match(strip, /disabled=\{\!editorOpen && \(zipRunning \|\| joinedRunning \|\| editorScopes\.length === 0\)\}/);
  assert.match(strip, /title=\{\!editorOpen \? \(zipRunning \|\| joinedRunning \? 'A download is being prepared\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the clip editor to cut the audio into separate clips'\) : undefined\}/);
  // Mixer tab: the switch target when in the Clip editor
  assert.match(strip, /disabled=\{\!mixerOpen && \(playerState\.status === 'playing' \|\| editorScopes\.length === 0\)\}/);
  assert.match(strip, /title=\{\!mixerOpen \? \(playerState\.status === 'playing' \? 'Stop playback first\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the Mixer to put music under the voice'\) : undefined\}/);
});

test('the tabs are desktop only and hidden from the normal reader', () => {
  const mediaLine = css.indexOf('@media (max-width: 768px)');
  assert.ok(css.indexOf('.studio-tabs { display: none; }') > mediaLine, 'studio-tabs phone hide rule must sit inside the media block');

  // One fixed strip, rendered only in a studio mode (mixerOpen || editorOpen), not per-mode
  assert.ok(panel.includes('{mixerOpen || editorOpen ? ('), 'the single strip is conditioned on mixerOpen || editorOpen');
  assert.equal((panel.match(/className="studio-tabs"/g) || []).length, 1, 'exactly one tab strip, not one per mode');

  // Normal reader (the final else fragment) has no tab strip
  const elseAt = panel.indexOf(') : (\n                      <></>\n                    )');
  assert.ok(elseAt > 0, 'the normal reader else branch exists');
  assert.ok(!panel.slice(elseAt).includes('className="studio-tabs"'), 'the normal reader has no tab strip');
});

test('new tab labels present and old switch-view-btn class absent', () => {
  // The new tabs use the studio-tab class with labels "Clip editor" and "Mixer"
  assert.ok(panel.includes('Clip editor'), 'new Clip editor tab label missing');
  assert.ok(panel.includes('Mixer'), 'Mixer tab label missing');
  // The old switch buttons had class switch-view-btn - gone
  assert.equal(panel.includes('className="close-editor-btn switch-view-btn"'), false, 'old switch-view-btn class still present');
  // The normal reader still has a "Mixer" button (line 2733) but it's not a switch-view-btn
  const mixerBtnIdx = panel.indexOf('>Mixer</button>');
  assert.ok(mixerBtnIdx > 0, 'normal reader Mixer button should remain');
  // Verify it's not the old switch-view-btn
  const switchBtnContext = panel.slice(Math.max(0, mixerBtnIdx - 200), mixerBtnIdx);
  assert.ok(!switchBtnContext.includes('switch-view-btn'), 'normal reader Mixer button must not have switch-view-btn class');
});

test('tabs have role attributes with aria-selected bound to the mode', () => {
  assert.ok(panel.includes('role="tablist"'), 'tablist role missing');
  assert.ok(panel.includes('role="tab"'), 'tab role missing');
  assert.ok(panel.includes('aria-selected={mixerOpen}'), 'Mixer aria-selected={mixerOpen} missing');
  assert.ok(panel.includes('aria-selected={editorOpen}'), 'Clip editor aria-selected={editorOpen} missing');
});

test('tabState and studioDownload imported', () => {
  assert.ok(panel.includes("import { studioTab, tabState, studioDownload"), 'studioTabs imports missing');
});