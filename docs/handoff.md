# Handoff — 20261220 Editor unification, pass 2 (structure)

Status: 0.2.356-beta, 2569/0 after the final bookkeeping; batch 20261220-2 HALTED at task 3 (removing the popup breaks 30 mixerBrowser* tests plus 8 mixerVideoSource tests, over the batch's 20-test rewrite cap), tasks 1-2 DONE, 3 HALTED, 4-5 NOT RUN. Counter 3. Earlier batches: 20261221-1 tasks 1-5 DONE (0.2.355-beta, 2546/0); 20261220-1 tasks 1-5 DONE (0.2.354-beta, 2536/0); 20261219-2 tasks 1-5 DONE (0.2.351-beta); 20261219-1 tasks 1-5 DONE (0.2.348-beta). No scheduler, wiring, speech, player, mix engine, clip-play, cut/trim/fade/loop/duck/export or pointer/zoom logic was touched.

## Batch 20261220-2 (audio library, halted at task 3, 0.2.356-beta)

- Task 1 (read-only): docs/audio-library-diagnosis.md (80 lines, under 130) with answers a-h, Risks (8) and Proposal (12). The popup is src/MixerBrowser.jsx (506 lines) triggered by .mixer-folder-rail-btn in MixerPanel.jsx:3646-3653 and portaled at 4116-4130; IndexedDB DB 'voice-mixer-browser'/store 'roots'/key 'root' plus 'recents'; audio-only, 500 per folder; one HTMLAudioElement preview.
- Task 2: new pure src/audioLibrary.js (57 lines), src/audioLibraryScan.js (45) and src/peakQueue.js (99), all under 110; tests/audioLibrary.test.mjs (8), tests/audioLibraryScan.test.mjs (7), tests/peakQueue.test.mjs (9) = 23; npm test 2569/0; node --check OK. The app does not import them; audioLibraryScan.js imports audioLibrary.js internally, so the batch's literal exit-1 grep over src finds that one line and the exit-1 expectation does not hold.
- Task 3: HALTED before any dock edit. Removing src/MixerBrowser.jsx and its CSS breaks 30 tests in the six mixerBrowser* files plus 8 in tests/mixerVideoSource.test.mjs (all read the file) = 38, over the batch's 20-test rewrite cap. No dock, no retargeting, no MixerPanel/App.css edit; the old popup stays.
- Task 4: NOT RUN (depends on 3). Task 5: NOT RUN; docs/audio-library-browser-proof.md was not created.
- Task 6: this handoff, docs/audio-library-plan.md, and 3-line notes in docs/editor-unify-plan.md and docs/ui-redesign-plan.md; version 0.2.356-beta, CHANGELOG 0.2.356-beta, backup-log counter 3.

## What was done

- Task 1 (read-only): docs/editor-structure-diagnosis.md (100 lines, under the 130 limit) with answers a-j, Risks (max 8) and Proposal (max 12) for tasks 2-5. It records that the "collapse square in the Reader head" premise is wrong (only .text-panel-collapse at App.jsx:2514) and that no audio popup exists.
- Task 2: --lane-head-w declared once on .app (App.css root, 208px) and used by the Mixer's ruler-row, ruler-spacer, track-row, playhead-layer and range-area; .edit-lane-head is one shared rule applied to all four Mixer lane heads and the clip editor's VOICE head (label + total duration, no slider/mute); the clip timeline is a two-column grid (clip-timeline-grid/clip-lane-left/clip-lane-right, ruler spacer + VOICE head left, timecode/ruler/waveform right). New tests/editorLaneHeadSource.test.mjs (4).
- Task 3: new src/markerOverlay.js (pure, numbered over the whole sorted list, view-filtered, no mutation); App.jsx loads the saved markers read-only per Mixer scope with the same store/key and passes cutMarkers to MixerPanel; the voice lane renders .edit-cutmarks/.edit-cutmark from markerOverlay at the current view; App.css one shared rule set with pointer-events none. New tests/markerOverlay.test.mjs (5) and tests/mixerCutMarksSource.test.mjs (3).
- Task 4: switchStudio(target) in App.jsx drives the Mixer, Clip editor and Script tabs (closes the other mode and opens the target in one click); the other-mode reason is gone from those two segments and their real reasons (playing, no ready, mobile, download) stay; the existing openMixer(force) flag covers the same-event stale read, so no new opener argument was needed (see Unsure). New tests/studioSwitchSource.test.mjs (2) and retargeted headerSwitchFrontPageSource, editorMixerSwitchSource, studioTabsSource, studioTextDrawerSource, clipEditorSource and mixerLayoutSource assertions.
- Task 5: narrow clip list -- .clip-list is a container (container-type: inline-size) and @container (max-width: 700px) shrinks the name column to minmax(120px, min(320px, 40%, calc(100% - 324px))), hides the times span (7th child) and keeps --clip-actions-w on .clip-select-all; new tests/narrowClipListSource.test.mjs (2). The audio popup step is SKIPPED (no popup); no rule was invented. The Mixer group already existed and was verified by the existing token test; no duplicate group was added.
- Bookkeeping: version 0.2.354-beta, CHANGELOG entry, backup-log counter 1 + row, this handoff, editor-unify-plan and ui-redesign-plan updated.

## Verified

- Unfiltered `npm test`: 2569 tests, 10 suites, 2569 pass, 0 fail, 0 cancelled/skipped/todo (~24 s).
- Task 2 new files: src/audioLibrary.js (57), src/audioLibraryScan.js (45), src/peakQueue.js (99), all under the 110-line cap; tests/audioLibrary.test.mjs (8), tests/audioLibraryScan.test.mjs (7), tests/peakQueue.test.mjs (9); node --check OK. The app does not import them; audioLibraryScan.js imports audioLibrary.js internally.
- `npx vite build --outDir /tmp/dist-check --emptyOutDir` succeeds (only the pre-existing >500 kB chunk warning).
- node --check / build on the new .js and the edited .jsx/.css; the JSX/CSS build compiles.
- Retargeted tests: headerSwitchFrontPageSource, editorMixerSwitchSource, studioTabsSource, studioTextDrawerSource, clipEditorSource, mixerLayoutSource, mixerPushSource, mixerSourcesSource, mixerShellSource, mixerTrackRowsSource, mixerTrackLayoutSource, mixerTrackHeadersSource, mixerVideoLayoutSource, mixerRangeSource, mixerTimelineSource, mixerVideoRailSource, clipListSlideSource, clipRowLookSource and the new editorLaneHeadSource, markerOverlay, mixerCutMarksSource, narrowClipListSource and studioSwitchSource.
- Not browser-measured: no post-change browser run (the harness exited 2 before these edits and was not re-run); the lane header alignment, the cut marks' left edges and the 1024 clip-list containment are not proven by numbers here. The owner's vship build and live browser are the real check.

## Not verified — the owner must test live

- The lane header column aligned with the Mixer's and the ruler/waveform in the same position at five widths, and clicks/drags on the ruler still landing under the pointer.
- The cut marks appearing in the Mixer voice lane after cutting in the clip editor, following zoom/scroll, and not intercepting lane clicks.
- The one-click Clip editor <-> Mixer switch keeping the scope and the exact disabled titles when there is no audio.
- The 1024 clip rows staying inside the list with the delete button visible and the Select all switch aligned.
- The audio dock was not built (batch halted at task 3); the old popup still exists and behaves as before.

## Known gaps

- Mixer settings are not saved (trim, fades, offset, loop, duck); one shared timeline with the clip list docked under the lanes, the video lane preview in the same layout, canvas colours from CSS variables for the rest of the app, a signature motion piece and palette tuning are still open.
- The opener optional argument was not needed (the existing force flag covers the stale read). The old popup is still src/MixerBrowser.jsx; the dock was not built.
- The 1024 non-portrait Mixer dock height remains the pre-existing media-query height.
- The audio dock, drag, preview, in-use dots and browser proof were not built (halted at task 3); the 38 tests that read src/MixerBrowser.jsx still pin the old popup, which is why the batch stopped.

## Live-test list

- Clip editor: a VOICE header column on the left with the label and total duration, aligned with the Mixer's; the ruler and waveform sit where the Mixer's do; clicks/drags on the ruler still land under the pointer; after cutting in the clip editor and switching to the Mixer, amber numbered cut marks appear in the voice lane at the right places, follow zoom/scroll, and clicks in the lane still work; the switcher goes Clip editor <-> Mixer in one click, keeps the scope when it can, and the segments are disabled with their exact reason when there is no audio; at ~1024 with the Script panel open the rows stay inside the list, the delete is visible and the Select all switch lines up; the keyboard shortcuts panel shows the Mixer group with only working keys; cuts, fades, markers, M, scrub, trim, loop, duck, file drop, video and export work as before; the Script view, chunk strip and Tag library are unchanged; the Requests counter never changes.

## Open decisions

- None new; the batch made every design decision. The pass 2 structure order and the popup step remain as listed in the batch.

- No git in the sandbox (.git is not synced); the owner commits from his machine. Nothing outside /workspace/voice was written.

## Batch 20261221-1 (clip editor parity, 0.2.355-beta)

- Task 1 (read-only): docs/editor-parity-diagnosis.md (90 lines, under 120) with answers a-h, the parity table, Root causes and Proposal; tools/editor-parity.cjs (new) and 16 before PNGs in tools/parity-out/.
- Task 2: Script head one line/fixed 32px/220px label hide (App.css), highlight 4px/0 0.15em, Select all label+switch 8px at the right end, no head square existed (none removed), new tests/clipEditorHeadFixSource.test.mjs (4), 2 assertions retargeted (clipEditorSource gap 12->8, stats selector after the last rule); npm test 2546/0.
- Task 3: one lane head rule and one ruler rule set (.mixer-ruler gets edit-ruler, its height/background moved to the shared rule), 6px ruler-to-frame gap in both editors, .edit-ruler-playhead painted through a ref in paintPlayhead (display block when inside), new tests/editorParityRulerSource.test.mjs (3), 13 assertions retargeted across 10 files; npm test 2546/0.
- Task 4: browser proof at 1920 and 1366, Script saved/180/400, after-*.png in tools/parity-out/; items 1-7 PASS, item 8 partial (ruler-to-frame 6 and lane head offsets PASS, absolute tool-row distance DEFERRED), item 9 editor-measure 140/140 PASS; Part B fixed the overlay display (block when inside) and the head scrollWidth overflow (stats shrink/ellipsis); docs/editor-parity-proof.md (60 lines). Three Task 4 builds were needed (Part A + two Part B fixes), one over the batch's two-build cap; the final build is /tmp/dist-check and the proof is on it.
- Task 5: this handoff, editor-unify-plan.md and ui-redesign-plan.md updated; version 0.2.355-beta, CHANGELOG 0.2.355-beta, backup-log counter 2.
- Verified: npm test 2546/0; tools/editor-measure.cjs SUMMARY 140/140 PASS; editor-parity harness exit 0 with after-*.png; build clean.
- Known gaps: item 7 outside-view hide is a code path only (the wave click cannot seek outside); item 8 absolute tool-row distance is Mixer-only layout; the Find icon in the Script head measures 28x2 (pre-existing, not introduced); audio output, real OS drag and export are UNPROVEN; the Mixer old popup was not open, so no popup-caused DEFERRED rows.
- Live test: clip editor Script head stays one line at every width (label hidden under ~220, chevron always works), highlight reads as one passage per line, no small square button in either head, Select all label sits next to its switch at the right end, VOICE header matches the Mixer, the clip ruler is a 6px-attached band with a coral line through it that follows the playhead/zoom; compare before/after PNGs in tools/parity-out/; cuts, fades, markers, M, scrub, undo/redo, zoom, trim, loop, duck, file drop, video and export work as before; the Script slide and handle drag still work; the Requests counter never changes.
