import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

const topbar = app.slice(app.indexOf('className="topbar"'), app.indexOf('</header>'));
const mixerTabAt = topbar.indexOf('ref={mixerTabRef}');
const editorTabAt = topbar.indexOf('ref={editorTabRef}');
const mixerHalf = topbar.slice(mixerTabAt, mixerTabAt + 900);
const editorHalf = topbar.slice(editorTabAt, editorTabAt + 1200);

test('the Editor card is gone from the front page', () => {
  assert.equal(app.includes('reader-card-edit'), false, 'no reader-card-edit markup remains');
  assert.equal(css.includes('reader-card-edit'), false, 'no reader-card-edit CSS remains');
  assert.equal(app.includes('>Edit clips</button>'), false, 'the Edit clips button is gone');
  assert.equal(app.includes('<div className="card-label">Editor</div>'), false, 'the Editor card label is gone');
});

test('the download controls are one footer menu with All chunks and All joined', () => {
  const menuAt = app.indexOf('<DownloadMenu items={downloadItems} />');
  assert.ok(menuAt !== -1, 'the footer menu exists');
  assert.equal(app.includes('<div className="reader-card">'), false, 'the reader Download card is gone');
  assert.equal(css.includes('reader-card-edit'), false, 'no reader-card-edit CSS remains');
  assert.equal(app.includes('>Edit clips</button>'), false, 'the Edit clips button is gone');
  assert.equal(app.includes('<div className="card-label">Editor</div>'), false, 'the Editor card label is gone');
  const menu = app.slice(menuAt, menuAt + 400);
  assert.ok(menu.includes('downloadItems'), 'the menu is fed by the download items');
  assert.ok(app.includes("label: 'All joined'"), 'the items hold All joined');
  assert.ok(app.includes("label: 'All parts'"), 'the items hold All parts');
  assert.ok(app.includes("label: 'Current part'"), 'the items hold the current part');
});

test('the header switch renders with no view open', () => {
  assert.ok(topbar.includes('className="studio-tabs"'), 'the switch is in the top bar');
  assert.equal(topbar.slice(0, topbar.indexOf('className="studio-tabs"')).includes('mixerOpen || editorOpen ?'), false, 'the switch is not gated on mixerOpen || editorOpen');
  assert.ok(topbar.includes('aria-selected={mixerOpen}'), 'Mixer half binds aria-selected to mixerOpen');
  assert.ok(topbar.includes('aria-selected={editorOpen}'), 'Clip editor half binds aria-selected to editorOpen');
  assert.equal((app.match(/className="studio-tabs"/g) || []).length, 1, 'exactly one switch strip');
});

test('the Mixer half uses the switch handler and keeps its title', () => {
  assert.ok(mixerHalf.includes("switchStudio('mixer')"), 'the Mixer half calls switchStudio');
  assert.ok(app.includes("if (editorOpen) closeClipEditor();"), 'switching from the editor closes it first');
  assert.ok(app.includes('openMixer(true)'), 'switching opens the Mixer through openMixer');
  assert.ok(!mixerHalf.includes('disabled='), 'the switcher has no disabled halves');
  assert.ok(mixerHalf.includes("'Stop playback first'"), 'the Mixer half keeps the playing title');
  assert.ok(mixerHalf.includes('editorScopes.length === 0 ? noReadyReason'), 'the Mixer half keeps the no-ready title');
  assert.ok(!mixerHalf.includes("'Open the Mixer to put music under the voice'"), 'the Mixer open title is gone');
  assert.ok(!mixerHalf.includes("'Wait for download'"), 'the Mixer half has no download reason');
  assert.ok(!app.includes('title="Back to the script"'), 'the Script tab has no title');
});

test('the Clip editor half uses the switch handler and keeps its title', () => {
  assert.ok(editorHalf.includes("switchStudio('editor')"), 'the Clip editor half calls switchStudio');
  assert.ok(app.includes("if (mixerOpen) closeMixer();"), 'switching from the Mixer closes it first');
  assert.ok(app.includes('openClipEditor()'), 'switching opens the Clip editor through openClipEditor');
  assert.ok(!editorHalf.includes('disabled='), 'the switcher has no disabled halves');
  assert.ok(editorHalf.includes('zipRunning || joinedRunning'), 'the download reason stays on the Clip editor half');
  assert.ok(editorHalf.includes("'Desktop only'"), 'the Clip editor half keeps the phone reason');
  assert.ok(editorHalf.includes("'Wait for download'"), 'the Clip editor half keeps the download reason');
  assert.ok(!editorHalf.includes("'Open the clip editor to cut the audio into separate clips'"), 'the Clip editor open title is gone');
  assert.ok(!app.includes('title="Back to the script"'), 'the Script tab has no title');
});

test('clicking either half with the Tag library open closes it first', () => {
  assert.ok(mixerHalf.includes("switchStudio('mixer')"), 'the Mixer half goes through switchStudio');
  const switchStudio = app.slice(app.indexOf('const switchStudio ='), app.indexOf('return (', app.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('if (libraryOpen) setLibraryOpen(false);'), 'switchStudio closes the library before opening');
  const openEditor = app.slice(app.indexOf('const openClipEditor = () => {'), app.indexOf('const loadMixerVoice ='));
  assert.ok(openEditor.includes('if (libraryOpen) setLibraryOpen(false)'), 'openClipEditor closes the library before opening');
});

test('focus return targets the matching switch half', () => {
  assert.ok(app.includes('editorOpenerRef.current = editorTabRef.current'), 'openClipEditor records the Clip editor half');
  assert.ok(app.includes('mixerOpenerRef.current = mixerTabRef.current'), 'openMixer records the Mixer half');
  assert.ok(app.includes('ref={mixerTabRef}'), 'the Mixer half carries mixerTabRef');
  assert.ok(app.includes('ref={editorTabRef}'), 'the Clip editor half carries editorTabRef');
  const closeMixer = app.slice(app.indexOf('const closeMixer = () => {'), app.indexOf('const saveClipFile ='));
  assert.ok(closeMixer.includes('focusIfConnected(mixerOpenerRef.current)'), 'closing the Mixer refocuses its switch half');
  assert.ok(!app.includes('closeClipEditor(); focusIfConnected(editorOpenerRef.current)'), 'the mode Close that refocused the editor is gone');
  assert.ok(app.includes('if (mixerOpen) closeMixer();') && app.includes('if (editorOpen) closeClipEditor();'), 'the Script branch closes both modes');
  assert.ok(app.includes("switchStudio('script')"), 'the Script tab calls switchStudio');
  assert.ok(app.indexOf('const mixerTabRef = useRef(null);') < app.indexOf('const openMixer ='), 'mixerTabRef is declared above openMixer');
  assert.ok(app.indexOf('const editorTabRef = useRef(null);') < app.indexOf('const openClipEditor ='), 'editorTabRef is declared above openClipEditor');
});

test('the phone layout still hides the switch and has no Editor card rule', () => {
  const phone = css.slice(css.indexOf('@media (max-width: 768px)'));
  assert.ok(phone.includes('.studio-tabs { display: none; }'), 'the phone block still hides the switch');
  assert.equal(phone.includes('reader-card-edit'), false, 'the phone block has no Editor card rule left');
});
