import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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

const dockAt = panel.indexOf("mixer-video-dock mixer-video-dock-'");
const dockEnd = panel.lastIndexOf(': null}', panel.indexOf('mixer-message'));

test('the rows area lays the lanes and the dock/rail side by side', () => {
  const body = cssRule('.mixer-body');
  assert.match(body, /display: block/);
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
  assert.match(dock, /flex: 0 0 auto/);
  assert.match(dock, /max-width: 100%/);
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

test('the caption row has S, M and L buttons with aria-pressed and the three titles', () => {
  const rowEnd = panel.indexOf('mixer-video-dock-controls', dockAt);
  assert.ok(rowEnd > dockAt, 'the caption row must come before the controls row');
  const row = panel.slice(dockAt, rowEnd);
  for (const [size, title] of [['s', 'Small preview'], ['m', 'Medium preview'], ['l', 'Large preview']]) {
    assert.ok(row.includes(`title="${title}"`), 'the ' + size + ' button must have the title ' + title);
    assert.ok(row.includes(`aria-pressed={videoDockSize === '${size}'}`), 'the ' + size + ' button must reflect the size state');
    assert.ok(row.includes(`>${size.toUpperCase()}<`), 'the ' + size + ' button must show its letter');
  }
  assert.ok(row.includes('mixer-video-dock-name'), 'the caption row must show the file name');
});

test('videoDockSize is declared once with default m and set only by the three buttons', () => {
  const declarations = panel.match(/const \[videoDockSize, setVideoDockSize\] = useState\('m'\)/g) || [];
  assert.equal(declarations.length, 1, 'videoDockSize must be declared once with default m');
  const setters = panel.match(/setVideoDockSize\('/g) || [];
  assert.equal(setters.length, 3, 'only the three size buttons may set the dock size');
  for (const size of ['s', 'm', 'l']) assert.ok(panel.includes(`setVideoDockSize('${size}')`), 'the ' + size + ' button must set the size');
});

test('the three width classes are 320px, 420px and 560px', () => {
  assert.match(cssRule('.mixer-video-dock-s'), /width: 320px/);
  assert.match(cssRule('.mixer-video-dock-m'), /width: 420px/);
  assert.match(cssRule('.mixer-video-dock-l'), /width: 560px/);
});

test('the frame is 16:9 and the video fills it with object-fit contain', () => {
  assert.match(cssRule('.mixer-video-frame'), /aspect-ratio: 16 \/ 9/);
  assert.match(cssRule('.mixer-video-frame'), /background: var\(--bg-app\)/);
  assert.match(cssRule('.mixer-video'), /width: 100%/);
  assert.match(cssRule('.mixer-video'), /height: auto/);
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
  assert.ok(dock.includes('onClick={toggleVideoMute}'), 'the dock mute must call the panel toggle');
  assert.ok(dock.includes('setVideoAudioVolume(Number(e.target.value))'), 'the dock slider must call the panel volume handler');
  assert.ok(dock.includes('onClick={handleRemoveVideo}'), 'the dock remove must call the panel handler');
  assert.ok(dock.includes('onClick={openVideoDockPicker}'), 'the dock replace must open the picker');
  assert.ok(dock.includes('onClick={onExportVideoSrt}'), 'the dock export must call the panel handler');
  assert.ok(dock.includes('onDrop={onDockDrop}'), 'the dock must be the drop target');
  assert.ok(panel.includes('applyVideoFile(file)'), 'the dock picker and drop must route through the replace handler');
});

test('the rail load handlers are untouched and the rail is hidden once a video exists', () => {
  assert.ok(rail.includes('const handleFiles = async'), 'the rail picker handler must remain');
  assert.ok(rail.includes('const dragHandlers = {'), 'the rail drop handlers must remain');
  const railAt = panel.indexOf('<VideoRail');
  assert.ok(railAt > -1, 'the rail must still exist for loading when no video is present');
  const condAt = panel.lastIndexOf('{!videoUrl ? (', railAt);
  assert.ok(condAt > -1 && railAt - condAt < 120, 'the rail must render only when no video is loaded');
});

test('the 1100px media query stacks the rows area and docks static above it', () => {
  const at = css.indexOf('@media (max-width: 1100px)');
  assert.ok(at > -1, 'expected the 1100px media query');
  const block = mediaBlock(css, at);
  assert.match(block, /\.mixer-rows-area \{ flex-direction: column; \}/);
  assert.match(block, /\.mixer-video-dock \{ position: static; order: -1; width: min\(100%, 420px\); \}/);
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
  assert.equal(
    createHash('sha256').update(block).digest('hex'),
    'adadfb4096b213590f89b3b9d78093bb29752874dc74ed8b3966fe4a78472a0d',
    'the 768px block must be byte-for-byte untouched',
  );
});