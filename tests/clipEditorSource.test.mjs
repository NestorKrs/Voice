import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const seekBarSource = readFileSync(new URL('../src/PlayerSeekBar.jsx', import.meta.url), 'utf8');
const playerBarSource = readFileSync(new URL('../src/PlayerBar.jsx', import.meta.url), 'utf8');
const drawSource = readFileSync(new URL('../src/clipDraw.js', import.meta.url), 'utf8');
const displaySource = readFileSync(new URL('../src/DisplayControls.jsx', import.meta.url), 'utf8');
const textIconRowSource = readFileSync(new URL('../src/TextIconRow.jsx', import.meta.url), 'utf8');

test('ClipEditor source has the required declaration, imports and visible strings', () => {
  assert.ok(source.includes('export default function ClipEditor'));
  assert.ok(source.includes("from './waveformPeaks.js'"));
  assert.ok(source.includes("from './clipCuts.js'"));
  assert.ok(source.includes('Decoding audio...'));
  assert.ok(source.includes('No ready chunks to edit yet.'));
});

test('ClipEditor source uses no storage or network calls', () => {
  assert.ok(!source.includes('getItem('));
  assert.ok(!source.includes('setItem('));
  assert.ok(!source.includes('fetch('));
});

test('ClipEditor source wires zoom and scroll from clipView', () => {
  assert.ok(source.includes("from './clipView.js'"));
  assert.ok(source.includes('passive: false'));
  assert.ok(source.includes('wheelFactor(event.deltaY)'), 'wheel zoom still wired from clipView');
});

test('the reader panel head has no mode close button, only the Tag library Close', () => {
  assert.ok(!appSource.includes("'Close editor'"), 'the Clip editor Close label must be gone from App.jsx');
  assert.ok(!appSource.includes("'Close mixer'"), 'the Mixer Close label must be gone from App.jsx');
  assert.ok(!appSource.includes("aria-label={mixerOpen ? 'Close mixer' : 'Close editor'}"), 'the mode-dependent Close aria-label must be gone');
  assert.ok(appSource.includes('className="close-editor-btn"'));
  assert.ok(appSource.includes('aria-label="Close tag library"'), 'the Tag library Close remains');
  assert.ok(!appSource.includes('className="close-btn reader-close-editor"'));
  assert.ok(!/>Close editor<\/button>/.test(appSource), 'no hardcoded Close editor label');
  assert.ok(!source.includes('Close editor'));
});

test('the timer sits above the waveform and the tools are in the head', () => {
  const timeRow = source.indexOf('className="clip-time-row"');
  const wave = source.indexOf('className={`clip-wave');
  const head = source.indexOf('<div className="studio-head-group">');
  const loop = source.indexOf('aria-label="Loop clips"', head);
  assert.ok(timeRow > -1 && wave > -1 && head > -1 && loop > head);
  assert.ok(timeRow < wave, 'the timer row is above the waveform');
  assert.ok(loop < wave, 'the tools are above the waveform');
  assert.ok(!source.includes('clip-transport'), 'the empty transport row is gone');
  assert.ok(!source.includes('transport-center'), 'no portalled transport centre below the lane');
  assert.ok(!source.includes('transport-right'), 'no portalled volume below the lane');
  assert.ok(!source.includes('clip-volume-slot'), 'the volume slot below the lane is gone');
  assert.ok(!source.includes('clip-count'), 'the separate clip-count text is gone');
  assert.ok(source.includes('ref={timeRef}'), 'the timer is painted through a ref, not React text');
  assert.ok(source.includes('timeRef.current.textContent = formatTime(position, displayRate)'), 'the timer text is written from the live position');
  assert.ok(!source.includes('<span className="clip-time">{formatTime(playPos, displayRate)}'), 'no React-driven timer text');
});

test('ClipEditor wires playback, Space and the playhead without storage', () => {
  assert.ok(source.includes("from './clipPlayer.js'"));
  assert.ok(source.includes('requestAnimationFrame'));
  assert.ok(source.includes('Space'));
  assert.ok(source.includes('Audio playback is not available: '));
  assert.ok(!source.includes('getItem('));
  assert.ok(!source.includes('setItem('));
});

test('ClipEditor imports cut and snap modules and exposes marker controls', () => {
  assert.ok(source.includes("from './clipCuts.js'"));
  assert.ok(source.includes("from './clipSnap.js'"));
  assert.ok(source.includes('KeyM'));
  assert.ok(source.includes('aria-pressed'));
  assert.ok(source.includes("event.code === 'KeyZ' && event.ctrlKey"), 'undo/redo remain via the keyboard (Ctrl+Z / Ctrl+Shift+Z)');
  assert.ok(drawSource.includes('EDITOR_COLORS.marker'), 'marker colour moved to editorColors.js');
  assert.ok(source.includes("from './clipDraw.js'"));
});

test('ClipEditor and App wire saved cut markers', () => {
  assert.ok(source.includes("from './clipMarkerStore.js'"));
  assert.ok(source.includes('Cannot save cut markers: browser storage is not available.'));
  assert.ok(source.includes('Cannot save cut markers: browser storage is full or blocked.'));
  assert.ok(appSource.includes('audioKeyFrom'));
  assert.ok(appSource.includes('audioKey={editorAudioKey}'));
});

test('ClipEditor snaps to quiet spots while Shift is held', () => {
  assert.ok(source.includes("from './clipSnap.js'"));
  assert.ok(source.includes('snapToQuiet'));
  assert.ok(source.includes('shiftKey'));
});

