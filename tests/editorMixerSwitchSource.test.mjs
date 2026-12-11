import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('both tab labels are in the reader head', () => {
  // Both labels appear in the studio-tabs sections
  assert.ok(panel.includes('studio-tabs'), 'studio-tabs container missing');
  assert.ok(panel.includes('>Clips</button>') || panel.includes('>\n                            Clips\n                          </button>'), 'Clips tab label missing');
  assert.ok(panel.includes('>Mix</button>') || panel.includes('>\n                            Mix\n                          </button>'), 'Mix tab label missing');
});

test('each tab sits directly left of its Close button', () => {
  // In mixerOpen branch: Clips tab before Close mixer
  const mixerOpenStart = panel.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = panel.indexOf(') : editorOpen ? (', mixerOpenStart);
  const mixerOpenBlock = panel.slice(mixerOpenStart, mixerOpenEnd);
  const clipsInMixer = mixerOpenBlock.indexOf('Clips');
  const closeMixerInMixer = mixerOpenBlock.indexOf('aria-label="Close mixer"');
  assert.ok(clipsInMixer > 0 && clipsInMixer < closeMixerInMixer, 'Clips tab must be left of Close mixer in mixerOpen branch');

  // In editorOpen branch: Mix tab before Close editor
  const editorOpenStart = panel.indexOf('editorOpen ? (', mixerOpenEnd);
  const editorOpenEnd = panel.indexOf(') : (', editorOpenStart);
  const editorOpenBlock = panel.slice(editorOpenStart, editorOpenEnd);
  const mixInEditor = editorOpenBlock.indexOf('Mix');
  const closeEditorInEditor = editorOpenBlock.indexOf('aria-label="Close editor"');
  assert.ok(mixInEditor > 0 && mixInEditor < closeEditorInEditor, 'Mix tab must be left of Close editor in editorOpen branch');
});

test('each tab calls the existing close and open handlers', () => {
  // Clips tab in mixerOpen branch calls closeMixer(); openClipEditor()
  const mixerOpenStart = panel.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = panel.indexOf(') : editorOpen ? (', mixerOpenStart);
  const mixerOpenBlock = panel.slice(mixerOpenStart, mixerOpenEnd);
  const clipsTabIdx = mixerOpenBlock.indexOf('Clips');
  // Handler is before the label in the button element
  const clipsTabSection = mixerOpenBlock.slice(Math.max(0, clipsTabIdx - 500), clipsTabIdx + 200);
  assert.ok(clipsTabSection.includes('closeMixer()'), 'Clips tab must call closeMixer');
  assert.ok(clipsTabSection.includes('openClipEditor()'), 'Clips tab must call openClipEditor');

  // Mix tab in editorOpen branch calls closeClipEditor(); openMixer(true)
  const editorOpenStart = panel.indexOf('editorOpen ? (', mixerOpenEnd);
  const editorOpenEnd = panel.indexOf(') : (', editorOpenStart);
  const editorOpenBlock = panel.slice(editorOpenStart, editorOpenEnd);
  const mixTabIdx = editorOpenBlock.indexOf('Mix');
  const mixTabSection = editorOpenBlock.slice(Math.max(0, mixTabIdx - 500), mixTabIdx + 200);
  assert.ok(mixTabSection.includes('closeClipEditor()'), 'Mix tab must call closeClipEditor');
  assert.ok(mixTabSection.includes('openMixer(true)'), 'Mix tab must call openMixer(true)');
});

