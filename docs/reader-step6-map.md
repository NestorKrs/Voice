# Reader step 6 map: pure module-level helpers (batch 20261215-3)

Version 0.2.323-beta, 2026-12-15. Read-only map; nothing moved. Fixed rule from docs/batch.md (rules a-e; a move needs >= 3 qualifying functions and at most 12; ClipEditor.jsx is read-only and listed only).

## Baseline
npm test unfiltered before any edit: 2326 pass, 0 fail, 10 suites, 0 skipped, 0 todo. Failing names: none.
package.json: "version": "0.2.323-beta"; CHANGELOG first "## " line: "## 0.2.323-beta - 2026-12-15".
grep -n '^## 0.2.32' CHANGELOG.md -> 3:## 0.2.323-beta, 6:## 0.2.322-beta, 9:## 0.2.321-beta, 13:## 0.2.320-beta
0.2.322-beta (CHANGELOG line 6) = "Fix: Mixer picker FileList copy, engine reload only on voice/music identity, dock lane alignment and column wrap, clip push opens the Mixer, and range overlay pointer events." It has no Move line.

## Step 0
grep -rn "appHelpers\|mixerHelpers" src tests -> exit 1, no output. Both new module names are absent from src and tests.

## src/App.jsx (2797 lines)
raw grep -n "^function \|^const [A-Za-z0-9_]* = \|^export function \|^export default" src/App.jsx:
```
61:const storage = typeof localStorage !== 'undefined' ? localStorage : null;
62:const services = storage ? createServices({ storage }) : null;
64:const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
68:function selectionTopRight(ta) {
109:const MAP_MAX_TRIES = 2;
112:function mixToMono(channels) {
124:function downloadBlob(name, blob) {
135:export default function App() {
```
test pins, one line per name (grep -rl "<name>" tests):
```
plural:
mixToMono:
selectionTopRight:
downloadBlob: tests/downloadHelpersSource.test.mjs
signedOffsetText: tests/mixerReadabilitySource.test.mjs tests/mixerLabelHeadSource.test.mjs tests/mixerVideoLane.test.mjs tests/mixerVideoLayoutSource.test.mjs
getSfxRowTop:
decodeAudio:
```
- plural | 64-64 | 1 | QUALIFIES a-e | none
- selectionTopRight | 68-107 | 40 | FAILS b (document., getComputedStyle) | none
- mixToMono | 112-122 | 11 | QUALIFIES a-e | none
- downloadBlob | 124-133 | 10 | FAILS b (document., URL.createObjectURL, setTimeout) | tests/downloadHelpersSource.test.mjs (1 definition, 5 calls)
Constants: storage 61 FAILS b (localStorage) and d (used by the component and services); services 62 FAILS c (reads storage, not in the move set) and d (~40 uses); MAP_MAX_TRIES 109 stays (used at 758 and 1892-1895).

## Choice (App.jsx)
Move set: plural, mixToMono (2 functions). Fewer than 3 -> SKIPPED; no new module, no cut, no retarget.
If the count rule were waived: src/appHelpers.js, `import { plural, mixToMono } from './appHelpers.js';`, cut 64 and 112-122 plus their blank separators, retarget none.

## src/MixerPanel.jsx (3851 lines)
raw grep -n "^function \|^const [A-Za-z0-9_]* = \|^export function \|^export default" src/MixerPanel.jsx:
```
47:const DRAG_THRESHOLD_PX = 4;
48:const DRAG_COMMIT_MS = 100;
49:const POSITION_COMMIT_MS = 250;
51:const signedOffsetText = (seconds) => {
57:const SFX_ROW_HEIGHT = 70;
58:const SFX_MAX_ROWS = 2;
59:const getSfxRowTop = (rowIndex) => Math.min(rowIndex, 1) * SFX_ROW_HEIGHT;
61:export default function MixerPanel({ scopeOptions, loadVoice, logEvent, controlRef, onTransport, volume = 1, headSlot = null, saveFile = null, downloadFormat = 'mp3', selectedVoice = null, sessionRef = null, chunkTexts = null, pushedClips = [], pushedClipsRate = null, projectId = null, pushedClipsScope = null, mixerFullscreen = false, mixerFullscreenError = '', onToggleMixerFullscreen = null, onVideoAvailabilityChange = null }) {
3839:async function decodeAudio(bytes) {
```
- signedOffsetText | 51-54 | 4 | QUALIFIES a-e (reads only its parameter) | none
- getSfxRowTop | 59-59 | 1 | QUALIFIES a-e (reads SFX_ROW_HEIGHT, which moves with it) | none
- decodeAudio | 3839-3851 | 13 | FAILS a (declared after the component) | none
Constants: DRAG_THRESHOLD_PX 47 stays (used 1188/1514/2627, passed at 2986; pinned by tests/mixerDragOffsetSource.test.mjs); DRAG_COMMIT_MS 48 stays (passed at 2986); POSITION_COMMIT_MS 49 stays (used 2062; pinned by tests/mixerFrameCoalescingSource.test.mjs); SFX_ROW_HEIGHT 57 and SFX_MAX_ROWS 58 move with the set (used at 3461/1566/1595, so exported and imported back by name).

## Choice (MixerPanel.jsx)
Move set: signedOffsetText, getSfxRowTop + SFX_ROW_HEIGHT, SFX_MAX_ROWS (2 functions). Fewer than 3 -> SKIPPED.
If waived: src/mixerHelpers.js, `import { signedOffsetText, getSfxRowTop, SFX_ROW_HEIGHT, SFX_MAX_ROWS } from './mixerHelpers.js';`, cut 51-54 and 57-59, retarget tests/mixerReadabilitySource.test.mjs (slice on 'const signedOffsetText ='), tests/mixerLabelHeadSource.test.mjs (regex on the panel), tests/mixerVideoLane.test.mjs and tests/mixerVideoLayoutSource.test.mjs (absence of 'Offset {signedOffsetText(videoOffset)}').

## src/ClipEditor.jsx (1624 lines)
raw grep -n "^function \|^const [A-Za-z0-9_]* = \|^export function \|^export default" src/ClipEditor.jsx:
```
23:const SHORT_CLIP_MS = 100;
24:const POSITION_COMMIT_MS = 250;
26:export default function ClipEditor({ audio, loading, error, scopeValue, scopeOptions, onScopeChange, chunkTexts = [], audioKey = null, clipExportDeps, onClipView = null, headSlot = null, speed = 1, volume = 1, transportRef = null, onTransportState = null, onPushClip = null, onSendToMixer = null }) {
```
No functions: SHORT_CLIP_MS 23 and POSITION_COMMIT_MS 24 are constants; SHORT_CLIP_MS stays (used at 1563; pinned by tests/clipShortMarkSource.test.mjs). Nothing to move -> SKIPPED.

## Choice (ClipEditor.jsx)
Move set: none. SKIPPED (0 qualifying functions, below the 3 minimum).

## Stop conditions
STOP only on: a mapped name not found exactly once; a new module name already present (Step 0 passed); a candidate whose failure letter needs an owner decision (none); a baseline failure (none); a later task's dependency not finished (Tasks 2/3 depend on Task 1, this map).
All three moves are SKIPPED by the fixed rule (2, 2 and 0 qualifying functions). Tasks 2, 3 and 4 stay SKIPPED; the handoff records it; no version bump, CHANGELOG line or counter increment happens (no move finished).
Only docs/refactor-handoff.md (this batch's entry) and this new map change.