test('ClipEditor wires clip names and per-clip play', () => {
  assert.ok(source.includes("from './clipNames.js'"));
  assert.ok(source.includes("from './clipSlices.js'"));
  assert.ok(source.includes('aria-label="Clip name"'));
  assert.ok(source.includes('applyCuts'));
  assert.equal(/setCuts\((addMarker|moveMarker|deleteMarker|nudgeMarker|undo|redo)\(/.test(source), false);
});

test('ClipEditor has no shortcut hint footer or restore note', () => {
  assert.ok(!source.includes('clip-hints'));
  assert.ok(!source.includes('clip-hint'));
  assert.ok(!source.includes('Press ? for all shortcuts.'));
  assert.ok(!source.includes('clip-restore'));
  assert.ok(!source.includes('restoreNote'));
});

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('App.css has the editor width override and centred transport', () => {
  assert.ok(css.includes('.app.editor-mode .columns { grid-template-columns: var(--script-w) 12px var(--editor-w); }'));
  assert.ok(css.includes('.app.editor-mode .columns.editor-first { grid-template-columns: var(--editor-w) 12px var(--script-w); }'));
  assert.ok(!css.includes('rgba(255, 111, 111, 0.10)'));
  assert.ok(!css.includes('.clip-hint'));
  assert.ok(css.includes('.clip-transport { display: flex; align-items: center; gap: 8px; padding: 4px 0; }'));
  assert.ok(!css.includes('--editor-control-width'));
  assert.ok(css.includes('.drawer .close-btn') && !css.includes('.reader-close-editor'));
  assert.ok(css.includes('.clip-list { display: flex; flex-direction: column; gap: 8px; flex: 1 1 auto; min-height: 72px; overflow-y: auto;'));
  assert.ok(!css.includes('max-height: 430px'));
});

test('ClipEditor wires the clip export controls', () => {
  assert.ok(source.includes("from './clipExport.js'"));
  assert.ok(source.includes('>Download</button>'));
  assert.ok(!source.includes('Download all'), 'the Download all button is gone; Select all covers it');
  assert.ok(!source.includes('Download selected'), 'the button was renamed to Download');
  assert.ok(!source.includes('Download CSV'), 'the standalone CSV button is gone; the cut list ships inside both ZIPs');
  assert.ok(!source.includes('Download all clips (ZIP)'));
  assert.ok(!source.includes('Download cut list (CSV)'));
  assert.ok(source.includes('Add at least one cut first'));
  assert.ok(source.includes('Export is not available'));
});

test('export click handlers call save before any await', () => {
  for (const name of ['downloadClip', 'exportZip']) {
    const start = source.indexOf('const ' + name + ' =');
    const save = source.indexOf('clipExportDeps.save(', start);
    assert.ok(save > start, name + ' calls save');
    assert.ok(!source.slice(start, save).includes('await'), name + ' has no await before save');
  }
  assert.ok(!source.includes('const exportCsv ='), 'the standalone CSV handler is gone');
});

test('editor body ends at the clip list and now row', () => {
  const list = source.indexOf('className="clip-list"');
  const exp = source.indexOf('className="clip-export"');
  const now = source.indexOf('className="clip-now"');
  assert.ok(list > -1 && now > -1);
  assert.equal(exp, -1, 'the old export row is gone');
  assert.ok(list < now, 'clip-list is before clip-now');
});

test('clip-now is the last clip-* className in the file', () => {
  const matches = [...source.matchAll(/className="clip-/g)];
  assert.ok(matches.length > 0);
  const last = matches[matches.length - 1];
  const tail = source.slice(last.index);
  assert.ok(tail.startsWith('className="clip-now"'), 'the last clip-* className is clip-now');
});

test('ClipEditor has a draggable ruler and keeps Home without a go-to-start icon', () => {
  assert.ok(source.includes('clip-ruler'));
  assert.ok(!source.includes('Go to start (Home)'));
  assert.ok(source.includes("event.code === 'Home'"));
  assert.ok(source.includes('goToStart()'));
  assert.ok(source.includes('stopPropagation'));
  assert.ok(source.includes('setPointerCapture'));
});

test('ClipEditor wires the loop toggle and looping rows', () => {
  assert.ok(source.includes('setLoop'));
  assert.ok(source.includes('Loop clips'));
  assert.ok(source.includes('aria-pressed={loopOn}'));
  assert.ok(source.includes('{ loop: loopOnRef.current }'));
  assert.ok(source.includes('looping'));
});

test('ClipEditor has per-clip selection toggles and no old fade UI', () => {
  assert.ok(!source.includes('aria-label="Apply fades to"'));
  assert.ok(!source.includes('fadeClips'));
  assert.ok(!source.includes('fadeScope'));
  assert.ok(!source.includes('fadeOn'));
  assert.ok(source.includes('No clips selected'));
  assert.ok(source.includes('Selected: '), 'the select row shows n/N as plain dim text');
  assert.ok(source.includes('>Select all<'), 'the Select all label sits in front of the toggle');
  assert.ok(source.includes('clip-select'));
  assert.ok(source.includes("aria-label={'Select clip '"));
  assert.ok(source.includes('aria-label="Select all clips"'));
  assert.ok(source.includes('className="clip-select-all"'));
});

test('ClipEditor maps each clip to its own spoken text', () => {
  assert.ok(source.includes("from './clipText.js'"));
  assert.ok(source.includes("from './silenceMap.js'"));
  assert.ok(source.includes("from './alignMap.js'"));
  assert.ok(source.includes("from './highlight.js'"));
  assert.ok(source.includes('createClipTextMapper'));
  assert.ok(source.includes('textForRange'));
  assert.ok(source.includes('estimated: no clear pause found at the cut'));
  // The editor passes window.localStorage to an injected store, so the text
  // feature must not add direct storage reads or writes of its own.
  assert.ok(!source.includes('setItem('));
  assert.ok(!source.includes('getItem('));
});

test('ClipEditor names exported files from the clip text', () => {
  assert.ok(source.includes('clipTextList'));
  assert.ok(source.includes('texts: clipTextList'));
  assert.ok(source.includes('Download clip'));
});

test('Narrate is disabled while the clip editor is open', () => {
  assert.ok(appSource.includes('const canStart = !editorOpen &&'));
  assert.ok(appSource.includes('Close the clip editor before starting to read.'));
  assert.ok(playerBarSource.includes('disabled={!canStart}'), 'the player bar Narrate button keeps the disabled rule');
});

test('clip rows reorder visually by grip drag without changing cuts or exports', () => {
  assert.ok(source.includes("from './clipOrder.js'"));
  assert.ok(source.includes('reorderIds('));
  assert.ok(source.includes('className="clip-grip"'));
  assert.ok(source.includes('data-index={segment.index}'));
  assert.ok(source.includes('? shownSegments.map((segment) =>'));
  assert.ok(source.includes('segments: cutsRef.current ? segments(cutsRef.current) : []'));
});

test('the editor reports the playing clip text range to the Text panel', () => {
  assert.ok(source.includes('onClipView = null'));
  assert.ok(source.includes('onClipView(hasCut && playing'));
  assert.ok(appSource.includes('onClipView={setClipView}'));
  assert.ok(appSource.includes('staticRange={editorOpen && clipView'));
  assert.ok(appSource.includes('setClipView(null)'));
});

test('the highlight is rounded across line breaks and the grip is styled', () => {
  assert.ok(css.includes('-webkit-box-decoration-break: clone; box-decoration-break: clone;'));
  assert.ok(css.includes('.clip-grip { cursor: grab; touch-action: none;'));
});

test('marker selection and delete are wired', () => {
  assert.ok(source.includes('nearestMarkerIndex'));
  assert.ok(source.includes('deleteMarker(state, index)'));
  assert.ok(source.includes('aria-label="Delete cut"'));
  assert.ok(source.includes("event.code === 'Delete'"));
  assert.ok(source.includes('setSelectedMarker(index)'));
  assert.ok(source.includes('selectedMarker !== null'));
  assert.ok(source.includes("'No cut selected'"));
  assert.ok(source.includes('setSelectedMarker(null)'));
  assert.ok(source.includes('}, [playStatus, playPos, rate, selectedMarker]);'));
});

test('restore realigns fades and the fade drag read is safe', () => {
  const restoreStart = source.indexOf('const next = audio ? fullView');
  const restoreEnd = source.indexOf('\n  useEffect(() => {', restoreStart);
  const restore = source.slice(restoreStart, restoreEnd);
  assert.ok(restore.includes('realignFades(audioFades, [], fresh.markers, audio.samples.length)'), 'restore realigns fades');
  assert.ok(restore.includes('fadesRef.current = nextFades') && restore.includes('setFades(nextFades)'), 'restore keeps fadesRef in sync');
  assert.ok(source.includes('fadesRef.current = next;'), 'the drag writes the latest fades to the ref');
  assert.ok(source.includes("requestFrame('fade'"), 'the drag applies the fades in one animation frame');
  assert.ok(source.includes('setFades(fadesRef.current);'), 'the frame reads the latest fades from the ref');
  assert.ok(source.includes('const base = fadesRef.current[drag.index] || { inN: 0, outN: 0 };'));
  assert.ok(!source.includes('next[drag.index].inN'), 'the unguarded fade read is gone');
});

test('select dot has no transition and stays teal when hovered while selected', () => {
  const selectAt = css.indexOf('.clip-select {');
  const selectLine = css.slice(selectAt, css.indexOf('\n', selectAt));
  assert.ok(selectLine.includes('transition: none;'), 'the dot button has no transition');
  assert.ok(!selectLine.includes('transition: background var(--ease)'), 'the old transition is gone');
  const selectedHover = '.clip-select.selected:hover:not(:disabled), .clip-select.selected:active:not(:disabled) { background: var(--accent-fill); border-color: var(--accent); }';
  const plainHover = '.clip-select:hover:not(:disabled):not(.selected) { border-color: var(--accent-hover); background: transparent; }';
  assert.ok(css.includes(selectedHover), 'selected hover and active stay accent-filled');
  assert.ok(css.includes(plainHover), 'unselected hover uses the accent hover colour');
  assert.equal(css.split('.clip-select.selected:hover:not(:disabled)').length - 1, 1, 'selected hover appears once');
  assert.equal(css.split('.clip-select.selected:active:not(:disabled)').length - 1, 1, 'selected active appears once');
  assert.equal(css.split('.clip-select:hover:not(:disabled):not(.selected)').length - 1, 1, 'unselected hover appears once');
});

test('the clip list follows the cut preview during a marker drag', () => {
  assert.ok(source.includes('const [previewCuts, setPreviewCuts]'));
  assert.ok(source.includes('const displayCuts = previewCuts'));
  assert.ok(source.includes('markerPreviewRef.current = { index: markerDrag.index, sample: at }'), 'the drag keeps the latest preview in a ref');
  assert.ok(source.includes("requestFrame('marker'"), 'the drag applies the preview in one animation frame');
  assert.ok(source.includes('setPreviewCuts(moveMarker(cutsRef.current, preview.index, preview.sample))'), 'the frame applies the latest preview');
  assert.ok(source.includes('segments(displayCuts)'));
  assert.ok(source.includes('setPreviewCuts(null)'));
});

test('the typed cut time controls are gone from the editor', () => {
  assert.ok(!source.includes("from './clipTime.js'"));
  assert.ok(!source.includes('clip-cut-at'));
  assert.ok(!source.includes('aria-label="Cut at time"'));
  assert.ok(!source.includes('aria-label="Marker time"'));
  assert.ok(!source.includes('parseTime'));
  assert.ok(!source.includes('clip-time-msg'));
  assert.ok(!source.includes('setTimeMsg'));
  assert.ok(!css.includes('.clip-tools .clip-time-input'));
});

test('ClipEditor strips directives for the spoken text', () => {
  const src = readFileSync(new URL('../src/ClipEditor.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('stripDirectives'), 'missing stripDirectives');
  assert.ok(src.includes('spokenTexts'), 'missing spokenTexts');
});

test('ClipEditor has no speed slider and applies volume from App', () => {
  assert.ok(!source.includes('Playback speed'), 'the speed slider is gone from the editor');
  assert.ok(!source.includes('speedSlot'), 'no portal slot remains');
  assert.ok(!source.includes('volumeControl'), 'the volume control stays in the bottom bar, not portalled below the lane');
  assert.ok(source.includes('setRate('), 'the clip player still follows the shared rate');
  assert.ok(source.includes('setVolume('), 'missing setVolume(');
});

test('ClipEditor no longer keeps its own speed and volume local state', () => {
  assert.ok(!source.includes('setSpeed'), 'old setSpeed state setter still present');
  assert.ok(!source.includes('const [volume, setVolume]'), 'old volume state still present');
  assert.ok(!source.includes('const [speed, setSpeed]'), 'old speed state still present');
});

test('the bottom bar owns the only speed slider', () => {
  assert.ok(playerBarSource.includes('aria-label="Playback speed"'), 'the bottom bar keeps its slider');
  assert.ok(playerBarSource.includes('handleSpeedChange(RATES['), 'it uses the App handler');
  assert.ok(!appSource.includes('speedControl'), 'the shared element is gone');
  assert.ok(appSource.includes('const volumeControl ='), 'the shared volume element is defined in App');
  const clipEditorTag = appSource.slice(appSource.indexOf('<ClipEditor'), appSource.indexOf('/>', appSource.indexOf('<ClipEditor')) + 2);
  assert.ok(!clipEditorTag.includes('volumeControl='), 'volume is not portalled into the editor any more');
  assert.ok(playerBarSource.includes('{volumeControl}'), 'the bottom bar renders the volume control in every mode');
  assert.ok(appSource.includes('speed={playerState.rate}'), 'the clip player still follows the shared rate');
});

test('the editor has no speed slider styles', () => {
  assert.ok(css.includes('.playerbar input[aria-label="Playback speed"] { width: 80px; }'));
  assert.ok(!css.includes('.rate-control'));
  assert.ok(!css.includes('.clip-speed-slot'));
  assert.ok(!css.includes('.clip-transport input[aria-label="Playback speed"]'));
});

test('the editor highlight needs a cut and a playing or paused player', () => {
  assert.ok(source.includes('cuts.markers.length > 0'), 'missing cut-count check');
  assert.ok(source.includes("playStatus === 'playing'"), 'missing playing status check');
  assert.ok(source.includes('hasCut && playing'), 'missing combined guard');
  assert.ok(!source.includes('onClipView(viewChunkText ?'), 'old unconditional highlight call still present');
});

test('the editor head exports and the old fade UI are gone', () => {
  for (const s of ['createPortal', 'headSlot', '>Download</button>', 'clip-select', 'Selected: ']) {
    assert.ok(source.includes(s), 'ClipEditor.jsx must contain ' + s);
  }
  for (const s of ['Download all', 'Download selected', 'fadeScope', 'fadeOn', 'Apply fades to', 'Download CSV', 'exportCsv']) {
    assert.ok(!source.includes(s), 'ClipEditor.jsx must not contain ' + s);
  }
  assert.ok(!appSource.includes("'Close editor'"), 'the mode Close label is gone from App.jsx');
  assert.ok(!appSource.includes("aria-label={mixerOpen ? 'Close mixer' : 'Close editor'}"), 'the mode-dependent Close aria-label is gone');
  assert.ok(appSource.includes('aria-label="Close tag library"'), 'the Tag library Close remains');
  assert.ok(appSource.includes('className="reader-head-slot"'));
  assert.ok(appSource.includes('headSlot={headSlot}'));
});

test('the clip row puts download after the name, ends with the select dot and uses a subtle drag highlight', () => {
  const name = source.indexOf('aria-label="Clip name"');
  const download = source.indexOf("aria-label={'Download clip '", name);
  const times = source.indexOf('{formatTime(segment.start, rate)} - ', download);
  const duration = source.indexOf('{((segment.end - segment.start) / rate).toFixed(3)} s', times);
  const select = source.indexOf("className={'clip-select'", duration);
  assert.ok(name > -1 && download > name && times > download && duration > times && select > duration, 'download follows the name and the select control is last');
  assert.ok(source.includes('clip-select-dot'));
  assert.ok(!source.includes('✓'));
  assert.ok(css.includes('.clip-row.selected { background: color-mix(in srgb, var(--accent, #4fa9a2) 8%, transparent); box-shadow: inset 2px 0 0 var(--accent, #4fa9a2); }'), 'the selected row has the 2px left bar and the 8% wash, no outline');
  const dragAt = css.indexOf('.clip-row.reordering {');
  const dragRule = css.slice(dragAt, css.indexOf('\n', dragAt));
  assert.ok(!dragRule.includes('opacity'), 'the dragged row is no longer dimmed');
  assert.ok(css.includes('.clip-row.reordering { background: color-mix(in srgb, var(--accent, #4fa9a2) 30%, transparent); box-shadow: inset 3px 0 0 var(--accent, #4fa9a2); border-radius: 10px; }'), 'the dragged row is the 30% wash with a 3px left bar and 10px radius');
  assert.ok(css.includes('.clip-row.drop-target:not(.selected) { background: color-mix(in srgb, var(--accent, #4fa9a2) 20%, transparent); border-radius: 10px; }'), 'the drop target is the 20% wash with 10px radius');
  assert.ok(!css.includes('--clip-row-hl'), 'the old highlight variable is gone');
  assert.ok(!css.includes('.clip-row.reordering, .clip-row.drop-target:not(.selected) { background: var(--accent);'), 'the solid accent fill is gone');
  assert.ok(!css.includes('.clip-row.reordering { background: var(--accent-fill);'), 'the old faded-teal rule is gone');
  assert.ok(!css.includes('inset 0 2px 0 var(--accent)'), 'the teal drop line is gone');
  assert.ok(css.includes('.clip-select-all .switch'), 'Select all uses the app switch design');
  assert.ok(css.includes('.clip-row { display: grid; grid-template-columns: auto auto minmax(180px, min(420px, 40%, calc(100% - 465.188px))) minmax(0, 1fr) 28px'), 'the name column is 40% capped by the available width and the download icon is a fixed column');
});

test('clip editor wires per-clip fade handles and exports their fades', () => {
  assert.ok(source.includes("from './clipFades.js'"), 'ClipEditor.jsx imports the fade helpers');
  for (const s of ['clip-fadelane', 'realignFades(', 'setFade(', 'toExportFades(', 'only: [']) {
    assert.ok(source.includes(s), 'ClipEditor.jsx must contain ' + s);
  }
  assert.ok(!source.includes('fadeScope'), 'the old fade scope picker is gone');
});

test('fade handles split into upper in and lower out sub-lanes', () => {
  const inLane = source.indexOf('className="clip-fadelane-in"');
  const outLane = source.indexOf('className="clip-fadelane-out"');
  assert.ok(inLane > -1 && outLane > inLane, 'both sub-lanes render, in first');
  const inMap = source.indexOf('{row.inHandle}{row.inLabel}', inLane);
  const outMap = source.indexOf('{row.outHandle}{row.outLabel}', outLane);
  assert.ok(inMap > inLane && inMap < outLane && outMap > outLane, 'in handles render in the first sub-lane and out handles in the second');
  const inHelper = source.indexOf('inHandle: xi >= 0');
  const outHelper = source.indexOf('outHandle: xo >= 0');
  const inDrag = source.indexOf("beginFadeDrag(event, i, 'in',", inHelper);
  const outDrag = source.indexOf("beginFadeDrag(event, i, 'out',", outHelper);
  assert.ok(inHelper > -1 && outHelper > inHelper && inDrag > inHelper && inDrag < outHelper && outDrag > outHelper, 'the in handle keeps the in drag and the out handle keeps the out drag');
  assert.ok(css.includes('.clip-fadelane-in, .clip-fadelane-out { position: absolute;'));
  assert.ok(css.includes('.clip-fadelane-in { top: 0; }'));
  assert.ok(css.includes('.clip-fadelane-out { top: 20px; }'));
  assert.ok(css.includes('.clip-fadelane { position: absolute; left: 0; right: 0; top: 20px; height: 40px;'));
  assert.ok(css.includes('.clip-wave { position: relative; width: 100%; height: 140px;'));
  assert.ok(css.includes('.clip-fade-handle:hover, .clip-fade-handle:active { z-index: 5; }'));
});

test('the reader head right-aligns the export buttons and highlights only Close', () => {
  assert.ok(css.includes('.reader-head-slot { display: inline-flex; align-items: center; justify-content: flex-end;'), 'the export slot is right-aligned next to Close');
  assert.ok(css.includes('.close-editor-btn:hover:not(:disabled) { background: var(--bg-hover); color: var(--text); border-color: var(--line-strong); }'), 'only Close gets the neutral hover highlight');
  assert.ok(appSource.includes('className="close-editor-btn"'), 'the Tag library Close carries that class');
  assert.ok(!appSource.includes('mixerOpen ? closeMixer'), 'no mode Close binds closeMixer');
  const switchStudio = appSource.slice(appSource.indexOf('const switchStudio ='), appSource.indexOf('return (', appSource.indexOf('const switchStudio =')));
  assert.ok(switchStudio.includes('if (mixerOpen) closeMixer();') && switchStudio.includes('if (editorOpen) closeClipEditor();'), 'the Script branch closes both modes');
});

test('the editor highlight uses mapper ranges and follows the live preview', () => {
  assert.ok(source.includes('rangeForPosition('), 'the editor asks the mapper for an exact range');
  assert.ok(!source.includes('viewChunkText.indexOf('), 'the string-search fallback is gone');
  assert.ok(source.includes('hasViewRange'), 'no range means no highlight, not the whole chunk');
  assert.ok(source.includes('cuts, displayCuts, nowClipIndex'), 'the highlight effect follows the preview and the playing clip');
  assert.ok(appSource.includes("mode={editorOpen && (clipView || editorTextIndex !== null) ? 'none' : settings.highlightMode}"), 'the editor chunk scope turns off the main player highlight');
});

test('the reader head carries the mode edit-title and keeps the library head', () => {
  assert.ok(appSource.includes('className="edit-title">{editorOpen ? \'Clip editor\' : \'Mixer\'}'), 'the clip editor mode carries the edit-title');
  assert.equal(appSource.includes('editor-subtitle'), false, 'the Tag Library subtitle markup is gone');
  assert.equal(appSource.includes('editor-subtitle">Script</span>'), false, 'no Script subtitle in the head');
  assert.ok(appSource.includes('className="reader-head-titles"'));
  assert.ok(appSource.includes('<div className="reader-head-line">'));
  assert.ok(!appSource.includes('editor-head-title'), 'the old centred head title is gone');
  assert.ok(!source.includes('className="panel-title">Clip editor'), 'the editor no longer owns a head title');
  assert.equal(css.includes('.editor-subtitle { margin: 2px 0 0; font-size: 10px; line-height: 1.2; color: var(--muted);'), false, 'the editor-subtitle CSS rule is gone');
  assert.ok(!css.includes('.editor-subtitle { margin: 0 auto;'), 'the subtitle no longer centres itself');
  assert.ok(css.includes('.reader-head-line { display: inline-flex; align-items: center; gap: 8px;'));
  assert.ok(!css.includes('.editor-head-title'));
  assert.ok(!css.includes('.reader-head-slot { display: inline-flex; align-items: center; justify-content: flex-end; gap: 8px; flex: 1 1 auto;'));
});

test('the timer is the shared edit-timecode and the sample rate sits in the now line', () => {
  assert.ok(css.includes('.clip-time-row { display: grid; grid-template-columns: var(--lane-head-w, 200px) minmax(0, 1fr); gap: 0; align-items: center; min-height: 40px; margin: 0; }'));
  assert.ok(css.includes('font-size: 20px; font-variant-numeric: tabular-nums; color: var(--accent, #4fa9a2);'));
  assert.ok(css.includes('background: var(--bg-app, #0e1013)'));
  assert.ok(css.includes('border: 1px solid var(--line, #262b32)'));
  assert.ok(css.includes('border-radius: var(--radius, 8px)'));
  assert.ok(css.includes('padding: 6px 14px'));
  assert.ok(css.includes('justify-self: center; margin: 0;'));
  assert.ok(source.includes("+ ' - ' + rateLabel}</div>"));
  assert.ok(!source.includes('clip-rate'));
  assert.ok(!css.includes('.clip-rate'));
  assert.ok(!css.includes('.clip-info'));
});

test('the editor drives the shared bottom bar and renders no transport of its own below the lane', () => {
  assert.ok(appSource.includes('transportRef={editorActionsRef}'));
  const clipEditorTag = appSource.slice(appSource.indexOf('<ClipEditor'), appSource.indexOf('/>', appSource.indexOf('<ClipEditor')) + 2);
  assert.ok(!clipEditorTag.includes('playerControls='), 'the Stop and Play buttons are not passed into the editor any more');
  assert.ok(appSource.includes('onTransportState={setPanelTransport}'));
  assert.ok(source.includes('seekTo: (seconds)'), 'the editor registers a seekTo on its transport handle');
  assert.ok(source.includes('onTransportState({ position: rate ? playPos / rate : 0, total: rate ? total / rate : 0, playing: playStatus === \'playing\' })'), 'the editor reports seconds position and total like the Mixer');
  assert.ok(!source.includes('createPortal(playerControls'), 'no portalled Stop and Play below the lane');
  assert.ok(!source.includes('createPortal(volumeControl'), 'no portalled volume below the lane');
  assert.ok(playerBarSource.includes('{playerControls}'), 'the one bottom bar renders Stop and Play in every mode');
  assert.ok(!appSource.includes('{editorOpen ? null : playerControls}'));
  assert.ok(!appSource.includes('{editorOpen ? null : volumeControl}'));
  assert.ok(appSource.includes('className="player-control player-stop"'));
  assert.ok(!css.includes('.clip-transport .player-control'), 'no editor-only transport button styling remains');
  assert.ok(!css.includes('--editor-control-width'));
  assert.ok(css.includes('.player-control { min-width: 64px;'));
});

test('the clip list reserves the scrollbar and the select-all row leaves an 8px margin below it', () => {
  assert.ok(css.includes('overflow-y: auto; padding-right: var(--clip-list-pad); scrollbar-gutter: stable;'), 'the list always reserves the scrollbar gutter');
  assert.ok(css.includes('.clip-select-all { display: flex; align-items: center; gap: 8px; padding-right: calc(var(--clip-actions-w) + 2px); font-size: 12px; color: var(--text-dim, #a0a5ac); margin: 0 0 8px; }'), 'the select-all row is 12px text-dim with an 8px gap and an 8px margin below it, and its shared actions pad (plus the 2px list inset) puts the switch on the delete button');
  assert.ok(css.includes('--clip-scrollbar: 8px;'), 'the reserved width matches the 8px theme scrollbar');
  assert.ok(css.includes('.clip-row .clip-name { min-width: 0; width: 97%;'));
});

test('Selected n/N sits before the Select all switch', () => {
  assert.ok(css.includes('.clip-select-all { display: flex; align-items: center; gap: 8px;'), 'the counter, label and switch share one row with an 8px gap');
  assert.ok(css.includes('.clip-row { display: grid; grid-template-columns: auto auto minmax(180px, min(420px, 40%, calc(100% - 465.188px))) minmax(0, 1fr) 28px 28px 22ch 76px var(--clip-dot-col) var(--clip-actions-w);'), 'the dot column still sits before the shared actions width, the name is 40% clamped and the duration is 76px');
  assert.ok(css.includes('.clip-select { width: var(--clip-dot-col); height: var(--clip-dot-col); min-width: var(--clip-dot-col);'));
  assert.ok(css.includes('.clip-editor { --clip-dot-col: 16px; --clip-list-pad: 12px;'));
  const all = source.indexOf('className="clip-select-all"');
  const count = source.indexOf('Selected: ', all);
  const labelText = source.indexOf('>Select all<', count);
  const toggle = source.indexOf('className="switch"', labelText);
  assert.ok(all > -1 && count > all && labelText > count && toggle > labelText, 'the counter comes before the label and the switch');
  assert.ok(source.includes('aria-label="Select all clips"') && source.includes('title="Select all clips"'));
  assert.ok(css.includes('.clip-select-dot {'));
});

test('one pill-slider rule set is shared by the player bar and the Settings sliders', () => {
  assert.ok(css.includes('.pill-slider { position: relative; display: flex; align-items: center; gap: 8px; flex: none; margin: 0 8px; }'), 'the shared wrapper is one flex row without the old pill variables');
  assert.ok(css.includes('.playerbar .slider-seek { flex: 1 1 auto; min-width: 0; }'), 'seek keeps the flex size without the 54px pill');
  for (const rule of ['.pill-slider input[type="range"] {', '.pill-slider .slider-bubble {']) {
    const start = css.indexOf(rule);
    assert.ok(start > -1, rule + ' exists');
    const line = css.slice(start, css.indexOf('\n', start));
    assert.ok(!line.includes('var(--pill)'), rule + ' no longer uses the pill variable');
    if (rule.includes('bubble')) {
      assert.ok(line.includes('min-width: 40px;'), rule + ' has the 40px label min-width');
      assert.ok(line.includes('text-align: right;'), rule + ' right-aligns the label');
      assert.ok(line.includes('font-variant-numeric: tabular-nums;'), rule + ' uses tabular numerals');
    }
  }
  assert.ok(css.includes('.pill-slider input[type="range"]::-webkit-slider-runnable-track') && css.includes('.pill-slider input[type="range"]::-moz-range-track') && css.includes('.pill-slider input[type="range"]::-moz-range-thumb'), 'the thin track and round thumb are shared');
  const trackAt = css.indexOf('.pill-slider input[type="range"]::-webkit-slider-runnable-track');
  const track = css.slice(trackAt, css.indexOf('}', trackAt));
  assert.ok(track.includes('calc(var(--val, 0) * 100%)'), 'the track fill uses the value percentage');
  assert.ok(track.includes('var(--accent'), 'the filled part uses the accent colour');
  assert.ok(track.includes('var(--line-strong'), 'the unfilled part uses the line-strong colour');
  assert.equal(css.split('.pill-slider .slider-bubble {').length - 1, 1, 'one base bubble rule serves every pill slider');
  assert.ok(css.includes('.playerbar .slider-seek .slider-bubble { min-width: 54px; }'), 'the seek label keeps its 54px min-width');
  assert.ok(!css.includes('.playerbar .slider-bubble {') && !css.includes('.slider-volume .slider-bubble {'), 'the player-only bubble rules are gone');
  assert.ok(!css.includes('.playerbar .slider {'), 'the player-only wrapper rule is gone');
  assert.ok(css.includes('.pill-slider { margin: 0; }'), 'the shared phone rule drops the old thumb variable');
  assert.ok(!css.includes('--thumb: 20px') && !css.includes('font-size: 10px; height: 20px'), 'the shared phone rule no longer resizes the thumb or the label');
  assert.ok(css.includes('.drawer .slider { position: absolute; inset: 0;') && css.includes('.drawer .switch input:checked + .slider { background: var(--accent); }'), 'the drawer switch keeps its own .slider rules');
  assert.equal(appSource.split('className="slider pill-slider ').length - 1 + playerBarSource.split('className="slider pill-slider ').length - 1 + seekBarSource.split('className="slider pill-slider ').length - 1, 3, 'seek, volume and speed all use the shared class');
});

test('Settings font weight and leading use the shared pill slider without changing their values', () => {
  const weight = displaySource.slice(displaySource.indexOf('function FontWeightControl'), displaySource.indexOf('function LeadingControl'));
  const leading = displaySource.slice(displaySource.indexOf('function LeadingControl'), displaySource.indexOf('function TextToggle'));
  assert.ok(weight.includes('className="pill-slider font-weight-slider"'), 'weight uses the shared wrapper');
  assert.ok(leading.includes('className="pill-slider font-leading-slider"'), 'leading uses the shared wrapper');
  assert.ok(weight.includes('type="range" min="100" max="800" step="100"') && weight.includes('aria-label="Font weight"'), 'weight keeps its range and label');
  assert.ok(leading.includes('type="range" min="1" max="2.5" step="0.1"') && leading.includes('aria-label="Font leading"'), 'leading keeps its range and label');
  assert.ok(weight.includes("style={{ '--val': (value - 100) / 700 }}") && leading.includes("style={{ '--val': (value - 1) / 1.5 }}"), 'the fill follows each slider value');
  assert.ok(weight.includes('<span className="slider-bubble">{value}</span>') && leading.includes('<span className="slider-bubble">{value.toFixed(1)}</span>'), 'the pills show the live values');
  for (const block of [weight, leading]) {
    assert.ok(block.includes('onChange={(e) => setValue(Number(e.target.value))}'), 'dragging updates only local state');
    assert.ok(block.includes('onPointerUp={commit} onKeyUp={commit}'), 'the value is still applied at once on release');
    assert.ok(block.includes('style.setProperty('), 'the reading styles still follow local state');
  }
  assert.ok(css.includes('.drawer .pill-slider { flex: 1; min-width: 144px; }'), 'the drawer wrapper keeps the old control width');
  assert.ok(css.includes('.drawer .pill-slider { flex: 0 1 55%; width: 55%; min-width: 0; margin: 0; }'), 'the 768px block keeps the 55% control contract');
});

test('Refresh is gone while restore-on-open and autosave stay', () => {
  for (const token of ['refreshCuts', 'Refresh cuts', 'No saved cuts for this audio yet.']) {
    assert.ok(!source.includes(token), token + ' is gone');
  }
  assert.ok(source.includes('storeRef.current.load(audioKey, audio.samples.length)'), 'restore-on-open still reads saved cuts');
  const restoreStart = source.indexOf('const next = audio ? fullView');
  const restoreEnd = source.indexOf('\n  useEffect(() => {', restoreStart);
  const restore = source.slice(restoreStart, restoreEnd);
  assert.ok(restore.includes('realignFades(audioFades, [], fresh.markers, audio.samples.length)'), 'restore realigns fades');
  assert.ok(restore.includes('fadesRef.current = nextFades') && restore.includes('setFades(nextFades)'), 'restore keeps fadesRef in sync');
  assert.ok(source.includes('saveTimerRef.current = timer') && source.includes('clearTimeout(timer)'), 'the autosave timer and its cleanup stay');
});

test('right-click turns the blade off on the waveform and on the icon only while it is on', () => {
  const helper = source.slice(source.indexOf('const turnOffBlade ='), source.indexOf('const togglePlay ='));
  assert.ok(helper.includes('if (!sliceMode) return;'), 'the browser menu stays while the blade is off');
  assert.ok(helper.includes('event.preventDefault();') && helper.includes('setSliceMode(false);') && helper.includes('setHoverSample(null);'), 'right-click cancels the menu and clears blade and hover state');
  assert.equal(source.split('onContextMenu={turnOffBlade}').length - 1, 2, 'the one handler is wired to both the waveform and the blade icon');
  const waveStart = source.indexOf('className={`clip-wave');
  assert.ok(source.slice(waveStart, source.indexOf('clip-fadelane', waveStart)).includes('onContextMenu={turnOffBlade}'), 'right-click the waveform turns the blade off');
  const blade = source.indexOf('aria-label="Blade tool"');
  assert.ok(source.slice(blade, source.indexOf('</button>', blade)).includes('onContextMenu={turnOffBlade}'), 'right-click the icon turns the blade off');
  assert.ok(source.includes("setSliceMode((on) => !on)"), 'the icon and B still toggle the blade');
});

test('a marker drag clears the selection but a plain click keeps it teal', () => {
  const down = source.slice(source.indexOf('const onPointerDown ='), source.indexOf('const onPointerMove ='));
  assert.ok(down.includes('setSelectedMarker(index)'), 'a click on a cut selects it, so Delete and trash act on it');
  assert.ok(down.includes('markerDragRef.current = { index, sample, id: event.pointerId, x: event.clientX, moved: 0 }'), 'the drag records its start position');
  const move = source.slice(source.indexOf('const onPointerMove ='), source.indexOf('const endDrag ='));
  assert.ok(move.includes('markerDrag.moved += Math.abs(event.clientX - markerDrag.x);') && move.includes('markerDrag.x = event.clientX;'), 'pointer travel is measured');
  const end = source.slice(source.indexOf('const endDrag ='), source.indexOf('const fadeSample ='));
  assert.ok(end.includes('const dragged = markerDrag.moved >= 4;'), 'a click without movement is not a drag');
  assert.ok(end.includes("if (dragged || event.type === 'pointercancel') setSelectedMarker(null);"), 'drag and cancel clear the selection');
  assert.ok(end.includes('setDragPreview(null);') && end.includes('setPreviewCuts(null);'), 'the drag state is cleared on release');
});

test('clip selection changes only through the dots and the count or audio resets', () => {
  assert.ok(!source.includes('onRowClick'), 'the row-level click handler is gone');
  const row = source.indexOf("className={'clip-row' +");
  const rowTag = source.slice(row, source.indexOf('>', row) + 1);
  assert.ok(rowTag.includes('onClick={handleRowClick}'), 'the row body has a click handler for play');
  assert.ok(source.includes('onClick={(event) => { event.stopPropagation(); toggleClip(segment.index); }}'), 'the per-clip dot toggles selection');
  assert.ok(source.includes('onChange={toggleSelectAll}'), 'the Select all switch toggles the whole list');
  assert.equal(source.split('setSelectedClips(').length - 1, 5, 'only the two resets, the clip dot, Select all and the existing Escape shortcut call it');
});

test('highlighted rows keep the normal text, button and dot colours', () => {
  const highlightAt = css.indexOf('.clip-row.reordering,');
  const highlight = css.slice(highlightAt, css.indexOf('\n', highlightAt));
  assert.ok(!highlight.includes(' color:'), 'the highlight rule does not repaint the row text');
  assert.ok(css.includes('.clip-row > span { white-space: normal; overflow-wrap: anywhere; min-width: 0; font-family: var(--font-mono); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--text-dim, #a0a5ac); }'), 'times and duration are mono 12px text-dim');
  assert.ok(css.includes('.clip-select { width: var(--clip-dot-col); height: var(--clip-dot-col); min-width: var(--clip-dot-col); padding: 0; border-radius: 50%; border: 1px solid var(--line); background: var(--panel);'), 'an unselected dot stays unfilled');
  assert.ok(css.includes('.clip-row .icon-btn { width: 28px; height: 28px; min-width: 28px; background: transparent; border: 0; }'), 'row buttons are ghost 28px squares');
});

test('each clip row has a hover trash button with an inline confirm in its own column', () => {
  assert.ok(source.includes("const [confirmDelete, setConfirmDelete] = useState(null);"), 'one row confirms at a time');
  assert.ok(source.includes('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5'), 'the toolbar trash SVG is reused');
  const trash = source.indexOf('className="icon-btn clip-delete"');
  const trashButton = source.slice(trash, source.indexOf('</button>', trash));
  assert.ok(trashButton.includes("aria-label={'Remove clip ' + (segment.index + 1)}"), 'the button names its clip');
  assert.ok(trashButton.includes("'Only one clip'"), 'the one-clip case gives the exact reason');
  assert.ok(trashButton.includes("'Remove cut'"), 'the title names the action');
  assert.ok(source.includes("Remove this clip's cut") === false, 'the long join title is gone');
  assert.ok(trashButton.includes('disabled={clipSegments.length === 1}'), 'a single clip disables the icon');
  assert.ok(trashButton.includes('onClick={() => startConfirm(segment.index)}'), 'clicking opens the confirmation');
  assert.ok(trashButton.includes('width="18" height="18"'), 'the trash matches the row download icon size');
  assert.ok(source.includes('className="clip-delete-confirm" data-clip-confirm=""'), 'the inline confirmation is marked for outside-click handling');
  assert.ok(source.includes('M20 6L9 17l-5-5'), 'a tick confirms the removal');
  assert.ok(source.includes("aria-label={'Confirm remove clip ' + (segment.index + 1)}"), 'the tick names the clip it removes');
  assert.ok(source.includes('M6 6l12 12M18 6L6 18'), 'an X cancels the confirmation');
  assert.ok(source.includes("aria-label={'Keep clip ' + (segment.index + 1)}"), 'the X names the clip it keeps');
  assert.ok(source.includes('className="icon-btn clip-confirm-btn"'), 'both confirmation icons use the row button style');
  assert.ok(source.includes('onClick={() => removeClipCut(segment.index)}'), 'the tick runs the cut deletion');
  assert.ok(source.includes('onClick={cancelConfirm}'), 'the X cancels');
  assert.ok(source.includes("confirmDelete === segment.index ? ' confirming' : ''"), 'only the confirming row is marked');
  const row = source.indexOf("className={'clip-row' +");
  const duration = source.indexOf('((segment.end - segment.start) / rate).toFixed(3)} s</span>', row);
  const dot = source.indexOf("className={'clip-select'", duration);
  assert.ok(duration < dot && dot < trash, 'the selection dot sits before the trash icon');
  assert.ok(css.includes('--clip-delete-col: 64px;'), 'one variable sizes the trash column');
  assert.ok(css.includes('76px var(--clip-dot-col) var(--clip-actions-w);'), 'the dot column precedes the shared actions width');
  assert.ok(css.includes('.clip-delete { opacity: 0; transition: opacity var(--ease); }'), 'the icon is hidden by default');
  assert.ok(css.includes('.clip-row:hover .clip-delete, .clip-row:focus-within .clip-delete { opacity: 1; }'), 'hover and focus reveal it');
  assert.ok(css.includes('.clip-delete-confirm { display: inline-flex; align-items: center; gap: 2px; opacity: 1; }'), 'the confirmation stays visible');
});

test('clip deletion reuses marker deletion and cancels on Escape, timeout or an outside click', () => {
  const remove = source.slice(source.indexOf('const removeClipCut ='), source.indexOf('useEffect(() => {', source.indexOf('const removeClipCut =')));
  assert.ok(remove.includes('const markerIndex = index === 0 ? 0 : index - 1;'), 'clip 1 removes its end cut and later clips remove the cut at their start');
  assert.ok(remove.includes('deleteMarkerAt(markerIndex);'), 'it uses the same deleteMarker/applyCuts path as the toolbar');
  assert.ok(remove.includes('cancelConfirm();'), 'a confirmed deletion clears the state');
  const start = source.slice(source.indexOf('const startConfirm ='), source.indexOf('const removeClipCut ='));
  assert.ok(start.includes('}, 5000);'), 'the confirmation times out after five seconds');
  const escape = source.slice(source.indexOf("if (event.code === 'Escape')"), source.indexOf("if ((event.code === 'Delete'"));
  assert.ok(escape.includes('cancelConfirm();'), 'Escape cancels the confirmation');
  assert.ok(source.includes("closest('[data-clip-confirm]')"), 'clicks inside the confirmation are kept');
  assert.ok(source.includes("document.addEventListener('mousedown', onDown);"), 'clicks elsewhere are watched');
  assert.ok(source.split('if (confirmTimerRef.current !== null) clearTimeout(confirmTimerRef.current);').length - 1 >= 1, 'the pending timer is replaced when a new row confirms');
});

test('the part buttons sit at the bottom left and the old dropdown is gone', () => {
  const head = source.indexOf('<div className="studio-head-group">');
  const download = source.indexOf('>Download</button>', head);
  const srt = source.indexOf('>SRT</button>', head);
  assert.ok(head > -1 && download > head && srt > download, 'the head slot keeps Download and SRT');
  const headEnd = source.indexOf('</div>, headSlot) : null}', head);
  const headBlock = source.slice(head, headEnd);
  assert.ok(source.indexOf('aria-label="Loop clips"', head) === -1 || headBlock.indexOf('aria-label="Loop clips"') === -1, 'the tools are not in the panel head');
  assert.ok(source.includes('tools={'), 'the tools are passed to the lane header');
  assert.ok(source.includes('aria-label="Loop clips"'), 'the loop tool still exists in the lane header');
  const row = source.indexOf('className="clip-scope-row"');
  const now = source.indexOf('className="clip-now"');
  assert.ok(row > -1 && now > row, 'the part row sits above the status line');
  assert.ok(source.includes('<ChunkStrip options={scopeParts}'), 'the row uses the part buttons');
  assert.ok(!source.includes('aria-label="Audio to edit"'), 'the old dropdown is gone');
  assert.ok(!source.includes('clip-editor-head'), 'the old editor head row is gone');
  assert.ok(css.includes('.clip-scope-row {'), 'the scope row has its own rule');
  assert.ok(!css.includes('.clip-count {') && !css.includes('.clip-visible {') && !css.includes('.clip-editor-head {'), 'the removed rows leave no dead CSS');
  assert.ok(css.includes('.clip-time-row { display: grid;'), 'the timer row stays above the wave');
});

test('one effect feeds fades and segments to the player, throttled to 30 ms', () => {
  const start = source.indexOf('useEffect(() => {\n    const player = playerRef.current;');
  const end = source.indexOf('\n  }, [fades, cuts, previewCuts, audio]);', start);
  assert.ok(start > -1 && end > start, 'the preview effect exists');
  const effect = source.slice(start, end);
  assert.ok(effect.includes('player.setFades(null);'), 'an audio change clears the old automation');
  assert.ok(effect.includes('player.setFades({ segments: dragFadeSegments || committedFadeSegments, fades });'), 'committed cuts are used except during a marker drag');
  assert.ok(effect.includes('Date.now() - fadeSyncRef.current.time >= 30'), 'player calls are throttled to 30 ms');
  assert.equal(source.split('}, [fades, cuts, previewCuts, audio]);').length - 1, 1, 'one effect owns the preview');
  for (const name of ['fadeSyncRef', 'fadeAudioRef', 'committedFadeSegments', 'dragFadeSegments']) {
    assert.ok(source.indexOf('const ' + name) < start, name + ' is declared above the effect');
  }
  assert.ok(source.indexOf('const [fades, setFades]') < start, 'fades is declared above the effect');
  assert.ok(source.indexOf('const [cuts, setCuts]') < start, 'cuts is declared above the effect');
  assert.ok(source.indexOf('const [previewCuts, setPreviewCuts]') < start, 'previewCuts is declared above the effect');
  assert.ok(source.indexOf('export default function ClipEditor({ audio') < start, 'audio is declared above the effect');
});

test('unmount clears fades and pointerup always lands the last drag value', () => {
  const cleanupStart = source.indexOf('useEffect(() => () => {', source.indexOf('}, [speed, volume, clipMuted]);'));
  const cleanup = source.slice(cleanupStart, source.indexOf('}, []);', cleanupStart));
  assert.ok(cleanup.includes('playerRef.current.setFades(null);'), 'the unmount cleanup clears automation');
  const endDrag = source.slice(source.indexOf('const endFadeDrag ='), source.indexOf('const resetFade ='));
  assert.ok(endDrag.includes('fades: fadesRef.current'), 'pointerup reads the latest fades from the ref');
  assert.ok(endDrag.includes('fadeSyncRef.current.time = Date.now();'), 'the flush resets the throttle');
});

test('the export path still takes the same fades and committed segments', () => {
  assert.ok(source.includes("import { createFades, setFade, realignFades, toExportFades } from './clipFades.js';"));
  assert.ok(drawSource.includes("import { hasAnyFade } from './clipFades.js';"), 'hasAnyFade moved to clipDraw.js');
  const exportArgs = source.slice(source.indexOf('const exportArgs ='), source.indexOf('const exportFailed ='));
  assert.ok(exportArgs.includes('fades: toExportFades(fadesRef.current),'));
  assert.ok(exportArgs.includes('segments: cutsRef.current ? segments(cutsRef.current) : [],'), 'export uses committed cuts');
  assert.ok(!exportArgs.includes('dragFadeSegments'), 'the live drag preview never reaches export');
});

test('the debounced save stores names and fades alongside the markers', () => {
  const start = source.indexOf('  useEffect(() => {\n    if (!cuts || !audioKey || !audio) return undefined;');
  assert.notEqual(start, -1, 'the save effect exists');
  const end = source.indexOf('\n  }, [cuts, audioKey, audio, names, fades]);', start);
  assert.ok(end > start, 'name and fade edits are in the save dependencies');
  const effect = source.slice(start, end);
  assert.ok(effect.includes('store.save(audioKey, total, rate, cuts.markers, namesRef.current, fadesRef.current)'), 'both current refs are saved');
  assert.equal(effect.includes('cuts.markers, [])'), false, 'the empty names array is gone');
  assert.ok(effect.includes('restoringRef.current)'), 'the 2.77d restore guard stays');
  assert.ok(source.indexOf('const [names, setNames]') < start, 'names is declared above the save effect');
  assert.ok(source.indexOf('const [fades, setFades]') < start, 'fades is declared above the save effect');
});

test('the unmount flush uses the store ref, not the timer local store', () => {
  const start = source.indexOf('      // Unmount: the debounce never fires');
  assert.ok(start > -1, 'the unmount flush exists');
  const flush = source.slice(start, source.indexOf('    };', start));
  assert.ok(flush.includes('storeRef.current.save(audioKey, total, rate, cuts.markers, namesRef.current, fadesRef.current)'), 'the flush must use the store ref');
  assert.equal(flush.includes('store.save('), false, 'the block-scoped timer store must not be used in the cleanup');
});

test('restore-on-open feeds saved names and fades into the editor', () => {
  const restoreStart = source.indexOf('const next = audio ? fullView');
  const restoreEnd = source.indexOf('\n  useEffect(() => {', restoreStart);
  const restore = source.slice(restoreStart, restoreEnd);
  assert.ok(restore.includes('restoringRef.current = true;'), 'the one-cycle save guard is kept');
  assert.ok(restore.includes('namesRef.current = nextNames;') && restore.includes('setNames(nextNames);'), 'names reach the ref and state');
  assert.ok(restore.includes('const nextNames = stored.names.slice();'), 'names come from the store');
  assert.ok(restore.includes('realignFades(stored.fades, fresh.markers, fresh.markers, audio.samples.length)'), 'saved fades go through realignFades');
  assert.ok(restore.includes('realignFades(audioFades, [], fresh.markers, audio.samples.length)'), 'old entries without fades keep the prior path');
  assert.ok(restore.includes('fadesRef.current = nextFades') && restore.includes('setFades(nextFades)'), 'fades reach the ref and state');
});

test('the Reader note is one plain line and the Resume handler still works', () => {
  const lines = appSource.split('\n');
  assert.ok(appSource.includes("'PAUSED (chunk #'") && appSource.includes('chunk-note'), 'paused and error notes stay visible as one line');
  assert.ok(appSource.includes('Generation stopped. Press the play icon on the part to resume.'), 'the cancelled note shows the resume hint');
  assert.ok(!appSource.includes("schedState.state !== 'cancelled'"), 'the cancelled suppression is gone');
  assert.ok(!appSource.includes("!(editorOpen && schedState.state === 'cancelled')"), 'the editor/cancelled suppression is gone');
  assert.ok(!appSource.includes('CANCELLED'), 'the cancelled label is gone');
  assert.ok(!appSource.includes('reader-actions'), 'the big Resume button is gone');
  const start = lines.findIndex((line) => line.startsWith('  const handleResume ='));
  let end = start;
  while (end < lines.length && !/^  };$/.test(lines[end])) end += 1;
  assert.ok(start !== -1 && end < lines.length, 'handleResume still exists');
  const body = lines.slice(start, end + 1).join('\n');
  assert.ok(body.indexOf('resumeDecision(') > -1, 'handleResume refuses before resuming when there is nothing to resume');
  assert.ok(body.indexOf('resumeDecision(') < body.indexOf('return'), 'resumeDecision comes before the first return');
  assert.ok(body.includes('setJobError(d.message)'), 'the refusal shows d.message');
  assert.ok(body.includes('await schedulerRef.current.resume()'), 'the handler still resumes the scheduler');
  assert.ok(body.includes("logEvent('Resume pressed')"), 'the handler still logs Resume pressed');
});

test('the Text panel follows the editor chunk scope', () => {
  assert.ok(source.includes('{ chunkIndex: viewChunkId, text: viewChunkText'), 'the editor sends the real chunk index with the range');
  assert.ok(appSource.includes("editorScope.startsWith('chunk-') ? Number(editorScope.slice(6)) : null"), 'the scope selects the chunk index');
  assert.ok(appSource.includes('stripDirectives(chunks[editorTextIndex])'), 'the panel uses the same chunking and spoken text');
  assert.ok(appSource.includes('stripDirectives(chunks[clipView.chunkIndex])'), 'the range text follows the clip chunk');
  assert.ok(appSource.includes('const editorPanelShown = reading ||'), 'the read view opens for a single-chunk scope without cuts or playback');
  assert.ok(appSource.includes('display: editorPanelShown ?'), 'the textarea yields to the scoped read view');
  assert.ok(appSource.includes('chunk={editorPanelText}'), 'the read view uses the derived text');
  assert.ok(appSource.includes('setEditorScope(v); setClipView(null); loadEditor(v);'), 'a scope change clears the stale range');
  assert.ok(appSource.includes('staticRange={editorOpen && clipView'), 'the exact clip range is still applied');
});

test('Select all is a real app-style switch beside the counter', () => {
  assert.ok(source.includes('<span className="clip-select-label">Select all</span>'), 'the label sits in front of the toggle');
  assert.ok(source.includes('<label className="switch" title="Select all clips">'), 'the toggle uses the app switch markup');
  assert.ok(source.includes('<input type="checkbox" checked={allClipsSelected} onChange={toggleSelectAll} aria-label="Select all clips" />'), 'the checkbox is bound to the select-all state');
  assert.ok(!source.includes('aria-pressed={allClipsSelected}'), 'the old dot button is gone');
  assert.ok(css.includes('.clip-select-all .switch input:checked + .slider { background: var(--accent); }'), 'checked state matches the drawer switch');
  assert.ok(!css.includes('.clip-select-all .switch input:focus-visible + .slider'), 'the switch has no focus ring');
  assert.ok(css.includes('*:focus, *:focus-visible { outline: none !important; }'), 'the safety rule removes every ring');
  const rowAt = css.indexOf('.clip-select-all {');
  const row = css.slice(rowAt, css.indexOf('\n', rowAt));
  assert.ok(row.includes('margin: 0 0 8px;'), 'extra space sits below the row, not above it');
});
