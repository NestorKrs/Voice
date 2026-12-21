# Handoff — Audio library drawer (Mixer overlay)

Status: 0.2.357-beta, 2569/0 after final npm test; Counter 1. No scheduler, wiring, speech, player, mix engine, clip-play, cut/trim/fade/loop/duck/export or pointer/zoom logic touched.

## What was done
- Audio library redesigned as a hidden overlay drawer: closed means not rendered (returns null), opens outside the Mixer grid flow as the last child of .mixer-panel in a .mixer-library-layer wrapper with position: absolute.
- MixerPanel.jsx: libraryOpen starts false (not restored from storage); storage write of open removed; sort-only persistence stays in AudioLibrary.jsx under voice.mixerLibrary; toggle button (edit-tool, aria-label "Audio library") focuses filter input on open and regains focus on close; Escape inside drawer closes only the drawer via onKeyDown with preventDefault + stopPropagation.
- AudioLibrary.jsx: two-row compact header (28px rows), folder name + count ellipsis line, icon buttons Recent folders (clock SVG), Change folder, Hide library (x); chevron buttons removed; rows 32px, preview 24px, waveform 72x20, name 13px ellipsis, duration mono 12px replaced by add buttons on hover/selected; Escape handler on drawer root.
- App.css: .audio-library drawer rule (right 12px, bottom 12px, width min(380px,40%), max-height min(320px,55%), z-index 60, bg-raised, line-strong border, radius-lg, pop shadow, flex column, overflow hidden); .mixer-panel position: relative; .mixer-panel.lib-dragging .audio-library opacity 0.35; .edit-timecode white-space nowrap + min-width max-content; .lib-row height 32px padding 0 8px; .lib-wave 72x20; .lib-add 24px; old dock flex/height rules deleted.
- Tests: tests/audioLibraryDrawerSource.test.mjs (new, 9 assertions); retargeted tests/audioLibraryDockSource.test.mjs, tests/mixerFolderBesideSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs for drawer placement and sort-only storage.

## Verified
- Unfiltered npm test: 2569 pass, 0 fail, 10 suites (~23 s).
- node --check on changed .mjs files: OK.
- Build check not run in sandbox (owner runs vship); CSS/JSX edits follow existing patterns.

## Not verified — the owner must test live
- Browser proof at 1920/1600/1366/1280/1024: lane frames unchanged when drawer opens (P1), timecode one line (P2), default hidden (P3), toggle/focus/Escape (P4), drawer geometry and zero lane overlap (P5), content rows/filter/sort/preview pixels (P6), no off-origin requests (P8).
- P7 interaction regression (add buttons, drag, preview coordination) where implemented.
- Save before/after PNGs in tools/parity-out/.

## Known gaps
- Real audio output and real OS drag are UNPROVEN by design (browser harness uses generated WAV bytes and injected showDirectoryPicker).
- Build not run in sandbox (no network); owner's vship build is the final gate.

## Live-test list
- Library closed: no drawer in DOM, lane frames unchanged. Library open: drawer at bottom-right of Mixer root, zero overlap with lanes, timecode one line.
- Toggle: click opens drawer with focus in filter input, aria-pressed true; click closes, focus back on toggle; Escape inside drawer closes drawer only, Mixer stays open; Escape outside closes Mixer.
- Change folder fills list from fixture; filter and sort work; preview canvases show non-flat pixels after 2s; row height 32px, header rows 28px; Recent folders/Change folder/Hide library buttons exist once each.

## Open decisions
- None.

## Batch 20261220-2 (audio library)
- Task 1 (read-only): DONE (docs/audio-library-diagnosis.md). Task 2: DONE (pure modules). Task 3: DONE (this task — drawer replaces dock, 3 dock tests retargeted, 1 new source test). Tasks 4-5: superseded by this drawer redesign.

## Previous batches
- 20261221-1 tasks 1-5 DONE (0.2.355-beta, 2546/0); 20261220-1 tasks 1-5 DONE (0.2.354-beta, 2536/0).

- No git in the sandbox (.git is not synced); the owner commits from his machine. Nothing outside /workspace/voice was written.
