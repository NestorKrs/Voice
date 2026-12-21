# Handoff — voice 0.2.362-beta: batch 20261221-4

Date: 2026-12-22
Version: 0.2.362-beta. Counter 1 (incremented by the bookkeeping message).
Scope: batch 20261221-4 (six tasks). No scheduler, wiring, speech, player, mix engine, clip-play, trim/fade/loop/duck/export or pointer/zoom logic touched beyond the named panel, lane-header, hover and sentence-cut pipeline.

## What was done
- Task 1: docs/panel-clip-diagnosis.md (read-only, 72 lines) with the panel-width, clipping and overlap diagnosis. DONE 0.2.362-beta.
- Task 2: panel mode order, collapse, drag cleanup, widths and the single fixed switch. DONE 0.2.362-beta.
- Task 3: Voice lane header tools and the shared src/scopeParts.js Part buttons component. DONE 0.2.362-beta.
- Task 4: src/sentenceCuts.js pure cuts module, the ClipEditor wiring and its tests. DONE 0.2.362-beta.
- Task 5: hover hints shortened to at most three words, aria-labels and behaviour kept, tests/hoverHints.test.mjs added, source tests retargeted. DONE 0.2.362-beta.
- Task 6: docs/handoff.md, docs/clip-editor-handoff.md and docs/lessons.md updated. DONE 0.2.362-beta.

Skipped: none. Halted: none.

## Verified
- npm test: 2616 pass, 0 fail (final run at 0.2.362-beta after the bookkeeping).
- npx oxlint src: exit 0, no warnings or errors.
- Build to /tmp/dist-check clean.
- Browser: no live browser run for this batch; the owner's vship build and live app are the final gate.

## Not verified — owner must test live
- Panel switch order, collapse, drag cleanup and widths at the three widths; the lane header tools and Part buttons; sentence cuts in the Clip editor; hover labels and the source scanner's coverage.
- Build and live app via the owner's vship on the P75 (final gate).

## Owner live-test list
1. Script, Clip editor, Mixer, then back, in several orders, with panels swapped and not swapped: nothing goes blank.
2. Collapse the Script panel and open it again.
3. Swap panels in the clip editor: the editor stays wide; narrow the window and check nothing scrolls sideways.
4. Drag the editor onto the script text, drop, and also cancel with Escape: no highlight stays.
5. Switch order reads Script, Clip editor, Mixer.
6. Voice lane header holds the tools, lined up like the Mixer lanes.
7. Part buttons work in the clip editor and Mixer; "All" joins the parts; no dropdown.
8. Sentence cut: play across each cut; no word is split.
9. Hover around the app: hints are short or absent.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner reviews the diff, runs vship ("<version>: <message>") which runs lint, build and tests, then commits.

## Files not yet committed
- src/App.jsx, src/App.css, src/ClipEditor.jsx, src/MixerPanel.jsx, src/ProjectsCard.jsx, src/AudioLibrary.jsx, src/ChunkSizeCard.jsx, src/chunkRow.jsx, src/MixerVideo.jsx, src/PlayerBar.jsx, src/scopeParts.js (new), src/sentenceCuts.js, src/panelWidths.js, src/theme.css (new).
- tests/audioLibraryBarSource.test.mjs, tests/auditLeftoversSource.test.mjs, tests/chunkRowSource.test.mjs, tests/chunkStripSource.test.mjs, tests/clipEditorGatingSource.test.mjs, tests/clipEditorSource.test.mjs, tests/clipShortMarkSource.test.mjs, tests/clipSrtSentencesSource.test.mjs, tests/editorCleanupSource.test.mjs, tests/editorHeadSource.test.mjs, tests/editorMixerSwitchSource.test.mjs, tests/headerSwitchFrontPageSource.test.mjs, tests/libraryLayoutSource.test.mjs, tests/mixLoopDuckFix.test.mjs, tests/mixerAutoloadSource.test.mjs, tests/mixerBarControlSource.test.mjs, tests/mixerBlocksSource.test.mjs, tests/mixerBrowserSource.test.mjs, tests/mixerDragOffsetSource.test.mjs, tests/mixerEffectsWiringSource.test.mjs, tests/mixerExportSource.test.mjs, tests/mixerFadeHandlesSource.test.mjs, tests/mixerFadeStripSource.test.mjs, tests/mixerFullWidthSource.test.mjs, tests/mixerFxButtonsSource.test.mjs, tests/mixerHeadControlsSource.test.mjs, tests/mixerHeadGroupSource.test.mjs, tests/mixerLayoutSource.test.mjs, tests/mixerPushSource.test.mjs, tests/mixerRangeSource.test.mjs, tests/mixerReadabilitySource.test.mjs, tests/mixerScopeSelectSource.test.mjs, tests/mixerSfxExportSource.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerShellSource.test.mjs, tests/mixerTrimHandlesSource.test.mjs, tests/mixerVideoPortraitSource.test.mjs, tests/panelSwitchSource.test.mjs (new), tests/panelWidths.test.mjs, tests/projectsUiSource.test.mjs, tests/readerIdleSource.test.mjs, tests/scopeParts.test.mjs (new), tests/scopePartsSource.test.mjs (new), tests/sentenceCuts.test.mjs, tests/srtExportSource.test.mjs, tests/stopResumeFlow.test.mjs, tests/studioSwitchSource.test.mjs, tests/studioTabsSource.test.mjs, tests/studioTextDrawerSource.test.mjs, tests/hoverHints.test.mjs (new).
- docs/handoff.md, docs/clip-editor-handoff.md, docs/lessons.md, docs/batch.md, docs/panel-clip-diagnosis.md, package.json, CHANGELOG.md, docs/backup-log.md; review packet under /root/outbox/review/20261221-4/.