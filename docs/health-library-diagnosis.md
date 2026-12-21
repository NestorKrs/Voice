# Health, Duck and the Audio library — diagnosis (batch 20261221-3, task 1)

Read-only. No source file was changed. Version read from package.json: 0.2.358-beta.
Every answer is one line with file:line; "Not found in code" where nothing exists.

## a) Lint — 13 warnings, all raw

Command (from package.json scripts.lint): `oxlint src`.

```
src/AudioLibrary.jsx:117:71: warning react(immutability): Cannot access variable while it is being initialized help: `decodePeaks` is read while its declaration is still being initialized. Move the access after initialization. For a recursive callback, use a named function expression or restructure the callback so it does not capture itself during initialization
src/AudioLibrary.jsx:277:20: warning react(immutability): Cannot reassign variable after render completes help: Reassigning `cancelled` after render has completed can cause inconsistent behavior on subsequent renders. Consider using state instead
src/AudioLibrary.jsx:24:107: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
src/AudioLibrary.jsx:25:111: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
src/AudioLibrary.jsx:58:56: warning eslint(no-unused-vars): Parameter 'lookupEntry' is declared but never used. Unused parameters should start with a '_'. help: Consider removing this parameter.
src/AudioLibrary.jsx:159:10: warning react(refs): Cannot access refs during render help: React refs are values that are not needed for rendering. Refs should only be accessed outside of render, such as in event handlers or effects. Accessing a ref value (the `current` property) during render can cause your component not to update as expected
src/AudioLibrary.jsx:66:27: warning react-hooks(exhaustive-deps): React Hook useEffect has missing dependencies: 'onPeakError', 'onDuration', 'entry', and 'queue' help: Either include it or remove the dependency array.
src/audioLibraryScan.js:15:14: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
src/App.jsx:182:10: warning eslint(no-unused-vars): Variable 'pauseNotes' is declared but never used. Unused variables should start with a '_'. help: Consider removing this declaration.
src/App.jsx:1631:9: warning eslint(no-unused-vars): Variable 'rowResume' is declared but never used. Unused variables should start with a '_'. help: Consider removing this declaration.
src/App.jsx:1632:9: warning eslint(no-unused-vars): Variable 'rowPause' is declared but never used. Unused variables should start with a '_'. help: Consider removing this declaration.
src/App.jsx:2392:9: warning eslint(no-unused-vars): Variable 'pauseReason' is declared but never used. Unused variables should start with a '_'. help: Consider removing this declaration.
src/App.jsx:2393:9: warning eslint(no-unused-vars): Variable 'cancelReason' is declared but never used. Unused variables should start with a '_'. help: Consider removing this declaration.
```

Classifications and whether anything else uses the name (grep -rn across src and tests):

1. AudioLibrary.jsx:117 react(immutability) — other (capture before initialization). `decodePeaks` is declared and used only in src/AudioLibrary.jsx (lines 117, 122); no test names it.
2. AudioLibrary.jsx:277 react(immutability) — other (reassign after render). The local `cancelled` is used at 266, 268, 270, 274, 277; the name also exists in 19 other files but is unrelated there.
3. AudioLibrary.jsx:24 eslint(no-unused-vars) — unused catch parameter `e`; only this file.
4. AudioLibrary.jsx:25 eslint(no-unused-vars) — unused catch parameter `e`; only this file.
5. AudioLibrary.jsx:58 eslint(no-unused-vars) — unused parameter `lookupEntry` on Row; the prop is passed at AudioLibrary.jsx:327 and never read in Row; no test names it.
6. AudioLibrary.jsx:159 react(refs) — `stopRef.current = stopPreview` during render; `stopRef` is declared at 114 and read at 161 only, both in this file; no test names it.
7. AudioLibrary.jsx:66 react-hooks(exhaustive-deps) — missing `onPeakError`, `onDuration`, `entry`, `queue`; only this file uses those names in this effect; no test names them.
8. audioLibraryScan.js:15 eslint(no-unused-vars) — unused catch parameter `e`; only this file.
9. App.jsx:182 eslint(no-unused-vars) — `pauseNotes` (state + setter) is not read in App.jsx; the name also appears in src/ChunkList.jsx:9,53,79 (a component App does not render) and tests/pausesWiringSource.test.mjs:11 asserts the string in App.jsx.
10. App.jsx:1631 eslint(no-unused-vars) — `rowResume` is not read in App.jsx; it appears in src/ChunkList.jsx:18,56,82 (not rendered by App) and tests/chunkRowSource.test.mjs:31 pins the exact App.jsx line.
11. App.jsx:1632 eslint(no-unused-vars) — same as 10 for `rowPause`; tests/chunkRowSource.test.mjs:32.
12. App.jsx:2392 eslint(no-unused-vars) — `pauseReason` is not read in App.jsx; it appears in src/chunkRow.jsx:17,58, src/ChunkList.jsx:13,49,75 and tests/chunkRowSource.test.mjs:15,66.
13. App.jsx:2393 eslint(no-unused-vars) — same as 12 for `cancelReason`; tests/chunkRowSource.test.mjs:15,67.