test('openMixer takes a force argument that skips only the open-state check', () => {
  assert.match(panel, /const openMixer = \(force\) => \{/);
  assert.match(panel, /if \(!force && \(libraryOpen \|\| editorOpen\)\) return;/);
});

test('the tab copies the target disabled condition and exact reason', () => {
  // Clips tab in mixerOpen branch
  const mixerOpenStart = panel.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = panel.indexOf(') : editorOpen ? (', mixerOpenStart);
  const mixerOpenBlock = panel.slice(mixerOpenStart, mixerOpenEnd);
  const clipsTabIdx = mixerOpenBlock.indexOf('Clips');
  const clipsTabSection = mixerOpenBlock.slice(Math.max(0, clipsTabIdx - 500), clipsTabIdx + 200);
  const clipsSectionNormalized = clipsTabSection.replace(/\s+/g, ' ');
  assert.match(clipsSectionNormalized, /disabled=\{zipRunning \|\| joinedRunning \|\| editorScopes\.length === 0\}/);
  assert.match(clipsSectionNormalized, /title=\{zipRunning \|\| joinedRunning \? 'A download is being prepared\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the clip editor to cut the audio into separate clips'\}/);

  // Mix tab in editorOpen branch
  const editorOpenStart = panel.indexOf('editorOpen ? (', mixerOpenEnd);
  const editorOpenEnd = panel.indexOf(') : (', editorOpenStart);
  const editorOpenBlock = panel.slice(editorOpenStart, editorOpenEnd);
  const mixTabIdx = editorOpenBlock.indexOf('Mix');
  const mixTabSection = editorOpenBlock.slice(Math.max(0, mixTabIdx - 500), mixTabIdx + 200);
  const mixSectionNormalized = mixTabSection.replace(/\s+/g, ' ');
  assert.match(mixSectionNormalized, /disabled=\{playerState\.status === 'playing' \|\| editorScopes\.length === 0\}/);
  assert.match(mixSectionNormalized, /title=\{playerState\.status === 'playing' \? 'Stop playback first\.' : editorScopes\.length === 0 \? noReadyReason : 'Open the Mixer to put music under the voice'\}/);
});

test('the tabs are desktop only and hidden from the normal reader', () => {
  const mediaLine = css.indexOf('@media (max-width: 768px)');
  assert.ok(css.indexOf('.studio-tabs { display: none; }') > mediaLine, 'studio-tabs phone hide rule must sit inside the media block');
  // Tabs only render in mixerOpen or editorOpen branches
  const mixerOpenStart = panel.indexOf('{mixerOpen ? (');
  const mixerOpenEnd = panel.indexOf(') : editorOpen ? (', mixerOpenStart);
  const mixerOpenBlock = panel.slice(mixerOpenStart, mixerOpenEnd);
  assert.ok(mixerOpenBlock.includes('studio-tabs'), 'studio-tabs only in mixerOpen branch');

  const editorOpenStart = panel.indexOf('editorOpen ? (', mixerOpenEnd);
  const editorOpenEnd = panel.indexOf(') : (', editorOpenStart);
  const editorOpenBlock = panel.slice(editorOpenStart, editorOpenEnd);
  assert.ok(editorOpenBlock.includes('studio-tabs'), 'studio-tabs only in editorOpen branch');

  // Normal reader (else branch) should not have studio-tabs
  const elseStart = editorOpenEnd;
  const elseBlock = panel.slice(elseStart, elseStart + 500);
  assert.ok(!elseBlock.includes('studio-tabs'), 'studio-tabs not in normal reader');
});

test('old switch label and class absent', () => {
  // Old switch buttons had class switch-view-btn with labels "Clip editor" and "Mixer"
  assert.equal(panel.includes('className="close-editor-btn switch-view-btn"'), false, 'old switch-view-btn class still present');
  assert.equal(panel.includes('>Clip editor</button>'), false, 'old Clip editor switch label still present');
  // The normal reader still has a "Mixer" button (line 2733) but it's not a switch-view-btn
  const mixerBtnIdx = panel.indexOf('>Mixer</button>');
  assert.ok(mixerBtnIdx > 0, 'normal reader Mixer button should remain');
  // Verify it's not the old switch-view-btn
  const switchBtnContext = panel.slice(Math.max(0, mixerBtnIdx - 200), mixerBtnIdx);
  assert.ok(!switchBtnContext.includes('switch-view-btn'), 'normal reader Mixer button must not have switch-view-btn class');
});

test('tabs have role attributes', () => {
  assert.ok(panel.includes('role="tablist"'), 'tablist role missing');
  assert.ok(panel.includes('role="tab"'), 'tab role missing');
  assert.ok(panel.includes('aria-selected={true}'), 'aria-selected={true} missing');
  assert.ok(panel.includes('aria-selected={false}'), 'aria-selected={false} missing');
});

test('tabState and studioDownload imported', () => {
  assert.ok(panel.includes("import { studioTab, tabState, studioDownload"), 'studioTabs imports missing');
});