# Handoff

Date: 2026-12-15. Version: 0.2.323-beta. Backup counter: 1 in docs/backup-log.md (no BACKUP DUE).

## What was done

Bug-fix batch for six Mixer reports, one PATCH 0.2.321 -> 0.2.322: (1) the video strip picker copies the FileList with Array.from before resetting the input, so clicking Load video and choosing one file loads it instead of showing "Drop one video file at a time."; (2) the engine effect depends on voiceInfo and musicInfo only, because redraw is a canvas draw trigger and closing/reloading the engine on every timeline resize reset the playhead and stopped playback (the cause of the size-slider and folder-panel resets); (3) the dock gets a measured margin-top to the voice lane top and .mixer-timeline-column wraps, so the dock starts on the lanes instead of above them and opening the folder panel cannot squeeze the lanes to zero; (4) pushing a clip clears the restored session, closes the clip editor and opens the Mixer with the clip on the voice lane; (5) the range overlay has pointer-events: none (its Zoom button auto), so SFX and music can be selected and dragged while the range is on. Tests: new and retargeted source scans in mixerVideoDockSource, mixerVideoPanelSource, mixerTrimHandlesSource, mixerSfxLaneSource, mixerPushSource, mixerSessionSource and mixerRangeSnapZoomSource. Bookkeeping 0.2.321 -> 0.2.322, one CHANGELOG entry, backup counter 2 -> 3. Scope correction: docs/lessons.md was reverted to its original two lines because the task did not require it; it is not in the changed-file set.

20261215-2 (0.2.323-beta): E4 step 5 quick version, one pure move out of App.jsx by the fixed rule (A = Text panel icon row -> src/TextIconRow.jsx); B none, so Task 3 SKIPPED. Task 1 map DONE (docs/reader-step5-map.md, 62 lines); Task 2 move A DONE (App.jsx 2811 -> 2797, 16-line block to one element plus one import, body diff empty, 2 retargets); Task 3 move B SKIPPED (no second qualifying candidate); Task 4 move tests DONE (tests/refactorMoves.test.mjs 82 -> 94, one move test, npm test 2326/0/10); Task 5 handoff DONE (this file, docs/codebase-map.md 147, docs/refactor-handoff.md 114, docs/batch.md Status, package.json 0.2.322 -> 0.2.323, one CHANGELOG Move line, backup counter 0 -> 1).

## Verified here

- Full npm test: 2326 pass, 0 fail, 10 suites (tee'd to /root/outbox/review/20261215-044836/npm-test.txt).
- Focused source scans: refactorMoves.test.mjs 94 lines with one new TextIconRow move test; auditLeftoversSource.test.mjs 55 lines with the new textIconRow read (3c lines 38-39 retargeted); clipEditorSource.test.mjs 753 lines with the new textIconRowSource read (the disabled={!canStart} assertion retargeted).
- node --check: the three changed .js/.mjs files ok; the .jsx and .css cannot be checked here, the owner's vship build is the real check.
- App.jsx duplicate check: only the known `const chunks` false positive; `commit` no longer in the file.
- Wiring proof: App.jsx imports TextIconRow from './TextIconRow.jsx' and renders it once; TextIconRow.jsx exports it and contains none of useState/useEffect/useRef/memo/fetch/requestSpeech; the 16-line block diff against /tmp/blockA.txt (leading indentation normalized) is empty.
- Order proof: the element sits where the div was, the import is next to the other component imports, and the new move test fails if the block is pasted back into App.jsx (the absence assertion).

## Owner must test live

1. Load a video via the empty strip's Load video button and pick one file: it must load, not show the drop-one message. Then replace and remove, and load another.
2. Play the mixer, drag the video size slider: playback must continue and the playhead must stay. Open/close the folder panel with F while playing: the playhead must not reset.
3. Load a video and check the dock starts at the voice lane top, not above the lanes; with the folder panel open and a narrow window, confirm the lanes do not collapse to zero.
4. Push a clip from the clip editor: the clip editor must close and the Mixer must open with the clip on the voice lane, not in the chunk dropdown.
5. Turn the range on and select/drag SFX and music: selection and drag must work.
6. Rebuild with the owner's vship build (the .jsx/.css cannot be compiled here) and live-check 1-8; expect 0 lint warnings.
7. The .jsx build and the rebuilt app are unproven here; the owner's build is the real check.
8. Live-check the moved Text panel icon row: Start Reading, the three stats, Load file, Clear text, Toggle text fullscreen, and the hidden file input's accept; confirm the row looks and behaves as before, the Requests counter never changes, nothing else on the page moves or changes, and no new lint warnings.

## Known bugs

- None known in code after this batch. Unproven until live: the .jsx compile, the rebuilt app and the live mixer behaviors above.
- Known breakage after 0.2.313: a few behaviours were reported broken after 0.2.313; this batch fixed the six reported here, but the older list is unchanged.

## Open decisions

- The dock is aligned to the voice lane top with its content height; the owner described "from the voice lane to the video lane". If they want the dock bottom pinned to the video lane bottom, that is a follow-up.
- The clip push closes the clip editor and opens the Mixer; if the owner wants the editor to stay open behind the mixer, that is a follow-up.
- The range overlay pointer-events fix is CSS-only; if selection still fails live, the next step is the range drag handlers.

## Next steps

1. Owner runs lint and the vship build, live-checks items 1-8, then commits (vship for code/tests/config, vdocs for docs).
2. Backup counter is 1; the owner's backup message resets it.
3. If any live check fails, send the status-bar line and the panel; the next batch fixes that path.

## Files not yet committed

Carried over from batch 20261215-1 (still uncommitted on the P75): src/App.jsx (2797, includes this batch), tests/auditLeftoversSource.test.mjs (55), tests/refactorMoves.test.mjs (94), tests/clipEditorSource.test.mjs (753), docs/refactor-handoff.md (114), docs/reader-step5-map.md (62, new), docs/codebase-map.md (147), docs/batch.md (37, Status line changed).

This batch: src/TextIconRow.jsx (19, new), package.json (22), CHANGELOG.md (1363), docs/backup-log.md (111), docs/handoff.md (this file).