## b) Repo hygiene

- `git status --short`, `git ls-files tools`, `git log --oneline '@{u}..' | wc -l`: all fail in this sandbox — "fatal: not a git repository (or any parent up to mount point /)". .git is not synced. The owner's P75 carries the git record; nothing here can be measured.
- `cat .gitignore`:
  node_modules / docs/plan.md / dist / .env / .env.* / *.mp3 / *.zip / *.wav / *.tar.zst / .stignore / .stfolder / .obsidian / public/library/
  (no tools/parity-out/ entry — that is the line task 2 adds).
- `ls -la tools`: clip-list-measure.cjs, editor-measure.cjs, editor-parity.cjs, library/, mixer-check-out/, mixer-check.mjs, mixer-duck-diag.mjs, mixer-engine-edge.mjs, mixer-parity.mjs, mixer-parity2.mjs, mixer-try.mjs, parity-out/.
- `ls -la tools/parity-out/`: 17 PNGs (before/after clip 1366 w180/w290/w400, before/after mixer 1920/1366, mixer-library-closed-1366/1920, mixer-library-open-1366). All are generated output; task 2 deletes them and adds the folder to .gitignore.
- Unpushed commits: not measurable (no git in the sandbox).

## c) Music Duck

Storage per lane: `params.duck` for Music and `params.videoDuck` for Video, both in DEFAULT_PARAMS (src/mixPlan.js:6-15, defaults false/false); SFX has its own `sfxDuck` state (src/MixerPanel.jsx:112, restored from the snapshot at 113).
Buttons: Music MixerPanel.jsx:3744-3751 (aria-label "Duck the music under the voice", toggles params.duck); SFX 3654-3661 (toggles sfxDuck); Video 3882-3890 (toggles params.videoDuck, disabled without video audio).
Plan effect: MixerPanel.jsx:2203-2224 builds buildMixPlan({ voiceLength: voiceInfo.total, musicLength, rate, params, duck: getCombinedDuckEnv() }) and calls engine.setPlan(plan); the effect re-runs on params.
Envelope: getCombinedDuckEnv MixerPanel.jsx:862-883 (voice envelope from getVoiceDuckEnv 814-823, duckEnvelope(voice.samples, voiceInfo.rate), min with the video envelope when params.videoDuck); the engine gets it as plan.duck.
Engine chain: mixEngine.js:52-76 — voiceGain→master, musicGain→fadeNode→duckNode→master (duckNode is its own GainNode, line 56); scheduleMusic 237-270 applies the curve at `now` (254-258); duckSchedule mixPlan.js:187-196 slices frames by position; mixCore.js:56,81-82 applies the envelope to music in the export; mixExport.js:32 passes duckEnv.
Runtime probe (/tmp/duck-diag.mjs, real src/mixEngine.js + src/mixDuck.js + src/mixCore.js, 8 s voice with a 2.0-3.0 s burst at 0.5, rate 1000, music 8 s at 0.2, fake context copied from tests/mixEngine.test.mjs):

```
duck envelope: frames=800 frameSize=10 min=0.2512 max=1.0000
MUSIC duck on from 0: curve n=800 t0=0.000 dur=7.990; value at mix 2.5 = 0.251191; at mix 4.0 = 0.778928; min 0.2512 max 1.0
MUSIC duck on from 5.0: new curve n=300 t0=5.000 dur=2.990; value at abs 7.5 = 0.999798; at abs 9.0 = 0.999924; first 3 = 0.9701...
SFX duck envelope: sfx bus curve n=300 t0=5.000 (sliced at position 5.0) and n=800 t0=0.000 on a fresh play
EXPORT (voiceGain 0, music constants 0.3): max |ducked|-|unducked| = 0; strictly smaller inside the burst: true; identical outside the burst: false (release tail past 3.0 s, expected)
```

