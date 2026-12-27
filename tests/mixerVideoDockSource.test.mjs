import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const panel = readFileSync(new URL('../src/MixerPanel.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const video = readFileSync(new URL('../src/MixerVideo.jsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('../src/VideoRail.jsx', import.meta.url), 'utf8');

// The <video> element is owned by MixerVideo.jsx, not by MixerPanel.jsx, so
// the single-element rule is checked there; the panel must render it once and
// must not carry a second video element of its own.
const cssRule = (selector) => {
  const at = css.indexOf(selector + ' {');
  assert.ok(at > -1, 'missing CSS rule ' + selector);
  const end = css.indexOf('}', at);
  assert.ok(end > at, 'unterminated CSS rule ' + selector);
  return css.slice(at, end + 1);
};

const mediaBlock = (text, at) => {
  let depth = 0;
  for (let i = at; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(at, i + 1);
    }
  }
  assert.fail('unterminated media block at ' + at);
};

const dockAt = panel.indexOf("className={'mixer-video-dock'");
const dockEnd = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));
const dock = panel.slice(dockAt, dockEnd);

test('the rows area lays the lanes above the dock', () => {
  const body = cssRule('.mixer-body');
  assert.match(body, /display: flex/);
  assert.match(body, /flex-direction: column/);
  assert.match(body, /min-width: 0/);
  const rowsArea = cssRule('.mixer-rows-area');
  assert.match(rowsArea, /display: flex/);
  assert.match(rowsArea, /flex-direction: row/);
  assert.match(rowsArea, /gap: 16px/);
  assert.match(rowsArea, /align-items: flex-start/);
  const rows = cssRule('.mixer-timeline-rows');
  assert.match(rows, /flex: 1 1 auto/);
  assert.match(rows, /width: auto/);
  assert.match(rows, /min-width: 0/);
  const dock = cssRule('.mixer-video-dock');
  assert.match(dock, /flex: 0 0 var\(--mixer-video-w\)/);
  assert.ok(!dock.includes('max-width: 45%'), 'dock has no hardcoded max-width cap');
});

test('the dock is inside the rows area after the timeline rows and under videoUrl', () => {
  const rowsAreaAt = panel.indexOf('className="mixer-rows-area"');
  assert.ok(rowsAreaAt > -1, 'the rows area must exist');
  const rowsAt = panel.indexOf('className="mixer-timeline-rows"');
  assert.ok(rowsAt > rowsAreaAt, 'the timeline rows must be inside the rows area');
  assert.ok(dockAt > rowsAt, 'the dock must come after the timeline rows');
  assert.ok(dockAt > rowsAreaAt, 'the dock must be inside the rows area');
  const condAt = panel.lastIndexOf('{videoUrl ? (', dockAt);
  assert.ok(condAt > -1 && dockAt - condAt < 600, 'the dock must be under the videoUrl condition');
  assert.ok(dockEnd > dockAt, 'the dock must close with : null}');
});

test('the old picture row and its footer markup are gone from the panel and CSS', () => {
  for (const name of ['mixer-video-row', 'mixer-video-row-footer', 'mixer-video-row-audio']) {
    assert.equal(panel.includes(name), false, 'the panel must not render ' + name);
    assert.equal(css.includes(name), false, 'App.css must not define ' + name);
  }
});

test('the old floating replace box is gone from the rail, CSS and panel', () => {
  assert.equal(rail.includes('video-rail-drop-replace'), false, 'VideoRail must not render the floating replace box');
  assert.equal(css.includes('video-rail-drop-replace'), false, 'App.css must not style the floating replace box');
  assert.equal(panel.includes('video-rail-drop-replace'), false, 'the panel must not render the floating replace box');
});

test('one MixerVideo is rendered and the single video element sits inside mixer-video-frame', () => {
  assert.equal((panel.match(/<MixerVideo/g) || []).length, 1, 'the picture must be rendered exactly once');
  assert.equal(panel.includes('<video'), false, 'the panel must not duplicate the video element');
  const code = video.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
  const frameAt = code.indexOf("mixer-video-frame' +");
  const videoAt = code.indexOf('ref={setVideoNode}');
  assert.ok(frameAt > -1, 'MixerVideo must render the frame');
  assert.ok(videoAt > frameAt, 'the video element must be inside mixer-video-frame');
  assert.ok(code.includes('fullscreenRef.current = node'), 'the ref must also feed the full-screen button');
  assert.equal((code.match(/<video/g) || []).length, 1, 'exactly one video element in MixerVideo');
});

test('the dock has one size slider with a Size bubble and no S/M/L buttons', () => {
  const rowEnd = dock.indexOf('mixer-video-fullscreen-error');
  assert.ok(rowEnd > 0, 'the size row must come before the error line');
  const row = dock.slice(0, rowEnd);
  assert.ok(row.includes('mixer-video-dock-size-slider'), 'the size row must render the slider');
  assert.ok(row.includes('min="0"') && row.includes('max="100"'), 'the slider runs 0 to 100');
  assert.ok(row.includes('aria-label="Video width"'), 'the slider must be labelled');
  assert.ok(row.includes('slider-bubble') && row.includes('>Size<'), 'the slider carries the shared Size bubble');
  assert.ok(row.includes('--val'), 'the slider must use the pill slider value');
  assert.equal(row.includes('mixer-video-dock-sizes'), false, 'the old S/M/L button row must be gone');
  assert.equal((row.match(/title="Small preview"|title="Medium preview"|title="Large preview"/g) || []).length, 0, 'no S/M/L titles');
});