Cause table (each PROVEN / UNPROVEN / NOT THE CAUSE with the line):
- A polarity inverted — NOT THE CAUSE: mixDuck.js:52 target = duckLinear (0.2512) while active; the probe measures 0.251191, a reduction.
- B envelope time shifted or stretched — NOT THE CAUSE in the engine: mixPlan.js:191-192 slices at `position`, and the from-5.0 curve starts at t=5.000 with 300 frames and no duck behind the playhead (0.9998 at 7.5 s).
- C automation conflict on one node — NOT THE CAUSE: mixEngine.js:56 gives duck its own GainNode; nothing else writes duckNode.gain (probe: only cancel + curve, or cancel + set 1 when duck is off).
- D envelope from the wrong buffer — NOT THE CAUSE in the engine path (mixCore.js:56 builds it from the voice; the app passes the voice envelope, MixerPanel.jsx:819). The app-level buffer identity is not proven without a browser run (banned in task 3).
- E the music lane receives no envelope or reads the wrong flag — NOT THE CAUSE in the engine: the probe shows the curve on the duck node with Duck on and only a set(1) with Duck off (mixEngine.js:254-258). The app passes it (MixerPanel.jsx:2210-2219).
- F anything else the code proves — one real bug, the opposite direction: getCombinedDuckEnv (MixerPanel.jsx:877-880) includes the VOICE envelope in the min even when only params.videoDuck is on, so the music is ducked by the voice while the video duck alone is on. No line proves why the Music lane shows no duck.

Result: no cause PROVEN for "Duck does nothing on the Music lane" from the engine or the wiring; Task 3 writes SKIPPED and adds the invariant tests.

## d) The Audio library today