test('videoDockSize is declared once with default m and set only by the three buttons', () => {
  assert.equal((panel.match(/const \[videoDockSize, setVideoDockSize\]/g) || []).length, 0, 'the old size state must be gone');
  assert.equal((panel.match(/setVideoDockSize\('/g) || []).length, 0, 'no size button may set the dock size');
  assert.ok(panel.includes('const [videoDockWidth, setVideoDockWidth] = useState(420)'), 'the dock has one width state with the old M width as default');
});

test('the old width classes are gone and the dock has no hardcoded max-width cap', () => {
  assert.equal((panel.match(/mixer-video-dock-[sml]\b/g) || []).length, 0, 'the dock must not render a size class');
  assert.equal((css.match(/\.mixer-video-dock-[sml]\s*\{/g) || []).length, 0, 'App.css must not define a size class');
  assert.ok(css.includes('var(--mixer-video-w)'), 'the dock width comes from the video width variable');
  assert.ok(!css.includes('max-width: 45%'), 'dock has no hardcoded max-width cap');
  assert.ok(panel.includes("'--mixer-video-w': computeVideoWidthPx(videoDockWidth, stageRowWidth, 0, portraitVideo ? portraitPanelWidth : null)"), 'the slider drives the video width variable');
});

test('the frame fills the stage and the video fills it with object-fit contain', () => {
  assert.match(cssRule('.mixer-video-frame'), /aspect-ratio: auto/);
  assert.match(cssRule('.mixer-video-frame'), /background: #000/);
  assert.match(cssRule('.mixer-video'), /width: 100%/);
  assert.match(cssRule('.mixer-video'), /height: 100%/);
  assert.match(cssRule('.mixer-video'), /max-width: 100%/);
  assert.match(cssRule('.mixer-video'), /max-height: 100%/);
  assert.match(cssRule('.mixer-video'), /object-fit: contain/);
});

test('the dock is sticky and the drag-over class and overlay text exist', () => {
  const dock = cssRule('.mixer-video-dock');
  assert.match(dock, /position: sticky/);
  assert.match(dock, /top: 8px/);
  assert.match(cssRule('.mixer-video-dock.drag-over'), /border: 1px solid var\(--accent\)/);
  assert.match(cssRule('.mixer-video-dock.drag-over'), /background: var\(--accent-fill\)/);
  assert.ok(panel.includes('mixer-video-drop-overlay'), 'the overlay element must exist');
  assert.ok(panel.includes('Drop video here to replace'), 'the overlay text must exist');
});

test('the dock uses every moved handler and wires it to the right control', () => {
  for (const name of ['toggleVideoMute', 'setVideoAudioVolume', 'handleRemoveVideo', 'applyVideoFile', 'onExportVideoSrt', 'openVideoDockPicker', 'onDockDrop']) {
    assert.ok(panel.includes(name), 'the handler ' + name + ' must still exist');
  }
  const dock = panel.slice(dockAt, dockEnd);
  // retargeted 20261227-5: the VIDEO header is the one-line MixerHead (label, mute, volume, percent) and the Remove/Duck/Loop/Replace buttons moved to the video lane caption, so the header carries only the two controls and the buttons live in the caption, not the dock.
  const headerAt = panel.indexOf('label="VIDEO"');
  const headerEnd = panel.indexOf('<VideoAudioLane', headerAt);
  const header = panel.slice(headerAt, headerEnd);
  assert.ok(header.includes('onToggleMute={toggleVideoMute}'), 'the header mute must call the panel toggle');
  assert.ok(header.includes('onVolumeChange={(value) => setVideoAudioVolume(value)}'), 'the header slider must call the panel volume handler');
  assert.equal(dock.includes('onClick={toggleVideoMute}'), false, 'the dock must not hold the mute after the move');
  assert.equal(dock.includes('setVideoAudioVolume(Number(e.target.value))'), false, 'the dock must not hold the volume slider after the move');
  assert.equal(dock.includes('onClick={handleRemoveVideo}'), false, 'the dock remove moved to the video caption');
  assert.equal(dock.includes('onClick={openVideoDockPicker}'), false, 'the dock replace moved to the video caption');
  assert.equal(dock.includes('onClick={onExportVideoSrt}'), false, 'the dock export moved to the Mixer header');
  const portalAt = panel.indexOf('mixer-head-group');
  assert.ok(panel.slice(portalAt, panel.indexOf(', headSlot)', portalAt)).includes('onClick={onExportVideoSrt}'), 'the header portal export must call the panel handler');
  assert.ok(dock.includes('onDrop={onDockDrop}'), 'the dock must be the drop target');
  const videoHeadAt = panel.indexOf('label="VIDEO"');
  const videoHeadClose = panel.indexOf('/>', videoHeadAt);
  const videoButtonsAt = panel.indexOf('mixer-lane-buttons', videoHeadClose);
  assert.ok(videoButtonsAt > -1, 'the video lane buttons exist');
  const caption = panel.slice(videoButtonsAt, panel.indexOf('</div>', videoButtonsAt));
  assert.ok(caption.includes('onClick={handleRemoveVideo}'), 'the caption remove must call the panel handler');
  assert.ok(caption.includes('onClick={openVideoDockPicker}'), 'the caption replace must open the picker');
  assert.ok(header.includes('label="VIDEO"'), 'the header is the one-line MixerHead');
  assert.ok(panel.includes('applyVideoFile(file)'), 'the dock picker and drop must route through the replace handler');
});

test('the strip load handlers are intact and it renders only when no video exists', () => {
  assert.ok(rail.includes('const acceptFiles = async'), 'the strip picker handler must remain');
  assert.ok(rail.includes('const dragHandlers = {'), 'the strip drop handlers must remain');
  const stripAt = panel.indexOf('<VideoStrip');
  assert.ok(stripAt > -1, 'the strip must exist for loading when no video is present');
  const condAt = panel.lastIndexOf('{!videoUrl ? (', stripAt);
  assert.ok(condAt > -1 && stripAt - condAt < 120, 'the strip must render only when no video is loaded');
});

test('the 1100px media query stacks the rows area and docks static above it', () => {
  const at = css.indexOf('@media (max-width: 1100px)');
  assert.ok(at > -1, 'expected the 1100px media query');
  const block = mediaBlock(css, at);
  assert.match(block, /\.mixer-rows-area \{ flex-direction: column; \}/);
  assert.match(block, /\.mixer-video-dock \{ position: static; order: -1; width: min\(100%, 420px\); \}/);
});

test('the dock is pushed down to the voice lane top so it starts on the lanes, not above them', () => {
  assert.ok(panel.includes('const [dockOffset, setDockOffset] = useState(0)'), 'the dock offset state must exist');
  const measureAt = panel.indexOf('setDockOffset(');
  assert.ok(measureAt > -1, 'the dock offset must be measured');
  const measure = panel.slice(panel.indexOf('const voiceRect = voiceLane.getBoundingClientRect();'), measureAt + 160);
  assert.ok(measure.includes('voiceRect.top - timeline.getBoundingClientRect().top'), 'the offset is the voice lane top relative to the timeline');
  assert.ok(dock.includes("marginTop: dockOffset + 'px'"), 'the dock must carry the measured offset');
});

test('the stage row is a flex row and the lanes block can shrink beside the 280px panel', () => {
  assert.match(cssRule('.mixer-stage-row'), /display: flex/);
  assert.match(cssRule('.mixer-stage-row'), /gap: 4px/);
  assert.match(cssRule('.mixer-lanes-block'), /flex: 1 1 0/);
  assert.match(cssRule('.mixer-lanes-block'), /min-width: 0/);
});

test('the strip picker copies the FileList before resetting the input', () => {
  const at = rail.indexOf('const onFileChange = (event) => {');
  assert.ok(at > -1, 'the strip picker handler must exist');
  const end = rail.indexOf('};', at);
  const handler = rail.slice(at, end + 2);
  assert.ok(handler.includes('Array.from(event.target.files)'), 'the FileList must be copied before the reset');
  assert.ok(handler.indexOf('Array.from(event.target.files)') < handler.indexOf("event.target.value = ''"), 'the copy must happen before the reset');
});

test('the dock size is not persisted and no new storage key is introduced', () => {
  const writeAt = panel.indexOf('writeMixerPosition(');
  assert.ok(writeAt > -1, 'the mixer position write must exist');
  const payload = panel.slice(writeAt, writeAt + 600);
  assert.equal(payload.includes('videoDockSize'), false, 'the dock size must not be saved');
  assert.equal((panel.match(/setItem\([^)]*dock[^)]*\)/g) || []).length, 0, 'no storage key may mention the dock');
});

test('no rule inside the 768px block was edited', () => {
  const at = css.indexOf('@media (max-width: 768px)');
  assert.ok(at > -1, 'expected the 768px media query');
  const block = mediaBlock(css, at);
  for (const needle of ['.topbar', '.playerbar', '.reader-panel', '.mixer-video-dock']) {
    if (needle === '.mixer-video-dock') {
      assert.equal(block.includes(needle), false, 'the dock must not be styled inside the 768px block');
    } else {
      assert.ok(block.includes(needle), 'the 768px block must keep ' + needle);
    }
  }
  assert.equal(block.includes('mixer-body { grid-template-columns'), false, 'the 768px block must not change the mixer body grid');
  assert.ok(block.includes('.pill-slider { margin: 0; }'), 'the 768px block keeps the slim phone slider margin');
  assert.ok(block.includes('.playerbar .slider-speed input[type="range"] { flex: 1 1 auto; width: auto; min-width: 0; }'), 'the phone speed slider leaves room for its label');
  assert.ok(block.includes('.drawer .settings-row .pill-slider input[type="range"] { flex: 1 1 auto; width: auto; min-width: 0; }'), 'the settings slider leaves room for its label');
  assert.equal(block.includes('--thumb: 20px'), false, 'the phone block no longer sets the old thumb size');
  assert.equal(block.includes('font-size: 10px; height: 20px'), false, 'the phone block no longer shrinks the label');
});