Mounted in MixerPanel.jsx:4059 inside the mixer view (`<AudioLibrary ref={audioLibraryRef} api={...} open={libraryOpen} onOpenChange={setLibraryOpen} logEvent={logEvent} />`), state libraryOpen at MixerPanel.jsx:110.
Wrapper CSS: App.css:388 `.mixer-library-layer { position: absolute; inset: 0; z-index: 60; pointer-events: none; }`; drawer App.css:389 `.audio-library { position: absolute; left: 50%; bottom: 0; width: min(420px, 92%); max-height: min(320px, 60%); transform: translate(-50%, 100%); visibility: hidden; pointer-events: auto; background: var(--bg-raised, #1c2025); border: 1px solid var(--line-strong, #363c45); border-radius: var(--radius-sm, 6px); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45); display: flex; flex-direction: column; overflow: hidden; transition: transform 0.22s var(--ease), visibility 0s 0.22s; }` and :is-open at 390 (translate(-50%,0), visibility visible, no visibility delay).
Every transition/animation/keyframe on it: only the transform/visibility transition on 389-390; no animation and no @keyframes in the library rules.
Shadow and colour: box-shadow 0 16px 40px rgba(0,0,0,0.45); background var(--bg-raised,#1c2025); border 1px var(--line-strong,#363c45); radius 6px; text colours var(--text-faint) / var(--text-dim).
F shortcut: the capture-phase document keydown at MixerPanel.jsx:137-156 (`event.key === 'f' || 'F'`, skips modifiers and text inputs, toggles setLibraryOpen, still toggles when the filter has focus); catalog entry src/shortcuts.js:421-427 (id mixer-audio-library, keys ['F'], text "Open or close the audio library", token "event.key === 'f'"). The tool row toggle button is MixerPanel.jsx:3966-3969 (icon-btn edit-tool, aria-pressed=libraryOpen, onClick setLibraryOpen).
Row click handlers: AudioLibrary.jsx:80 (onMouseDown selects the row; onDoubleClick previews) and :81 (the 24px play/stop button calls onPreview); there is no single-click preview — a first click only selects.
Header controls and widths: AudioLibrary.jsx:286-306 (title, folder name, count, recents/change/close icon buttons 24px, filter input flex 1, clear button, sort select 96px); drawer width min(420px,92%) at App.css:389.
Row layout: AudioLibrary.jsx:78-91 (play button 24px, canvas 120x24, used dot, name, duration, two add buttons) with CSS App.css:410-413 (height 32px, padding 0 8px, gap 6px, 1px separator).

## e) The Mixer container

Measured with a /tmp build + Playwright at 1920x1080 and 1366x768 (fresh context each, .mixer-panel-shell / .mixer-panel / .statusbar / .audio-library / .mixer-library-layer boxes and computed padding):

```
1366x768: shell top 113 bottom 677 h 564 padBottom 0; panel top 113 bottom 677 h 564 padBottom 16px; statusbar top 740 bottom 768 h 28; gap shell->bar -63, gap panel->bar -63; library layer 113..677 z 60 pointer-events none; open drawer bottom 677 == shell bottom, height 156, shadow rgba(0,0,0,0.45) 0 16px 40px 0, radius 6px; libraryBottomVsBar -63
1920x1080: shell top 113 bottom 989 h 876; panel same; statusbar top 1052 bottom 1080; gap -63; drawer open bottom 989 == shell bottom
```

The element whose bottom edge should touch the bottom bar is the shell (`.mixer-panel-shell`, 100% height of the panel) — but its bottom sits 63 px above `.statusbar` top at both widths, and the drawer is flush to that 63 px-short bottom (libraryBottomVsBar -63). The 63 px comes from the panel box: `.panel` padding 12px 14px with overflow auto (App.css:381-387) leaves the shell 63 px short of the app bottom, which ends exactly at the statusbar top (app height calc(100vh - 28px), App.css:7).
The empty VIDEO strip ("Load video") is src/VideoRail.jsx:81-98: a `<button type="button" className="video-strip" onClick={openPicker} title={title} aria-label="Load video">` holding `<span aria-hidden="true">VIDEO</span>` and a hidden file input; CSS App.css:557-559 (`.video-strip { flex: 0 0 auto; width: 32px; ... border: 1px dashed var(--line); border-radius: 0 4px 4px 0; background: rgba(255,255,255,0.015); color: var(--muted); font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; }`, `:hover` accent, `.video-strip span { writing-mode: vertical-rl; }`). It is a 32 px narrow vertical button, not a wide invitation; task 4 reuses only its dark strip / small uppercase label language.

## f) The 500 kB chunk warning

vite.config.js (8 lines) has no build object: base, plugins react(), server host/port/strictPort only. The build prints "Some chunks are larger than 500 kB after minification" for index-DAqTbatY.js 622.00 kB. One test reads the config as text: tests/viteBase.test.mjs.

## g) Tests that pin library placement, shadow, toggle, F shortcut, animation and row clicks

tests/audioLibraryDrawerSource.test.mjs, tests/audioLibraryDockSource.test.mjs, tests/mixerFolderBesideSource.test.mjs, tests/audioLibraryDrawerInteraction.test.mjs, tests/mixerBrowserPreviewSource.test.mjs (5 files; counts per file not enumerated here — task 4 greps them before editing).

## Risks

- The sandbox has no .git, so b) cannot measure git status, ls-files or unpushed commits; the owner's P75 is the record.
- Browser runs are banned in tasks 2-4 by the batch, so the app-level Duck path is proven by code reading plus the engine probe, not by a live browser run.
- The drawer's 63 px offset is measured, but which ancestor contributes the last 39 px of it is not isolated without another measurement.
- The engine probe uses a fake context; real AudioParam curve semantics and audible duck are unproven here.
- ChunkList.jsx is not rendered by App.jsx, so the App.jsx pause/pauseReason declarations are dead in the app but pinned by two tests.

## Proposal (tasks 2-4)

- Task 2: remove exactly the 13 flagged declarations/params at their lines (AudioLibrary.jsx 24,25,58,117-move,159,277-ref; audioLibraryScan.js:15; App.jsx 182,1631,1632,2392,2393), retarget pausesWiringSource.test.mjs and chunkRowSource.test.mjs to the new state and name them; add build.chunkSizeWarningLimit 700 with the comment to vite.config.js; add tools/parity-out/ to .gitignore once and delete the 17 PNGs; tools/editor-parity.cjs stays and is listed for an explicit git add.
- Task 3: SKIPPED for a fix (no proven cause), add tests/mixDuckMusic.test.mjs with the five invariants; do not touch mixEngine/mixPlan/mixDuck/mixCore/mixExport/MixerPanel.
- Task 4: replace the drawer with a `.mixer-library` absolute wrapper at the bottom of the element whose bottom edge is the statusbar top (the app/columns box, negative margins if needed), a 28px `.lib-bar`, a `.lib-body` grid-rows 0fr/1fr 220ms transition, rows 32px with wide names and one-click preview, remove the tool row toggle at MixerPanel.jsx:3966-3969, the close x and the duplicate chevrons, keep F (137-156) and Escape (AudioLibrary.jsx:309), hide the panel by default and save only sort. Retarget the five test files named in g), retiring only placement/shadow/toggle/animation assertions per the batch exception, max 40 edits.