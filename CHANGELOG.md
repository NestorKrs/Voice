## 0.2.386-beta - 2026-12-28
- Settings panel review fix: raise the settings drawer z-index from 30 to 80 so it covers the Mixer audio-library overlay (z-index 70) when both are open, while staying below the shortcuts panel (110) and fullscreen controls (102).

## 0.2.385-beta - 2026-12-28
- Settings panel: the drawer background now matches the app background, the mini-settings icon and close button are removed from the panel head, rows are more spaced out, the drawer fully covers the Mixer when both are open, and the Setup tab groups the API key and the Tag library / URL sections into cards with their buttons.

## 0.2.384-beta - 2026-12-28
- Mixer: the panel grip is not draggable or keyboard-movable while the Mixer is open; it is marked disabled with a short title and accessible label, and the Reader grip keeps its drag and Alt+Arrow move.

## 0.2.383-beta - 2026-12-28
- Audio library: the row's add-to-mix plus button now sits at the left where the play button was, and the redundant play button is gone because clicking the row already toggles the preview; the row keeps its 32px height, 120x22 waveform, 48px duration column and the 24px add button.

## 0.2.382-beta - 2026-12-28
- Mixer: the live preview engine now receives the VOICE lane gain (new mixEngine setVoiceGain, wired from params.voiceGain), so the voice mute button and lane volume level the preview instead of only the UI; the video lane volume setter allows the slider maximum 1.5 instead of clamping at 1, and the export uses the same ceiling; SFX clip drops resolve the target lane by lane rectangle instead of elementFromPoint, which kept returning the dragged block's own lane and stopped the drop leaving its lane, and the drop pre-check now carries the target track.

## 0.2.381-beta - 2026-12-28
- Mixer: per-track Duck now derives the voice envelope from existing clip/track flags; only flagged clips receive it in playback and export, while video Duck remains an independent optional envelope combined by minimum for ducked clips.
- Mixer: restored videos re-split from the saved File unless video audio was removed; decode failures preserve their exact reason in the Mixer and status bar. Fresh-load null-audio root cause was not proven.
- Mixer UI: the grip remains draggable and keyboard-movable, VOICE/VIDEO labels sit above full-width slider rows, track numbers are visually hidden but retained in accessible labels/titles, and the six-track/lane-height/loop layout is unchanged.
- Tests: per-track envelope wiring, restored track Duck state, export duck behavior, grip behavior, header layout and restored video split are covered; `npm test` baseline 2703 pass / 0 fail / 11 suites.

## 0.2.380-beta - 2026-12-27
- Settings: Reading/Audio/Projects/Setup tabs with Tag-library rows, a fixed Save settings footer on Audio and Setup, project rows with one meta line, Recall and a Forget trash icon, and a full-width phone panel. Gear opens/closes in all views and closes the Tag library/Models; Escape closes only Settings; clicks outside do not. Save settings handler, storage keys, defaults, ranges and apply timing unchanged.

## 0.2.379-beta - 2026-12-27
- Mixer: clips on the six SFX/music track lanes can now be dragged onto another track. The target lane highlights while dragging, the drag preview's danger flag validates placement on the target track, and the drop commits the clip to the target track. mixClips.validatePlacement now checks a track change against the target track instead of the clip's current track, so dropping onto an occupied track is refused with an exact reason.
## 0.2.378-beta - 2026-12-27
- Mixer: the six SFX/music track headers now put the mute, Duck and Loop icons and the volume slider on one line (Duck/Loop moved into the header as a tools slot, volume slider shortened to fit); the track lane stays a single full-width row and the video row still stacks its buttons under its header.

## 0.2.377-beta - 2026-12-27
- Batch 20261227-6: fixed remaining Mixer defects — playhead and collapsed VIDEO strip now reach track 6 (was track 2) via the last-lane measurement; VOICE and VIDEO headers keep their full labels (no more 'V.' truncation); trim/fade handles return at 48px width (was 24px); new 'No room on any track here.' refusal in mixClips.js when no track can accept a library add; boolean inert attribute on the library list (React warning gone); retargeted mixSession, mixerBoxOnlySfxSource, lintConfig, mixerVisualSource, clipEditorHeadFixSource, editorLaneHeadSource, mixerBatch20261213_5Source, audioLibraryBarSource, audioLibraryDockSource tests to the current code; shortened Duck/Loop/AudioLibrary titles to at most three words per the hover rule. Full npm test 2550 pass / 136 fail (136 unique names; pre-existing old-structure assertions from batch 20261227-5).

## 0.2.376-beta - 2026-12-27
- Batch 20261227-5: the Mixer store gained the missing putBackup so prepareSave can back a version 1 mix aside before a version 2 write (the owner's "the store has no backup" error is gone; the backup is byte-for-byte, never in the mix list, never overwritten, never deleted, and a failed backup writes nothing and keeps the reason); the six tracks now share one box inside the old two-lane space, with one-line headers (number, 24px mute, volume, percent) and the Remove/Duck/Loop/Replace video controls in the lane caption. Retargeted 13 layout assertions that pinned the old grid/three-lane/header markup; each named in the report. Full npm test 2546 pass / 140 fail (140 unique failing names) in the fresh final run; that run supersedes the earlier 2509/179 raw.

## 0.2.375-beta - 2026-12-27
- Batch 20261227-4: Mixer auto-load now retries when the scope becomes ready (was latched on the first scope, so a voice generated after the Mixer opened stayed unloaded); lane count is derived from the rendered lanes (was hardcoded 3) and the lane area scrolls with a 44px row floor; five mixerPresent calls now pass (items, tracks, range) so undo/redo do not skip an entry. Retargeted 8 assertions that pinned the old mechanism. Full npm test 175 fail (same as before), oxlint 14 warnings (same, 0 new), build clean.

# Changelog

## 0.2.374-beta - 2026-12-27
- Mixer save crash: MixerPanel.jsx now imports buildV2Record, prepareSave and restoreV2 from mixSaveV2.js (they were called without the import, so the first save threw "prepareSave is not defined"); new tests/mixerPanelClipsImports.test.mjs fails on a clips-engine name used without its import or declaration; full npm test 2726/0/11.

## 0.2.373-beta - 2026-12-23
- Batch 20261223-5 stage 3: the MixerPanel adapter removal was halted before editing (panel 4137 lines, ~140 old-state references); docs/handoff.md and docs/codebase-map.md updated; full npm test 2725/0/11.

## 0.2.372-beta - 2026-12-23
- Batch 20261223-4 task 2: new pure src/mixClips.js (six-track clip and track rules, one validatePlacement, edits returning {list, error}) and tests/mixClips.test.mjs (28 tests).
- Batch 20261223-4 task 3: new pure src/mixClipPlan.js (crossfadePoints and buildClipPlan with equal-power crossfades, effective fades and rejections) and tests/mixClipPlan.test.mjs (10 tests).
- Batch 20261223-4 task 4: new pure src/mixClipsSave.js (v1/v2 migration, music on track 1, effects on 2/3 by packRows, warnings) and tests/mixClipsSave.test.mjs (9 tests).

## 0.2.371-beta - 2026-12-23
- Clip editor: the three tools (Loop, Cut at pauses, Remove all cuts) sit at the bottom of the lane column, the clip length is flush to the lane's right edge with no gap, and the Selected count shows n/N without the summed duration with a fixed width, so Select all no longer shifts the row.

## 0.2.370-beta - 2026-12-23
- Clip editor: loop icon uses the shared play-active class and highlight rule so it matches the Mixer; X also deletes the selected marker; the Select all group sits next to the Selected n/N counter; the clip length moved from the lane header to the row's right end in teal.

## 0.2.369-beta - 2026-12-23
- Task 1: Mixer download works without music — removed music gate from mixExportDisabledReason and onDownloadMix; file name base uses 'voice' when no music; totalSec = range ? max(voiceSec, range.outSec) : voiceSec. No music with effects and video audio works; longer music does not lengthen the file.
- Task 2: Clip editor controls overhaul — removed blade tool (button, sliceMode state, B key, right-click, .slice CSS, shortcuts, empty hint); trash button becomes X (same SVG as Mixer Remove), removes all cuts in one undo step; cut at pauses replaces cut at sentences (findSilences with CUT_MIN_PAUSE_SEC=0.3, skip within 0.2s of existing cut or start/end, one undo step, message "Added N cuts at pauses." or "No pause of 0.3 s or longer."); three buttons (Loop, Cut at pauses, X) moved to bottom of voice lane header; Select all switch replaced with round button matching .clip-select column (dot/dash/empty states).
- Task 3: Faster clip editor with cache + soft tab fade — loadEditor caches decoded audio keyed by scope + cache keys, returns instantly on match (log "Clip editor ready: N ms (cached|decoded)"), cache cleared in handleClearCache; @keyframes view-in (opacity 0 to 1, 140ms ease-out) on .mixer-panel, .clip-editor, and .reader-panel when neither editor nor Mixer is open; reduced-motion rule covers it.
- Task 4: Read-only lane merge plan — new docs/mixer-lane-merge-plan.md analyzing SFX vs music model, limits, ducking, saved data migration, 9 pinned tests, 5 proposed batches, risks and owner questions.

## 0.2.368-beta - 2026-12-22
- Fix: Mixer range handles — the ruler gets `pointer-events: auto` so handles receive pointer events, and each handle gains a `::before` hit-area inset (-14px top, -3px sides) for reliable dragging; added source test.
- Cleanup: consolidated duplicate 0.2.365/0.2.366 CHANGELOG headings; simplified LaneHeader volume calc; removed unused ModelsPanel onClose, MixerPanel selectedVoice, and dead sfxRows const; retargeted one source test.

## 0.2.367-beta - 2026-12-22
- Fix: Models panel — rows are disabled only while audio is actually playing, provider tabs stay clickable, a pick saves provider and voice under the open tab (a pick was sending an undefined provider id, so every pick landed under Fish), Custom ID confirms through a Confirm button with a non-empty typed ID, the In use mark follows the open tab, and an invalid stored (provider, voice) pair is replaced on load by the provider's default while a typed custom ID is kept; added tests (npm test 2668/0).

## 0.2.366-beta - 2026-12-22
- Fix: Mixer fade handles were half outside their clips at 0/100% fades and clipped by the clip's overflow hidden; they are clamped inside the clip (5px inset for the 10px SFX square, 6px for the 12px music square) and music fade geometry is block-relative for offset/trimmed clips. Browser measure 51/51 at 1920x1080, 1600x900 and 1366x768; npm test 2658/0.
- Fix: the model selector now opens as a right-hand column (batch 20261222-1 follow-up): clicking the teal "Choose model and voice" button in the Script panel head opens the Models panel in a 336px right column with a Close button, the text stays visible beside it, and reader-idle no longer hides it while Models is open. The button label shows model and voice, for example "HeyGen · vincent ▾", using the provider's short label in the existing teal; the top bar dropdown stays removed. Added source tests for the column behaviour and the new label.

## 0.2.365-beta - 2026-12-22
- Fix: the model selector no longer sends a voice from one provider to another (batch 20261222-1 follow-up): switching provider tabs in the Models panel now clears any custom ID typed for another provider, and confirming an empty Custom ID saves nothing. The button label uses the provider's short label, e.g. "Fish 2.1 · Selene ▾". Random and Custom ID appear only where the old Settings offered them (Fish); HeyGen and Kokoro show their plain voice lists. Tab labels are Fish 2.1, Fish 3, HeyGen, Kokoro on one line. Added source tests and a mocked-HTTP test reproducing the HTTP 400 "Reference not found" from a cross-provider voice.
- Feature: Models panel — pick model and voice outside Settings (batch 20261222-1 tasks 2-3): the current voice name is a teal "Choose model and voice" button in the Script panel head that opens the new Models panel; the panel lists one tab per provider (Fish, Fish 3, HeyGen, Kokoro - Local and custom providers) with the voice rows of the chosen tab, and a row pick or Enter/Space saves provider and voice at once through the existing handleProviderChange reset path, cancels the scheduler and stops audio, with no speech request on open or pick and no commit of unsaved chunk size, lookahead or daily limit; rows are disabled with the exact reason "Stop playback to change the voice." while playing or paused.
- Fix: removed the top bar model dropdown and voice name and the Settings Provider and Voice card (chunk size, lookahead, daily limit and Save settings untouched); deleted the now-unused provider-select, provider-reason, voice-row, voice-custom, voice-select and editor-subtitle CSS rules and the orphaned handleVoiceSelect handler and voice state; retargeted 12 source tests to the new state.

## 0.2.364-beta - 2026-12-22
- Fix: Mixer panel video lane cut in half on screen. The lanes grid used `max(123.2px, equal-share)` per lane with `overflow: hidden`, so on shorter screens the fixed grid overflowed the lanes container and the bottom VIDEO lane was clipped (half visible). Changed `--mixer-lane-h` to the equal share of the available height (no minimum clamp) and restored the vertical stretch chain (`align-self: stretch` on `.mixer-timeline-rows`, `flex: 1` on `.mixer-lanes-wrap` and `.mixer-lanes`) so all four lanes always exactly fill the container with none clipped. Verified in-browser at 1920x1080 (152px lanes), 1600x900 (107px lanes) and 1366x768 (95px lanes): gridNeeded equals wrapper height and the video lane bottom equals the container bottom in all three. Retargeted two source assertions (mixerLaneHeightSource height:100%->flex:1; editorParityRuler/mixerVideoRail to the flex:1/equal-share rule).

## 0.2.363-beta - 2026-12-22
- Batch 20261222-1: one Part row everywhere (src/scopeParts.js, src/ChunkStrip.jsx wheel fix), Part 1/first-ready and no "All"/joined scope, real part totals and sentence cuts, Clip editor Voice lane header in the shared LaneHeader, Mixer lane layout (one --mixer-lane-h, SFX two half-rows, music full lane with name/length inside, empty hint absolute), empty-lane centering and wheel direction fix; 12 stale source tests retargeted, 7 new tests; full npm test 2633/0; browser layout/part/wheel/library/header checks with a mocked speech route.

## 0.2.362-beta - 2026-12-22
- Task 2: panel mode order, collapse, drag cleanup and widths (src/panelWidths.js, App.jsx/App.css, new tests/panelSwitchSource.test.mjs); single fixed switch. Full npm test 2616/0.
- Task 3: Voice lane header tools and the shared src/scopeParts.js Part buttons (src/ClipEditor.jsx, new scopeParts tests). Full npm test 2616/0.
- Task 4: src/sentenceCuts.js pure cuts module, applySentenceCuts wiring and new tests/sentenceCuts.test.mjs. Full npm test 2616/0.
- Task 5: hover hints shortened to at most three words with aria-labels and behaviour kept, new tests/hoverHints.test.mjs and retargeted source tests. Full npm test 2616/0.

## 0.2.361-beta - 2026-12-21
- Rejected SFX/Music drops and library/picker adds no longer render an inline warning under the lane: the warning div was an extra grid row in .mixer-lanes that pushed MUSIC down about 140 px; every rejection (wrong type, too large, too long, clip limit) now reports its exact reason only in the bottom status bar and the event log, with unchanged wording. Drop, hidden file picker and AudioLibrary add buttons covered on both lanes. Retargeted four source tests; npm test 2594/0, oxlint clean, browser geometry measured at 1920x1080, 1600x900 and 1366x768.

## 0.2.360-beta - 2026-12-21
- Audio library one-row list: the open list is exactly one row high (32px, overflow-y auto) with no empty space above or below the row; one mouse-wheel notch moves exactly one file up/down through a non-passive preventDefault wheel listener on the list that accumulates small trackpad deltas and clamps at the first and last file; arrow keys move the selection and scroll it into view, and changing filter or sort shows the first result; empty and permission messages stay fully readable (auto height). Sort options name/newest/duration confirmed working. Retargeted three source tests to the one-row height and added wheel/arrow/filter-sort assertions; npm test 2594/0, oxlint 0 warnings.

## 0.2.359-beta - 2026-12-21
- Audio library bar follow-up: sort options are name/newest/duration with Name/Newest/Duration labels and a persisted default that accepts old capitalized values; the lib-bar top border is 1px closed, hovered and open; the list max-height resolves against the viewport (34vh) so all rows are visible instead of one clipped row; retargeted seven source tests to the shipped wrapper (position: absolute, bottom 0), the 1px bar and the 34vh list cap; library-measure.cjs rerun with distinct lastModified dates (65/65 browser checks).

## 0.2.358-beta - 2026-12-21
- Mixer audio library fixed and redesigned: rows no longer lose their file handle when a duration arrives (withDuration), play/stop and add use a live entry lookup plus a previewIdRef so the buttons work without a re-render and double-click previews; F toggles the library from a capture-phase handler (works while the filter is focused, skips other inputs) and is listed in the shortcuts catalog and README; the popup is a centered bottom sheet on the panel/player-bar edge that slides up/down with a 240ms exit, 6px radius, app colors, always-visible add buttons; library mount is held open 240ms for the slide-out; tests/audioLibraryDrawerInteraction.test.mjs (5) and retargeted placement assertions in the three drawer tests; npm test 2574/0; browser proof at 1600x900 and 1366x768 (F open/close, slide transform and bottom == panel bottom, play/stop/double-click, add rejection reason).

## 0.2.357-beta - 2026-12-21
- Audio library redesigned as a hidden overlay drawer: closed means not rendered, opens outside the Mixer grid flow at bottom-right, compact two-row header, 32px rows, sort-only persistence under voice.mixerLibrary; new tests/audioLibraryDrawerSource.test.mjs; dock tests retargeted; npm test 2569/0.

## 0.2.356-beta - 2026-12-20

- Batch 20261220-2 Task 2: new pure src/audioLibrary.js (extensions, m:ss format, path filter, name/newest/duration sort, view counts), src/audioLibraryScan.js (depth-first scan to depth 3, 500 files, non-audio/error/skip counts, non-enumerable handle) and src/peakQueue.js (bounded concurrency, shared in-flight decodes, LRU cache, cancel); tests/audioLibrary.test.mjs, tests/audioLibraryScan.test.mjs and tests/peakQueue.test.mjs (23 tests); npm test 2569/0. Batch halted at task 3 before the dock: 30 popup tests plus 8 video tests read src/MixerBrowser.jsx, over the 20-test rewrite cap.

## 0.2.355-beta - 2026-12-20

- Batch 20261221-1 Task 2: Script head one line/fixed 32px with the 220px label hide, highlight 4px/0 0.15em, Select all label+switch 8px at the right end; no head square existed; tests/clipEditorHeadFixSource.test.mjs (4) and 2 retargeted assertions; 2546/0.
- Task 3: one lane-head and one ruler rule set (.mixer-ruler gets edit-ruler, its height/background moved to the shared rule), 6px ruler-to-frame gap in both editors, .edit-ruler-playhead painted through a ref in paintPlayhead; tests/editorParityRulerSource.test.mjs (3) and 13 retargeted assertions; 2546/0.
- Task 4: browser proof at 1920/1366 and the Script widths, after-*.png in tools/parity-out/, docs/editor-parity-proof.md; items 1-7 PASS, item 8 partial (tool-row distance DEFERRED), item 9 140/140; Part B fixed the overlay display and the head scrollWidth overflow; three builds (one over the batch cap), final build clean.
## 0.2.354-beta - 2026-12-20

- Batch 20261220-1: Task 1 read-only diagnosis docs/editor-structure-diagnosis.md (a-j, Risks, Proposal); Task 2 lane header column -- --lane-head-w declared once on .app and used by the Mixer's 208px rules, the clip timeline is a two-column grid (ruler spacer + VOICE/duration head left, timecode/ruler/waveform right), edit-lane-head shared by all four Mixer lane heads and the clip VOICE head; new tests/editorLaneHeadSource.test.mjs; Task 3 cut markers -- new src/markerOverlay.js, App.jsx loads the saved markers read-only per Mixer scope and passes cutMarkers, MixerPanel renders .edit-cutmarks/.edit-cutmark in the voice lane through the same view, App.css one shared rule set, new tests/markerOverlay.test.mjs and tests/mixerCutMarksSource.test.mjs; Task 4 straight switching -- switchStudio(target) in App.jsx drives the Mixer, Clip editor and Script tabs, the other-mode reason is gone from those segments, the existing force flag covers the stale read; tests/studioSwitchSource.test.mjs and the retargeted header/editor switch and studio text tests; Task 5 narrow clip list -- a container query on .clip-list under 700px shrinks the name column to a 120px minimum, hides the times span (7th child) and reuses --clip-actions-w for the Select all row, new tests/narrowClipListSource.test.mjs; the audio popup step is skipped because no audio popup exists in the code (hidden OS file inputs only), documented under Not verified. Tests 2536/0; build clean. Full browser proof not run (the harness exited 2 earlier and was not re-run after these edits); the owner's vship build and live browser are the real check.
- Browser proof for batch 20261220-1: tools/editor-measure.cjs (A1-A7) and docs/editor-browser-proof.md; the clip timecode row moved above the timeline grid with a 32px spacer and 12px frame gap (clip head/frame align with the Mixer), the Select all switch padding +2px and the 700px query hides the duration column (switch gap 0 at five widths; 1024 hides times), and the Mixer marker path reads the stored record with no decode (new tests/markerPathNoDecode.test.mjs; source test retargeted); 139/140 browser checks PASS with the one 1366 +0.2px rowRight subpixel item left open; npm test 2539/0.

## 0.2.353-beta - 2026-12-20

- Clip row name column capped by the width left after the fixed tracks (180-420px, 40% preference) so the row fits at 1024 and the Select all switch aligns with the delete; hover no longer covers the 30% drag wash; the Script slide sets the final columns value and the fixed text width in one collapse handler; browser proof in docs/clip-list-browser-proof.md; 2520/0.
- Round 2: the Script slide is a registered --script-w 220ms transition on .sliding (0 collapsed, saved width open, 187-238 ms, no overshoot, text width fixed); the clip row track and the Select all padding share --clip-actions-w; handle drag verified 1920-1280 (1.3-1.9 px) and 1024 (2.4 px); the 1024 switch -90.5 and the 2 px residual are recorded as UNPROVEN; 2520/0.

## 0.2.352-beta - 2026-12-20

- Select all switch aligned to the delete button (66px pad, old 20px encoded the 46px offset); drag/drop wash and bar use `var(--accent, #4fa9a2)`; text panel min-width/overflow-wrap containment. Script slide still overshoots (615/703) and is NOT fixed (card blocked/needs_input).

## 0.2.351-beta - 2026-12-20
- Batch 20261219-2 task 2: one ruler (new src/editorTicks.js rulerTicks, edit-ruler row above the clip waveform; Mixer ruler unchanged) and one coral playhead with a small triangle handle in both editors; cut markers and flag numbers amber via EDITOR_COLORS.marker #e9b25f; tests/editorTicks.test.mjs and editorRulerSource.test.mjs; 2519/0.
- Task 3: undo, redo, zoom-out and zoom-in buttons removed from the clip tool row (keyboard Ctrl+Z/Ctrl+Shift+Z/Ctrl+Y and wheel zoom stay); the Tag library button hidden in the clip editor and still in plain Script; the empty mixer-chip spacer removed and the chip row made one column; selects use var(--font-ui), 13px, 32px; clip footer and Script stats say "part"/"parts", dropdowns "Part N"; head square buttons were not present (diagnosis h); tests retargeted; 2519/0.
- Task 4: clip row is a 40% name column clamped 180-420px with a 1fr free track and a 76px nowrap right-aligned duration column; dragged rows get a 30% accent wash plus a 3px left bar and drop targets 20%, both 10px corners; one 220ms grid-template-columns transition on .columns with no overshoot and none while .columns.resizing, old panel transition/4px nudge gone; Select all switch at the row's right edge; tests/clipListSlideSource.test.mjs (5); 2519/0.
- Task 5: head "Send to Mixer" button, sendToMixer handler, onSendToMixer prop and App pass-through removed; per-row "Push voice to Mixer lane" unchanged and still works; tests/sendToMixerSource.test.mjs (1); 2520/0.

## 0.2.350-beta - 2026-12-19
- FEAT: Mixer lane minimum raised 10% per lane (112px -> 123.2px) in `grid-template-rows` (`minmax(123.2px, 1fr)`), gaps stay 16px; four lanes go from 496 to 540.8px of lane height. The portrait dock already pins to the lanes height, so the 9:16 dock is 280x540.8 with a 260x440.8 picture and the slider still disabled; 16:9/1:1 docks are 926x540.8 at 1920 (649x540.8 at 1366/1280) with the slider working. 1024 keeps the existing 420px media-query dock (478/514 height, pre-existing) while portrait stays 280x540.8. Tests retargeted from 112 to 123.2; 2495/0.

## 0.2.349-beta - 2026-12-19
- FIX: Mixer portrait video no longer oversizes. The layout effect pins the portrait dock to the measured lane height, caps the slider width at the computed portrait fill (280px at 1080p), disables the size slider with the reason "Portrait video is sized to the lane height.", and the <=1100px media query no longer forces a 420px dock for portrait; the width helper gained an optional max cap below its 360px floor; 2495/0. Before: 926x1748 dock and 906x1612 picture at slider 100.

## 0.2.348-beta - 2026-12-19
- Batch 20261219-1 task 2: one head for both editors (edit-title, shared head-btn, SRT label/aria, Script label), tests/editorHeadSource.test.mjs; 2470/0.
- Task 3: shared canvas colours (src/editorColors.js, clipDraw literals swapped), edit-timecode, frames and edit-tool, tests/editorColors.test.mjs and editorFrameSource.test.mjs; 2476/0.
- Task 4: flat clip rows (44px, bottom line, selected/playing bars, ghost 28px row buttons, UI 13px name, mono 12 times, pinned footer), tests/clipRowLookSource.test.mjs; 2483/0.
- Task 5: flat Mixer lane headers, preview panel, 12px lane gap, 4px panel gap, hidden OS file inputs (no custom popup), tests/mixerLookSource.test.mjs; 2490/0.

## 0.2.347-beta - 2026-12-19
- Review fix for the chip-only generation feedback: Stop cancels without detaching the scheduler, Resume refuses with a message when there is nothing to resume, the cancelled state shows the resume hint on the one dim 12px note line, the top-bar hint moved into the provider dropdown title, and the generating chip is tinted with a dashed resume outline; 2463/0.

## 0.2.346-beta - 2026-12-19
- Generation feedback moved onto the part chips: the generating chip carries a 3px sweeping progress line and a stop/resume control, the footer Stop button and the CANCELLED panel with its Resume button are gone, and the paused/cap/error note is one dim 12px line; 2453/0.

## 0.2.345-beta - 2026-12-18
- Review fix for batch 20261218-6: the generation progress line above the write footer (ChunkBusy "Generating part N..." with Stop, directly above ChunkFailure), the footer Stop reuses one cancel handler, and the scheduler returns the in-flight chunk to queued on abort so the line clears; 2444/0.

## 0.2.344-beta - 2026-12-18
- FIX: added the missing searchOpen state to LibraryPanel (the app crashed with ReferenceError without it); the drawer measurement evidence for the follow-up review.

## 0.2.343-beta - 2026-12-18
- Find in Text: the previous/next arrow buttons are now 18px, the same size as the search icon.
- Tag library: the search opens from the same 18px search icon as the Find text panel, and the input uses the find input styling (no arrows).
- Tag library: the drawer is 336px, about 5% wider than 320px, so category words no longer cut.

## 0.2.342-beta - 2026-12-18
- Task 1: patch diagnosis (docs/patch-diagnosis.md, 94 lines) of the status bar, notice, Text head and switcher.
- Task 2: no focus highlights at all (one safety rule at the end of App.css, button-only hover cue, tap highlight off, moz-focus-inner reset); quiet messages (new eventLevel.js, StatusBar shows the latest error only and colours log errors, PlayerBar shows an error notice); Script as the third switcher, Text chevron only while the clip editor is open, one .text-head-right cluster.
- Task 3: compact Tag library (tagsFor sorted case-insensitively, one flex row with name then Insert at 6px 10px/10px gap, 104px capped voice select, nowrap compact .slash-tabs.library-tabs, 320px drawer in both orders); 2442 tests.
- Task 4: a Stop generation button in the write footer that cancels the scheduler (cancelsScheduler path, state 'cancelled'); two invariants retargeted to the new counts.
- Task 5: full progress line above the footer still pending.

## 0.2.341-beta - 2026-12-18
- Task 2: one slider design everywhere (3px track, 14px round text thumb, value as text right, 46/54px pill variables gone), the flat layout (no cards), the serif reading surface (Literata, --text-reading, 860px measure) and the Ctrl+wheel max raised to 300% with the reading width widened ~70%.
- Task 3: find reduced to a Text-head icon; the find box no longer opens any slash/tag/pause menu; the editor slash menu is 280px/260px with 28px rows; the old row and its slash branches are gone; tests/findIconSource.test.mjs added.
- Task 4: compact Tag library (name-only rows, no play icon, click again to stop, 340px drawer, drag handle hidden, search by tag/category label only); tests/libraryCompactSource.test.mjs added.
- Task 5: the soft reading surface and flat layout completed (serif, margins, card look removed) and the handoff.

## 0.2.340-beta - 2026-12-18
- Task 1: the primary button reads "Narrate" in scheduler.js, ProjectsCard.jsx, PlayerBar.jsx and TextIconRow.jsx, with copy and negative assertions in the tests.
- Task 2: chunkStrip.js labelMode/labelFor and the presentational src/ChunkStrip.jsx, with the label boundary tests.
- Task 3: src/DownloadMenu.jsx, the chip palette, chunk-failure and download-menu CSS, tests/downloadMenuSource.test.mjs, and the retargeted strip/row/mixer refactor tests.
- Task 4: stats moved into the Text head, one Download menu in the footer (Current part / All parts / All joined), ChunkFailure above it, the Reader download card removed, the Tag library drawer and the note strip moved above ChunkFailure.
- Task 5: the reader-idle class and App.css rules, the Tag button in the Text head (text-head-tags), topbar-voice, the note strip in the footer, and tests/readerIdleSource.test.mjs.
## 0.2.339-beta - 2026-12-18
- Task 2: added the pure strip model (MAX_SEGMENTS 60, groupSize ceil(count/60), buildStrip with failed > playing > generating > queued > partial > played > ready) and its hand-derived tests.
- Task 3: added the presentational ChunkStrip (equal-width segments, 2px selected outline, coral --fill progress, detail line with Play/Download/Retry) and the CSS states with literal fallbacks, 20px/2px/3px, 28px phone, and the four hide-list extensions.
- Task 4: wired the strip into App.jsx (stripSel, buildStrip, selected/failed detail, the three actions with the old disabled/title rules, reset clears it) and added the wiring/no-speech/no-counter tests.
- Task 5: removed the ChunkList mount and import from the Reader chain, the row-only wrappers/ref entries and handleCancel, and retargeted the refactorMoves/chunkRowSource/progressStore assertions to the strip and the retained handlers; ChunkList.jsx/chunkRow.jsx remain dead modules with their tests.

## 0.2.338-beta - 2026-12-18
- Fullscreen exit button kept free of the redesign's control transition: the global button rule was giving it a 120ms transition, so it could slide; it now carries transition none and animation none like the play button (measured in Chromium at 1366x768: both fixed, 48x48, animation none, transition none).

## 0.2.337-beta - 2026-12-18
- Visual redesign pass 1 (CSS only, no .jsx or .js in src): theme.css gains the Instrument Sans face, the --bg-app/--bg-panel/--bg-raised/--line/--text role values with the new --bg-hover/--line-strong/--text-dim/--text-faint/--accent-strong/--warn/--radius-*/--raise/--press/--pop/--dur-fast/--dur/--ease tokens, --font-mono/--font-ui, and body moves to --font-ui; 20 App.css rules stay on --font-mono for the text areas, inputs, timecodes, counters, slider pills, clip name fields and the status bar/event log.
- Task 2: two literals became var(--danger) (.chunk-row.failed) and var(--accent-text) (.grip); no custom property value changed and the :root block is identical to the previous version.
- Task 3: the new palette/radius/elevation/type tokens, the Instrument Sans @font-face (font/InstrumentSans.ttf was added by the owner mid-batch), body on --font-ui, and the mono list extended to every input/select, timecode, counter, slider pill, clip name field and the status bar/event log; themeTokens.test.mjs retargeted to the new values.
- Task 4: matte surfaces and controls — panels, panel labels, shared buttons and icon buttons with real press states, on-state rules in accent-fill/accent/accent-strong, .btn-primary/.start-btn filled teal, the mode switch and slash tabs, drawer inputs, the slider track, and the slash menu/shortcuts panel/selection speaker popovers.
- Task 5: motion tokens, transitions on the task 4 controls (no layout properties), the pop-in keyframes for the slash menu and shortcuts panel, and the reduced-motion block; the fullscreen Play/exit and .playerbar rules are untouched.

## 0.2.336-beta - 2026-12-17
- Fix: all three Mixer Duck buttons now use the video lane's speaker-with-X icon and the shared play-active highlight when toggled; the VIDEO Duck button gained the class so it highlights too. Before: MUSIC/SFX used a down-arrow with the full accent and VIDEO had no play-active (a hover tint when on); after: all three use the same icon and the same accent fill. 9/9 focused mixerFxButtonsSource tests; full npm run after bookkeeping (packet npm-test.txt).

## 0.2.335-beta - 2026-12-17
- Fix: the video dock now measures the lanes block and takes that exact height (--mixer-dock-height), so the dock and the four lanes share one height at every size-slider value, including the maximum, instead of overlapping by ~171 px; the MUSIC/VIDEO captions moved inside their lanes and the VIDEO lane is a flex column, so all four lanes are the same height; the size slider got the shared pill thumb and a "Size" bubble; and the video Duck now actually ducks the video under the voice live (a persistent per-element Web Audio graph with a duck gain driven from the engine clock) and in the export (mixDown/renderMix apply the voice envelope to the video when videoDuck is on). The music duck still uses the voice+video minimum. 2382/0/10; browser at 1600x900 and 1366x768: lanes 496 px, dock 496 px, bottoms 728/728, lane boxes 112/112/112/112, duck gain written from 0.88 down to 0.29 while playing.

## 0.2.334-beta - 2026-12-17
- Fix: the Music lane canvas is nested in .mixer-wave-box, so the absolute-canvas rule with a direct-child selector missed it; the in-flow canvas measured the lane and wrote its size back on every redraw, ratcheting the lanes without bound. Broadened the rule to a descendant so every non-video lane canvas is out of flow. Live-verified at 1366x768: lanes 368 px flat for 6 s, growth 0. Retargeted two source tests to the descendant selector and added a nested-canvas assertion (2380/0/10).

## 0.2.333-beta - 2026-12-17
- Fix: Mixer lanes now share the height equally through a display: grid lanes wrapper using repeat(var(--mixer-lane-count), minmax(112px, 1fr)); lane height never comes from content, so the Voice lane no longer grows to fill the panel and SFX, Music and Video stay visible. Added tests/mixerLaneHeightSource.test.mjs (2380/0/10)

## 0.2.332-beta - 2026-12-17
- Fix: the voice lane canvas is out of flow now, so it can no longer measure the lane and write its size back; that loop used to lock the lane at the whole panel height while the other lanes stayed correct. Added a source test pinning the rule (2374/0/10)

## 0.2.331-beta - 2026-12-16
- Fix: removed the hardcoded `max-width: 45%` cap on `.mixer-video-dock` so the dock width is set solely by `--mixer-video-w` (computed by mixVideoWidth.js) as designed; retargeted four source tests to assert absence of `max-width: 45%` while keeping the `max-width: 100%` regression guard (2373/0/10)

## 0.2.330-beta - 2026-12-16
- Fix: removed `align-items: stretch` overshoot on `.mixer-lane` grid items by adding `align-self: start`, so voice lane no longer renders at extreme height; other lanes unaffected (2373/0/10)

## 0.2.329-beta - 2026-12-16
- Fix: removed the duplicate `max-width: 100%` that overrode the `max-width: 45%` cap on `.mixer-video-dock`, so the video column width cap is effective; added a regression test asserting no `max-width: 100%` in the dock rule (2373/0/10 after fix)

## 0.2.328-beta - 2026-12-16
- Task 2: new pure src/mixVideoWidth.js module (VIDEO_MIN_PX/MAX_FRACTION, LANES_MIN_PX, FOLDER_PANEL_PX, videoWidthLimits/videoWidthPx) with 10 hand-derived tests; not yet imported by the app (2362/0/10)
- Task 3: the video slider under the video sets the video column WIDTH (0-100 percent, min 360px, max half the stage row, at most the room left for lanes) via --mixer-video-w on .mixer-stage-row; lanes flex 1 1 0 with min-height 112px; no scrolling above the lane minimum (2369/0/10)
- Task 4: every Mixer Loop button (music lane, video lane, bottom row) shows the same on-state highlight via play-active + aria-pressed, covered by one extended CSS rule (.mixer-lane-buttons .icon-btn.play-active) (2373/0/10)

## 0.2.327-beta - 2026-12-15
- Fix: choosing a new video drops the old decoded PCM and bumps the envelope cache so a replaced or failed-split video cannot keep ducking with the old audio; the export places the video on exact sample bounds, removing the one-sample tail at an exact offset; two stale assertions retargeted (mixDown channel output, the 4-helper mixDuck import); 2352/0

## 0.2.326-beta - 2026-12-15
- Fix: the video Duck button uses the specified no-audio reason, "This video has no audio to duck from."

## 0.2.325-beta - 2026-12-15
- Fix: video Duck implemented in a new task after the 20261215-4 halt: the video duck envelope is combined with the voice envelope by element-wise minimum, applied live and in the export, and the Duck button is enabled when a video audio track is available (4 files, over 60 lines in MixerPanel, owner-approved larger scope; 2347/0).

## 0.2.324-beta - 2026-12-15
- Fix: Mixer lane header button rows pinned to the bottom, one shared mixer-lane-buttons row per lane (batch 20261215-4 task 2).
- Fix: the folder panel is a 280px column beside the lanes, not above them; the lanes block takes the remaining width (batch 20261215-4 task 3).
- Fix: the video size slider grows the Voice/SFX/Music lanes 140-280px and the video column fills that height; Fullscreen uses the Fullscreen API on the video stage; Remove video is the same X and Replace video a refresh arrow (batch 20261215-4 task 4).
- Halt: video Duck not implemented; the compliant fix needs 4 code files and over 60 lines in MixerPanel, over the batch limit, so task 5 halted and the button is still disabled.

## 0.2.323-beta - 2026-12-15
- Move: the Text panel icon row moved into src/TextIconRow.jsx (pure move, no behaviour change).

## 0.2.322-beta - 2026-12-15
- Fix: Mixer picker FileList copy, engine reload only on voice/music identity, dock lane alignment and column wrap, clip push opens the Mixer, and range overlay pointer events.

## 0.2.321-beta - 2026-12-15
- Move: the API key card moved into src/ApiKeyCard.jsx (pure move, no behaviour change).
- Move: the Chunk size card moved into src/ChunkSizeCard.jsx (pure move, no behaviour change).

## 0.2.320-beta - 2026-12-15
- Move: the Download format card moved into src/DownloadFormatCard.jsx (pure move, no behaviour change).
- Move: the status bar and event log moved into src/StatusBar.jsx (pure move, no behaviour change).

## 0.2.319-beta - 2026-12-15
- Fix: the tag library stops the player whenever it is open and the text is playing or paused, so Insert is enabled even if the library was already open before playback started or while paused.

## 0.2.318-beta - 2026-12-15
- Fix: opening the tag library stops playback (and Start Reading closes it), so the Insert buttons are enabled and the text editor returns instead of every tag being grayed out.

## 0.2.317-beta - 2026-12-14
- Fix: the built tag library now requests the manifest under the app base (/voice/app/library/manifest.json) instead of a sibling path (/voice/library/manifest.json); dev stays /library/manifest.json. The two library tests and docs/library-handoff.md were updated.

## 0.2.316-beta - 2026-12-14
- Lint: removed unused imports and parameter (App.jsx, MixerPanel.jsx, mixerDraw.js), fixed three exhaustive-deps warnings in code and the MixerBlocks drag state mutation, and scoped the intentional React Compiler patterns (per-frame refs, external-system effects) to their files in .oxlintrc.json.

## 0.2.315-beta - 2026-12-14
- Fix: Kokoro (local) label shortened to "Kokoro - Local" in provider dropdown, voice row, and button; provider buttons widened (wide-lg 68% → wide-xl 82%); removed unused catch parameter in kokoro.js.

## 0.2.314-beta - 2026-12-14
- Feature: added Kokoro (local) TTS provider at http://127.0.0.1:8880; no API key, voices fetched from GET /v1/audio/voices, default voice af_bella.

## 0.2.313-beta - 2026-12-14
- Refactor: chunk list moved out of App.jsx into src/ChunkList.jsx (new 91 lines); App.jsx 2906 -> 2839; body byte-identical, props passed in.
- Refactor: player bar moved out of App.jsx into src/PlayerBar.jsx (new 40 lines); the fullscreen Play button stays in App.jsx; the volume control stays declared in App.jsx and is passed in.
- Refactor: Projects card moved out of the settings drawer into src/ProjectsCard.jsx (new 70 lines); the whole drawer needs 17 values so only the card moved; drawer stays always mounted.
- tests/refactorMoves.test.mjs new with 3 move tests; mixerBarHiddenSource, projectsUiSource, libraryLayoutSource, mixerFullWidthSource, mixerFullscreenSource, clipEditorSource and mixerBarControlSource retargeted to the new modules; full npm test 2305 pass, 0 fail.

## 0.2.312-beta - 2026-12-14
- Fix: restored the pre-move ChunkRow body in src/chunkRow.jsx (the post-move rewrite had dropped the row pointer cursor, the HTTP error prefix and the note/pause-note .err styling, and moved the action row below the preview); added three regression assertions. MixerPanel.jsx was not changed by this batch; it has no chunk-row dependency and its source/tests are clean. Full npm test 2302 pass, 0 fail.

## 0.2.311-beta - 2026-12-14
- Refactor: JSX lint guard — .oxlintrc.json enables the react plugin and react/jsx-no-undef as an error for src (the owner's vship lint is the check; enabling the plugin may surface new warnings).
- Refactor: FontWeightControl, LeadingControl and TextToggle moved out of App.jsx into src/DisplayControls.jsx (new 51 lines, bodies byte-identical plus the export keyword); App.jsx 2987 -> 2938; clipEditorSource.test.mjs and progressStore.test.mjs retargeted with the same assertions. The batch also moved ChunkRow/ActiveChunkRow into src/chunkRow.jsx and PlayerSeekBar into src/PlayerSeekBar.jsx; a post-move rewrite of chunkRow.jsx was reverted in 0.2.312-beta.

## 0.2.310-beta - 2026-12-14
- Refactor: E4 step 2 moved ShortcutsPanel out of App.jsx into src/ShortcutsPanel.jsx (component body byte-identical plus the export keyword, groupsFor moved with it); App.jsx imports and renders it, one source scan retargeted to the new file, one move test added; docs/codebase-map.md refreshed and the handoffs updated.

## 0.2.309-beta - 2026-12-14
- Refactor: the reader chunk view moved out of App.jsx into src/TextReadView.jsx as a named export (component body byte-identical, plus the three highlight constants and the renderHighlighted helper it calls); App.jsx imports and renders it, two source scans retargeted to the new file with the same assertions, one move test added.

## 0.2.308-beta - 2026-12-14
- Refactor: the Mixer music block drag moved from MixerPanel.jsx into createBlockDrag in src/mixerGestures.js (handler and flush bodies byte-identical, behaviour unchanged), and the four identical project-action catch blocks (recall/forget/new) are one reportProjectError helper in App.jsx; 11 source-scan tests retargeted to the new file with the same assertions.

## 0.2.307-beta - 2026-12-14
- Refactor: the Mixer music fade drag moved from MixerPanel.jsx into createFadeDrag in src/mixerGestures.js (bodies byte-identical, behaviour unchanged), with 11 new behaviour tests and 8 source scans retargeted.

## 0.2.306-beta - 2026-12-13
- Refactor: the five inlined idle scheduler resets in App.jsx are one shared resetSchedToIdle helper (5 call sites, behaviour unchanged), with one new source-scan test and the projectsUiSource reset assertion retargeted.
- Speed: player position ticks no longer re-render App. A new src/progressStore.js holds {position, duration}; the engine onChange writes it on every report and commits playerState only on a boundary or duration change; the seek bar, its elapsed label and the active chunk row subscribe through useSyncExternalStore, and the arrow-key nudger reads the store. 9 new tests in tests/progressStore.test.mjs; chunkRowSource, mixerBarControlSource and projectsUiSource retargeted.

## 0.2.305-beta - 2026-12-13
- Refactor: the Mixer music trim drag moved unchanged into src/mixerGestures.js (createTrimDrag, no React, no hooks; refs passed as objects, panel values in deps); the double-click reset and the JSX stay in MixerPanel.jsx. 13 new trim behaviour tests in tests/mixerGestures.test.mjs and 7 source scans retargeted to the new file.

## 0.2.304-beta - 2026-12-13
- Fix: Mixer box-select cancellation (cancelBox) now clears the visible marquee, so starting a scrub during a box-select cannot leave a stale rectangle; the 0.2.303 selection/scrub items re-checked.

## 0.2.303-beta - 2026-12-13
- Fix: the Mixer SFX block click now toggles a single selection (clicking the only selected block deselects it, clicking another selects it), shift-scrub no longer starts on an SFX or music block, and starting a scrub cancels the document box-select gesture so a scrub cannot leave it armed. New tests/mixerSfxSelectSource.test.mjs pins all three.

## 0.2.302-beta - 2026-12-13
- Refactor: the Mixer playhead drag moved unchanged into src/mixerGestures.js (createPlayheadDrag, no React, no hooks); paintPlayhead and laneBox stay in MixerPanel.jsx and are passed in because the playback loop and the other drags use them. tests/mixerGestures.test.mjs (10 behaviour tests) and the mixerPlayheadDragSource retarget cover it.

## 0.2.301-beta - 2026-12-13
- Fix: the clip editor mouse-wheel zoom passed `base.span / wheelFactor(event.deltaY)` as the zoomAt factor, so every wheel tick collapsed the view to the 256-sample minimum; it now passes `wheelFactor(event.deltaY)` like the Mixer wheel, and the frame-queue source test pins the correct form.

## 0.2.300-beta - 2026-12-13
- Refactor: the Mixer voice, music, ruler and SFX canvas drawing moved unchanged into src/mixerDraw.js (drawVoiceLane/drawMusicLane/drawRuler/drawSfxLane), with the effects, deps and canvas sizing left in MixerPanel.jsx; behaviour tests with a recording fake ctx cover empty, normal and zoomed views.
- Refactor: the clip editor waveform drawing moved unchanged into src/clipDraw.js (drawWaveform), with the effect and deps left in ClipEditor.jsx; behaviour tests cover the empty state, chunk lines, markers, fades, drag preview and slice hover. AGENTS.md now requires every move, split or speed task to update docs/refactor-handoff.md.

## 0.2.299-beta - 2026-12-13
- Fix: the video volume slider reached 1.5 while HTMLMediaElement caps at 1, throwing IndexSizeError in the console; the mixer setter and MixerVideo now clamp to [0, 1]. The reader/editor ctrl+wheel zoom moved from React onWheel to native non-passive listeners, so preventDefault no longer logs the passive-listener warning. The same pass removes the dead component-level headX in ClipEditor (current stays: the fade rows and the Zoom out button read it at lines 1417-1421 and 1569).

## 0.2.298-beta - 2026-12-13
- Review follow-up FIX: removed the dead component-level headX/headVisible declarations in ClipEditor (the playhead is painted by refs) and restored the still-used component-level current that the fade rows and the Zoom out button read; docs/refactor-handoff.md now states the source-test counting method and keeps 54/96/20 (a literal src/ grep gives 50/92/19 and misses nine helper-based readers).

## 0.2.297-beta - 2026-12-13
- Clip editor playhead and timer paint every animation frame through refs (playhead line and ruler handle, timer text) with the React position state committed at most every 250 ms (POSITION_COMMIT_MS); the waveform canvas no longer redraws for the playhead, and loop, clip end, M-key cuts and the zoomed follow read the live player position; seek, play, pause and stop commit and paint at once.
- Clip editor scrub, marker, fade, pan and wheel zoom apply one update per animation frame with the latest value, cancel the pending frame on unmount and audio change, and pointer up flushes and commits the final value with one undo step; the playhead line is a new DOM element and the timer is ref-driven (tests/clipEditorFrameQueueSource.test.mjs).
- Reader chunk rows are a memoized ChunkRow (src/chunkRow.jsx) fed by primitive props and six stable handlers backed by a ref of the latest closures, so only the active row's progress changes; 3 new tests and 3 source-scan retargets.

## 0.2.296-beta - 2026-12-13
- Task 1: the Mixer playback loop paints the playhead, handle and timer through refs every frame and commits the position state at most every 250 ms (POSITION_COMMIT_MS), with the loop and the zoomed follow still reading the engine position every frame; MixerVideo reads the engine position itself per frame and keeps the caption state only when the subtitle cue changes, so video sync and subtitles no longer wait for the throttled state; the loop stops on pause/unmount.
- Task 2: wheel zoom composes every delta into one pending view and applies one setMixView per animation frame (cancelled on unmount); the music block drag stores the latest preview and commits the newest crop in one flush per frame, with up/cancel cancelling the pending frame and up committing the final position exactly.

## 0.2.295-beta - 2026-12-13
- Review follow-up FIX: .oxlintrc.json now scopes no-undef to src/**/*.js and src/**/*.jsx in an override while keeping browser and ES2021 globals; clearKeyOutcome (src/settingsStore.js) is the tested UI outcome and App.handleClearKey applies its keySet/notice, so a failed clear keeps the key shown as set and shows the exact notice. New tests/clearKeyOutcome.test.mjs (3 behavior tests); tests/dropResetAndClearKeySource.test.mjs retargeted to the helper wiring.

## 0.2.294-beta - 2026-12-13
- Undefined-name guard (Task 1): new .oxlintrc.json turns on browser and ES2021 globals and sets no-undef to error for src; no source file changed. The owner's npm run lint is the real check and may show real hits.
- P1 fixes (Task 2): removed the two undefined setMixWarning calls in MixerPanel.loadClipsVoice, so both reasons now reach showStatus and logEvent; added src/ErrorBoundary.jsx and wrapped <App /> in it from src/main.jsx, so a render throw shows the message and a Reload button, logs to the console and touches no storage. New tests/errorBoundarySource.test.mjs and tests/mixerNoSetMixWarningSource.test.mjs fail on the old code.
- P2 fixes (Task 3): a file drop now nulls lastRunChunksRef and lastPlayheadRef in App.jsx; a throwing pause report in scheduler.js logs the chunk number and error message and leaves the chunk ready; settingsStore.clearKey returns true/false and App.handleClearKey shows "Key could not be cleared." and keeps the key shown as set on failure without logging the key. Behaviour tests in tests/pauseReportLog.test.mjs, tests/clearKeyReturn.test.mjs and tests/dropResetAndClearKeySource.test.mjs.

## 0.2.293-beta - 2026-12-13
- Mixer/video UI fixes (batch 20261213-5 Task 2): Export SRT moved into the Mixer header between Download and Close (same handler and disabled reason, gone from the dock); the visible Size title removed from the video size slider (aria-label kept); range time label moved onto the ruler line in the ruler-spacer cell and the range handles stay on the ruler under the numbers; the thin VIDEO strip is measured from the voice lane top to the music lane bottom and remeasured on resize.
- Portrait video fills the available height (Task 3): the video's own width/height are read on load, a new pure helper (src/videoSizing.js) computes the filled width, the slider maximum equals the filled size and a loaded portrait video starts there, panel minimum 280px; landscape and square keep the 16:9 frame and 320-560 slider; the subtitle box has one fixed height per video size; the full screen icon sits over the picture bottom-right with the Text panel's same glyph, and full screen has exactly one exit control (the corner exit button is gone); no key on the video element, so resizing/full screen switches never remount it.
- Lint warnings from docs/lint-warnings.txt fixed with no behaviour change (Task 4): the unused requestResult helper removed from src/mixStore.js; the unused studioTabs import removed from src/App.jsx; the three unused catch bindings in src/MixerVideo.jsx dropped; the unused canUndo/canRedo imports removed from src/MixerPanel.jsx; tests/editorMixerSwitchSource.test.mjs, tests/studioTabsSource.test.mjs and tests/mixerHistorySource.test.mjs retargeted to the removed imports. The mixDrag trim/fade drags are used and untouched.

## 0.2.292-beta - 2026-12-13
- Header Mixer / Clip editor switch opens both views from the front page and replaces the front-page Editor card (removed with its CSS); Download card unchanged; focus return retargeted to the switch halves (mixerTabRef/editorTabRef); tests/headerSwitchFrontPageSource.test.mjs new, clipEditorGatingSource/editorMixerSwitchSource/studioTabsSource/focusRestoreSource/libraryReaderSource retargeted.

## 0.2.291-beta - 2026-12-13
- ClipEditor unmount flush fix: the cleanup called the timer-local `store`; now uses `storeRef.current.save`, so unmounting with pending cuts/names/fades no longer throws ReferenceError; test added; 2188/0.

## 0.2.290-beta - 2026-12-13
- Batch 20261213-4 Task 2 (layout): playhead ends at the last lane bottom, Undo/Redo/Zoom out/in removed from the icon row with controlRef zoomIn/zoomOut kept, timer centred on the wave area with +12px gap, dashed load box inset 6px, VOICE/SFX/MUSIC/VIDEO and the chunk dropdown teal, music name/length only under the lane, Offset text removed; mixerVideoLayoutSource/mixerVideoLane/mixerVideoMuteSource/mixerVideoDockSource/mixerVideoPanelSource retargeted.
- Batch 20261213-4 Task 3 (SRT): buildMixerCues reads the mixer's start/end segments so the handler exports the same captionSegmentsRef the strip shows; empty-text message and format unchanged; tests/mixerSrtSource.test.mjs.
- Batch 20261213-4 Task 4 (video box): subtitle clamp(9px, 3.4cqw, 22px) max 2 lines, plain round size thumb, fullscreen button bottom-right of the box, Ctrl+Shift+Space video fullscreen with App skipping the text toggle only while the Mixer has a video, fullscreen bottom gap removed, shortcuts entry and README line; tests/mixerVideoBoxSource.test.mjs.
- Batch 20261213-4 Task 5 (video header): Remove/Duck(disabled exact title)/Loop/Replace in the video controls, loop modulo playback and lane repeats, Duck unavailable title, Export SRT stays in the dock; tests/mixerVideoHeaderSource.test.mjs. Full npm test 2187/0.

## 0.2.289-beta - 2026-12-13
- Mixer video section fixes: fixed-height 88px subtitle box (36px teal centred text on the deep-dark app background, always rendered so layout no longer jumps), video centred in the 16:9 frame, centred dock title, size-slider bubble without px, size row hidden in full screen, video-lane waveform fixed by drawing the buildPeaks level mins/maxs (the flat-array index flattened every peak to 0), Remove audio button removed from the VIDEO header (handler kept, marked currently not in use); tests/mixerVideoLane, mixerVideoLayoutSource and mixerVideoSource retargeted.

## 0.2.288-beta - 2026-12-13
- Batch 20261213-2 Task 2 (subtitles and playhead): pure captionCueAt/mixerTime helpers, the dock passes the cue at the transport position, pointer-to-time uses the lane box (left 208, width W-208) for plain drag, Shift+drag and the handles; tests/mixerSubtitleScrub.test.mjs; stale assertions in mixerRangeSource/mixerViewWiringSource retargeted.
- Batch 20261213-2 Task 3 (video loading and panel): one 32px dashed VIDEO strip, no Load video button, click/Enter/Space/drop loads at once, dock title above the picture, one 320-560 size slider with the pill markup, round Replace/Full screen buttons, Remove video moved into the button row, failVideoAudio for the split gates, VideoRail.jsx exports VideoStrip; tests/mixerVideoPanelSource.test.mjs; dock/rail/layout/mute/split/studio/sfx tests retargeted.
- Batch 20261213-2 Task 4 (video audio and captions): video waveform lane, header mute/volume/Remove audio with No video audio., remove audio silences and clears the waveform and leaves the picture, captions under the VIDEO and MUSIC lanes, MUSIC header name/length kept; tests/mixerVideoLane.test.mjs; lane/readability/layout-header tests retargeted.
- Batch 20261213-2 Task 5 (full screen with app controls): full screen on the app root with mixer-fullscreen, a corner Exit full screen button, Esc, fullscreenchange cleanup, refusal in the status bar, no native controls; tests/mixerFullscreenSource.test.mjs; split/focus/projects full-screen tests retargeted. Full npm test 2171/0.

## 0.2.287-beta - 2026-12-13
- Mixer corral bar icons (0.2.287-beta): the icon row is untouched/original in-flow under the lanes (.mixer-mix-row is a normal flex row with margin-top 8, no absolute positioning and no 36px bar); the corral bar is the lanes area (.mixer-lanes-wrap/.mixer-lanes); the lane-height/bottom rule is reverted; the two source tests updated to the untouched/under-lanes rule; full npm test 2148/0.

## 0.2.286-beta - 2026-12-13
- Mixer corral bar: .mixer-mix-row is now absolute in .mixer-lanes, filling the lane height and ending at the last lane bottom (MUSIC without a video, VIDEO with one); the 0.2.285 player-bar/current-time readout height was a misread and is reverted (readout and .mixer-num back to auto, --mixer-mixbar-height removed); source test renamed to mixerMixRowLaneHeightSource.test.mjs.

## 0.2.285-beta - 2026-12-13
- Mixer chrome height: the transport readout, the mix row and the (unused) .mixer-num share one height (36px, --mixer-mixbar-height on .mixer-panel) so they match the main player bar's 8px padding + 20px content; source test added.

## 0.2.284-beta - 2026-12-13
- Mixer range marker: the lane-area overlay is positioned against .mixer-lanes-wrap so the tint and zoom stop at the last lane bottom (VIDEO with a video, MUSIC without) instead of overflowing it; source test added. Full npm test 2147/0. JSX/CSS not compiled here; the owner's vship build and live check are the real check.

## 0.2.283-beta - 2026-12-13
- Mixer crash fix: import VIDEO_EXTENSIONS where the video file input uses it, wrap the whole MixerPanel in an error boundary that shows "Mixer error: <message>" with a Close button, style the fallback, and add source tests that fail without the import and the boundary.

## 0.2.282-beta - 2026-12-13
- Review fixes for batch 20261213-1: every video load/split step logs step name, size, duration and result, and Export SRT is disabled with separate exact no-voice-audio and no-voice-text reasons.

## 0.2.281-beta - 2026-12-13
- Mixer video crash safety: import the missing VIDEO_EXTENSIONS, keep the picture on the object URL and split the audio only up to 200 MB / 660 s with an exact reason, add a video-panel error boundary with Remove video, report media error codes, log every load step and never request full screen on load (batch 20261213-1 Task 2).
- Mixer video in the side panel: height auto with a panel max-height, a Full screen / Exit full screen button on the video element, Escape kept from closing the Mixer while full screen, 0.15 s resync, last frame held past the end, and a Remove audio control for the split audio alone (Task 3).
- Mixer SRT: reuse the existing export through new mixer cue rules (tags removed, 2 lines of 42, 1-7 s, no overlap), disable the button with its exact reason, and log the saved cue count and estimated cues (Task 4).

## 0.2.280-beta - 2026-12-13
- Mixer video dock moved into the lane area: lanes and dock/rail share one `.mixer-rows-area` flex row, the dock is 420px beside the lanes (S/M/L, drop replace, controls, Export SRT), and 1100px stacks it above. The old full-width grid/picture row and the rail's floating replace box are gone. Dock/layout tests updated; full npm test 2125/0. JSX/CSS not compiled here; the owner's live check is the real test.

## 0.2.279-beta - 2026-12-13
- Mixer range marker: the tint and zoom sit in a lane-area overlay after the 208px head so the start is at the lane's 0 point, and the effect measures the last lane (VIDEO when a video exists, otherwise MUSIC) so the marker covers all lanes. tests/mixerRangeSource.test.mjs retargeted. Full npm test 2110 pass, 0 fail. JSX/CSS not compiled here; the owner's vship build and live checks are the real check.

## 0.2.278-beta - 2026-12-13
- Mixer layout: each track is one 208px grid row with the head stretched to the lane, the timer chip has its own row, the ruler is a row, and the timeline fills the panel width; the playhead is one element in a 208px layer; the second SFX hint, the centre line and the ruler handle are gone. tests/mixerTrackRowsSource.test.mjs added and the layout/source tests retargeted. Full npm test 2110 pass, 0 fail. Alignment, widths, playhead position and drag behavior unproven here.

## 0.2.277-beta - 2026-12-11
- Mixer video drop zone now sits beside the lanes at full lane height with drag highlighting; mute keeps each volume slider value, Ctrl+wheel text scaling is smooth on both text surfaces, range markers sit below ruler labels, and Studio mode transitions respect reduced motion.

## 0.2.276-beta - 2026-12-11
- Moved the Mixer and Clip editor switcher into the centered top bar beside the Voice title, model selector and settings.

## 0.2.275-beta - 2026-12-11
- Mixer layout repair (supersedes the 0.2.272 picture row and the 0.2.273 readout placement): the video picture and its mute/volume/Remove video/Export SRT controls render once in MixerPanel in a full-width row above the lanes, with the rail keeping only load/replace and collapsing to its 32px tab; the timer row sits above the timestrip with the range label as a static span in its first cell; head/lane alignment is by construction through --mixer-readout-height, --mixer-ruler-height and the shared --mixer-collapsed-height (96px) used by both the short SFX/MUSIC heads and their collapsed lanes, and short heads keep their mute/volume and lane action icons visible instead of hiding them. tests/mixerVideoLayoutSource, mixerVideoMuteSource, mixerChromeLayoutSource, mixerTrackHeadersSource, mixerTrackLayoutSource, mixerTimelineSource, mixerLayoutLikeEditorSource, mixerParitySource and srtExportSource retargeted.

## 0.2.274-beta - 2026-12-11
- Clip editor: the one bottom player bar stays visible exactly as in the Mixer (Stop, Play/Pause, working seek and volume shared through panelTransport, speed and Start Reading hidden, prev/next disabled with their reasons) and the portalled Stop/Play and volume below the lane are gone; ClipEditor registers toggle/stop/seekTo and reports seconds position/total like the Mixer. tests/clipEditorSource, editorModeSource, mixerFullWidthSource, mixerBarControlSource and mixerKeysSource retargeted.

## 0.2.273-beta - 2026-12-11 - Mixer chrome: readout into lane wrap, toolbar under lanes, range label below ruler
## 0.2.272-beta - 2026-12-11 - Video layout: VIDEO track head last, full-width picture row with controls, lane order retargeted
## 0.2.271-beta - 2026-12-11
- Mixer video: the mute and volume state now reach the <video> through MixerPanel -> VideoRail -> MixerVideo, which writes video.muted and video.volume in an effect keyed on those props (on mount and on change, no URL revoke, so a StrictMode remount keeps the same URL), and the disabled audio-only "Remove video audio" X is gone, leaving one "Remove video" that removes the reference and clears the audio-removed flag; that flag still restores from a saved session but no current UI sets it. New tests/mixerVideoMuteSource.test.mjs; tests/mixerVideoSource and tests/mixerTrackHeadersSource retargeted. Full npm test 2087 pass, 0 fail.

## 0.2.270-beta - 2026-12-11
- The studio switcher is now one fixed tab strip (Mixer then Clip editor) in the reader-head centre column with one fixed actions zone beside it (the portal slot plus the mode Close), so switching modes no longer moves or jiggles the switcher; the single strip binds aria-selected to mixerOpen/editorOpen and each tab is a no-op when active and otherwise closes the current mode and opens the other, and the Close binds closeMixer when mixerOpen and closes/clips the editor otherwise. The two old per-mode strips and their branch-only Close are gone. tests/studioTabsSource, editorMixerSwitchSource, studioHeaderSource, mixerHeadSource, mixerHeadGroupSource, mixerLayoutSource and clipEditorSource retargeted to the single fixed strip. Full npm test 2083 pass, 0 fail.

## 0.2.269-beta - 2026-12-11
- Studio tabs renamed to "Mixer" and "Clip editor" in a fixed order (Mixer first, Clip editor second) in both reader-head tab strips so pressing one can no longer swap the other's label; the Text toggle is now rendered only in the Clip editor branch and the app-root drawer class is gated on editorOpen so it no longer applies in Mix, which has no text editor; the Mixer video rail gains an Export SRT button that writes the voice captions (captionSegments) as <name>.srt through buildSrt and the same picker-first saveFile flow as the Clip editor, disabled with "Load a video first." when no video is loaded. Full npm test 2083 pass, 0 fail.

## 0.2.268-beta - 2026-12-11
- Studio theme: the dark indigo/teal/coral palette is in :root with every old variable name kept, and the hard-coded greys/near-blacks that repeat are aliased to the tokens; pure black is not a :root surface. tests/themeTokens.test.mjs (6).
- Studio header: one three-zone .studio-head grid (1fr auto 1fr) shared by Clips and Mix, a 32px segmented tab switch in the centre, and the right zone holding the portal slot plus the mode Close. src/App.jsx head and src/App.css; tests/studioHeaderSource.test.mjs (7).
- Text drawer: a Text toggle in the left head zone with in-memory studioTextOpen, and a scoped :has rule giving Mix mode a 33.33/66.67 split with a swapped-order variant; no new storage key. src/App.jsx/src/App.css; tests/studioTextDrawerSource.test.mjs (6).
- Mixer track headers: a 208px header column holds VOICE/SFX/MUSIC names, mute, volume and the lane actions, the under-lane controls rows are gone, empty SFX/MUSIC lanes collapse to a 44px dashed strip, the toolbar row moves before the ruler, and "Mixer saved" is logged but no longer shown in the strip. src/MixerPanel.jsx/src/App.css; tests/mixerTrackHeadersSource.test.mjs (5) and mixerTrackLayoutSource/mixerTimelineSource/mixerSfxLaneSource/mixerHeadSource/mixerMuteButtonSource retargeted.

## 0.2.267-beta - 2026-12-11
- Mixer: fixed the video blob URL being revoked too early after the rail refactor. MixerVideo no longer revokes the object URL on unmount (the rail remounts that element for the collapsed tab and in StrictMode, which revoked a URL the panel still served and left the next <video> with ERR_FILE_NOT_FOUND); MixerPanel now owns the URL and revokes the old one on replace and remove and the current one on a real unmount, with a mounted ref plus setTimeout(0) so a StrictMode remount survives. tests/mixerVideoSource.test.mjs and tests/mixerVideoRailSource.test.mjs retargeted from "the unmount revoke must stay" to the new ownership; full npm test 2053 pass, 0 fail.

## 0.2.266-beta - 2026-12-11
- Mixer: the video reference moved out of the head into its own right rail (collapsed 32px tab when empty, dashed drop zone and Load video when expanded, picture + name/offset/duration + Replace video when loaded; aspect-derived width 200-420px, 16:9 before metadata; audio drop/selection offers the inline music choice; one file per drop with the exact "Drop one video file at a time." message; lane Remove collapses the rail). The head keeps the source select and Download; the lane keeps mute/volume/Remove video audio/Remove video. Same pass restyled the panel with 16px padding/gap and 16px lane/track/head-group spacing, lane height 140px and the 160px name column unchanged. Added videoRailWidth and tests/mixerVideoRailSource.test.mjs; retargeted the old head/Load-video and 12px gap source assertions. Full npm test 2053 pass, 0 fail.
- Studio view: Clips and Mix tabs replace switch buttons; unified source dropdown and Download button in shared head slot (studio-head-group) for ClipEditor and Mixer; pure studioTabs module with tabState/studioDownload logic; retargeted 8 source-scan test files.

## 0.2.264-beta - 2026-12-10
- Mixer playhead: the playhead line now stops at the music lane bottom too, using the same measured lanes range as the range tint and zoom, so it no longer runs under the MUSIC volume slider; the ruler keeps its own playhead handle. tests/mixerRangeSource.test.mjs gained a playhead assertion; full npm test 2009 pass, 0 fail.

## 0.2.263-beta - 2026-12-10
- Mixer range controls: a Toggle the range button with a two-brackets icon sits next to Zoom in/out, starts the full mix when no range exists and clears it when one does, and highlights when on; the ruler's X clear button is gone. The range tint and the range Zoom button stop at the music lane bottom instead of running under the volume slider, with the zoom moved to the range's bottom-right. Loop playback now restarts at the range in, not 0, when the mix ends with a range set. tests/mixerRangeSource.test.mjs and tests/mixerPlayheadDragSource.test.mjs updated; full npm test 2008 pass, 0 fail.

## 0.2.262-beta - 2026-12-10
- Mixer: Shift + left drag in any lane scrubs the timeline (the playhead and readout follow the pointer, audio pauses on the first move and resumes on release, the click after the drag is skipped); the ruler keeps Shift + drag for the preview range, and lane controls, trim/fade handles and range handles keep their own behaviour. Shortcuts panel and README gained the entry; full npm test 2007 pass, 0 fail.

## 0.2.261-beta - 2026-12-10
- Mixer video: fixed blob URL revoked too early in development (StrictMode double-mount). The object URL is now only revoked on unmount in MixerVideo.jsx (empty deps); MixerPanel already revokes the old URL when replacing the video. The video element no longer receives a revoked URL, fixing ERR_FILE_NOT_FOUND and the "cannot show this video" error. tests/mixerVideoSource.test.mjs updated; full npm test 2007 pass, 0 fail.

## 0.2.260-beta - 2026-12-10
- Mixer: clicking away from a lane volume slider blurs it through the existing box-select pointerdown listener, so the lane deselects and the spacebar returns to play/pause with no focus ring; regression test added to tests/spaceRangeSource.test.mjs; full npm test 2007 pass, 0 fail.
## 0.2.259-beta - 2026-12-10
- Mixer: space now toggles play/pause while a lane volume slider is focused (the mixer space guard allows input[type=range], mirroring the general branch); regression test tests/spaceRangeSource.test.mjs; full npm test 2006 pass, 0 fail.
## 0.2.258-beta - 2026-12-10
- Task 5 review fix: a saved clips mix whose scopeValue no longer matches the current pushed-clips scope is refused with the exact unavailable-audio message and loads nothing (guard in the restore effect and applySavedMix); regression test tests/mixerSaveScopeSource.test.mjs; full npm test 2005 pass, 0 fail.
## 0.2.257-beta - 2026-12-10
- Mix save wiring: the Mixer saves the JSON-safe session plus the music Blob to the voice-mix/mixes store under the project id, debounced 800 ms and flushed on unmount, restores a saved mix on open when there is no session (re-decoding the music at the voice rate, with the exact clip/video/effect messages), and App forgets the matching mixes on project forget and Forget all. tests/mixerSaveSource.test.mjs (7 tests); full npm test 2004 pass, 0 fail.
## 0.2.256-beta - 2026-12-10
- Pure modules: src/srt.js (SRT build/format), src/mixArrange.js (arrangeClips/defaultLayout/arrangedSeconds/600 s cap), src/sentenceCuts.js (cutsAtSentences) and src/mixSaveModel.js (JSON-safe saved mix) with four new test files.
- Clip editor: an SRT button next to Download clips that writes one <base>.srt through the same picker-first save flow and adds it to the ZIP next to the cut list, plus a Cut at sentences button that aligns each chunk, drops cuts within 200 ms of existing ones and adds the batch in one undo step.
- Mixer: clips arrive as a Clips (n) source option, are laid out with a 0.3 s gap and arranged into one mono buffer with no engine change; a new MixerBlocks lane drags blocks with a 4 px threshold, 600 s clamp, Ctrl snap and double-click reset, one history entry and one rebuild per release, with the overlap message and the 600 s voice-too-long reason; blockOffsets is a session field and is cleared on new text or a file drop.
- Mix save: src/mixStore.js adds the voice-mix/mixes store with commit-safe get/put/remove and a fake-IndexedDB test; the save/load/forget wiring in MixerPanel and App is the owner's live check.
## 0.2.255-beta - 2026-12-10
- Mixer session survives a switch to the Clip editor and back (in-memory snapshot from a live ref, restored through initialisers, cleared on new text or a file drop); one-click "Mixer" and "Clip editor" buttons in the reader head, desktop only; pure video rules in src/mixVideo.js and video files in the folder panel; a video reference lane and picture in the Mixer with offset drag/double-click reset, mute, volume, remove audio and remove video, a caption at the playhead, a timeline that includes the video end and a Download mix that uses the same mix length without video audio.

## 0.2.254-beta - 2026-12-10
- Clip editor: the clip row's Push voice to Mixer lane icon moved into its own 28px grid column right beside the Download clip icon (renamed from Push to Mixer voice lane), with the no-audio reason on a full-width second row; the row grid gained a 28px push column and both source tests were retargeted to the new placement and grid.

## 0.2.253-beta - 2026-12-10
- Lint cleanup: optional catch binding in MixerBrowser.jsx, three unused MixerPanel imports removed (snapClipOffset, newSfxRecord, placeOffset), the unused croppedTrimStart line and the dead body test helper deleted, and the mixSnap import assertion retargeted to the two-name import.

## 0.2.252-beta - 2026-12-10
- Clip editor: every clip row has a Push to Mixer voice lane icon; it adds the cut (with its fades) as a Mixer voice entry named from the first two words of the clip name, selects it in the Mixer's Voice source dropdown, and updates an existing entry for the same clip instead of adding a second one. The press does not open the Mixer; the entry is applied when the Mixer next opens.

## 0.2.251-beta - 2026-12-10
- Mixer: the scrub paint converts the playhead position to a timeline percentage (it was feeding the timeline pixel width into a '%' value, so the playhead was off-screen during a drag and only appeared on release).

## 0.2.250-beta - 2026-12-10
- Mixer: playhead scrub now paints and seeks once per animation frame and the two follow loops wait while a drag is active, so the playhead tracks the pointer without per-event lag or snapping back.

## 0.2.249-beta - 2026-12-10
- Mixer: the restored playhead is clamped to the loaded mix length, not the voice length, so a saved position in the music/SFX tail survives a reload.

## 0.2.248-beta - 2026-12-10
- Mixer: persist zoom, pan and playhead in one storage entry; restore the view and clamp it to the loaded voice.

## 0.2.247-beta - 2026-12-10
- Mixer: dragging near the playhead scrubs instead of panning (pauses on the first move, seeks live, resumes on release), and the click after a drag no longer seeks twice.

## 0.2.246-beta - 2026-12-10
- Mixer: the Voice source dropdown labels its joined entry "Joined chunks" instead of "Ready chunks 1 to N (joined)".

## 0.2.245-beta - 2026-12-10
- Mixer: the SFX click-or-drop hint also spans the lane width (left/right 0) so the text is horizontally centered as well as vertically centered in the bottom lane.

## 0.2.244-beta - 2026-12-10
- Mixer: the SFX click-or-drop hint is vertically centered in the bottom SFX lane (second row, top 70px, bottom 0) instead of sitting at the very bottom; the centered empty-state message stays centered in the lane.

## 0.2.243-beta - 2026-12-10
- Mixer: the SFX row-limit refusal now shows only in the bottom status bar, which auto-hides it after 6 s; the SFX click-or-drop hint sits at the bottom so it does not overlap the centered empty-state message.

## 0.2.242-beta - 2026-12-10
- Mixer: removed the SFX lane Loop button; SFX clips no longer loop from a lane toggle.

## 0.2.241-beta - 2026-12-10
- Shortcuts audit: the Mixer group gained the Space row (play or pause the mix) and README lists it; every other catalog entry was checked against its keydown handler and left as is.

## 0.2.240-beta - 2026-12-10
- Mixer: box-select starts only in the effects lane, never in the music lane, voice lane or ruler.

## 0.2.239-beta - 2026-12-10
- Mixer: the music-clip box ignore now uses the drawn block's real rect (the old lane-percentage check was off by the wave-box border), so dragging the clip no longer starts the selection box; F toggles the folder panel and focuses its filter, Ctrl+F focuses the text search field, documented in the catalog and README.

## 0.2.238-beta - 2026-12-10
- Mixer: the "Effects limit reached" message no longer appears under the SFX lane (it stays in the status bar); dragging the music clip no longer starts the box selection tool, it drags the clip.

## 0.2.237-beta - 2026-12-10
- Mixer box select v3: the box is a 14% accent wash with an accent border (nothing opaque under it); selected SFX and music blocks get a 2px coral ring drawn as a pseudo-element above the block canvas (the inset shadow was hidden behind `.mixer-sfx-canvas`); box-selected multiple effects move together with a live preview while dragging and commit in one history push (2-row refusal); Alt+drag duplicates the selection or the pressed clip and selects the copies; clicking empty mixer space with a selection clears it (the effects-lane picker is suppressed on that click); shortcuts and README updated; tests/mixSfxLane.test.mjs and tests/mixerBoxSelectSource.test.mjs.

## 0.2.236-beta - 2026-12-09
- Mixer box select: the portal now sizes the box from boxStyle(boxRect) (width/height from the right/bottom edges) instead of reading undefined width/height, so the box is its real size.

## 0.2.235-beta - 2026-12-09
- Mixer box select v2: a left drag from anywhere in the app with the Mixer open starts a box (document-level pointerdown, capture phase, no lane pans); Shift/Ctrl adds; Delete removes the selection in one push and the music through Remove music; the box is a fixed portal in client pixels; user-select none in the panel (inputs/textareas excepted) plus body.dragging rules; a moved box suppresses exactly the next click so the picker/seek do not fire; the shortcuts key is Drag (anywhere). Tests updated; pointer behaviour/layout still need a live pass. Chunk/voice lane unaffected.

## 0.2.232-beta - 2026-12-09
- Mixer preview range: the lane wash is now a slight faded teal (10% accent) instead of coral; the dashed edge strokes stay faded coral. Undo/redo now covers the range: I/O, Alt+X, the clear button and range-handle/ruler drags (one entry on release) commit into the shared Mixer history, and undo/redo restore the range (clamped to the mix), so Ctrl+Z brings a deleted range back. Tests: tests/mixerRangeUndoSource.test.mjs.

## 0.2.231-beta - 2026-12-09
- Mixer preview range: edges are now faded coral dashed strokes (lane tint and ruler band) over a very slight coral wash, so the range reads at a glance while the waveforms stay visible; Ctrl held while pressing I/O or dragging a range handle snaps that edge to the quietest spot in the voice (clipSnap snapToQuiet, 80 ms radius); a Zoom button on the range band zooms the timeline to exactly the range (clamped view, minimum span). Both are in the shortcuts catalog and README (53 items); tests/mixerRangeSnapZoomSource.test.mjs.

## 0.2.230-beta - 2026-12-09
- Mixer preview range: the lane tint is now transparent with teal edge lines, so the waveforms stay visible inside the range (it was an opaque fill painted over the lanes); the preview Loop button highlights with the teal play-active fill like mute and play. Shortcuts: new Mixer group in src/shortcuts.js (I/O/Alt+X range, Shift+drag, Delete effect, undo, Home, wheel zoom, pan, folder tree keys) shown first while the Mixer is open, plus missing General/Text/Clip-editor/Library entries audited against the code; README gains a Shortcuts section listing every entry; tests/mixerRangeTintLoopShortcuts.test.mjs.

## 0.2.229-beta - 2026-12-09
- Mixer folder panel: icons fixed at 14px in fixed-size wrappers and panel minimum width 300px so nothing squeezes on resize; expanded folders and tree scroll position persist with the remembered folder (mixBrowseStore setFolderState); recent folders list (last 5) in the empty state; double-click a file or press Enter to toggle preview; type-to-jump in the tree (mixBrowseTree typeJump); used-file badges (teal dot current music, grey dot in effects) and lazy file sizes in tooltips; tests/mixerBrowserFiveIdeasSource.test.mjs.

## 0.2.228-beta - 2026-12-09
- Mixer folder panel fixes: row and header icons can no longer squeeze when the window resizes (flex none on svgs/buttons, panel basis 300px); browser errors no longer stick on the panel (fail goes to logEvent bottom status bar plus Mixer status line, which auto-clears errors after 6 seconds); tests/mixerBrowserErrorIconsSource.test.mjs.

## 0.2.227-beta - 2026-12-09
- Mixer folder tree model: pure src/mixBrowseTree.js (nodeId, parentOf, toggleExpanded, flattenRows, keyAction reusing src/mixBrowse.js helpers; rows carry depth, query searches loaded folders only); tests/mixBrowseTree.test.mjs.
- Mixer folder panel as a tree: src/MixerBrowser.jsx rewritten (300px full-height panel via .mixer-body stretch, chevron rows, keyboard arrows/Home/End/Space, drag ghost and dragend reset); tests/mixerBrowserTreeSource.test.mjs; tests/mixerBrowserSource.test.mjs and tests/mixerLayoutLikeEditorSource.test.mjs retargeted.
- Remembered Mixer folder: pure src/mixBrowseStore.js (IndexedDB voice-mixer-browser, read-only handle stored, Reconnect after one permission click); tests/mixBrowseStore.test.mjs, tests/mixerBrowserRememberSource.test.mjs.
- Mixer preview play: per-file Play preview / Stop preview on its own Audio element, object URL revoked on ended/error/stop/catch/cleanup, mix and Requests counter untouched; tests/mixerBrowserPreviewSource.test.mjs.

## 0.2.226-beta - 2026-12-09
- Mixer range and browser helpers: pure src/mixRange.js (normalizeRange, setIn, setOut, loopTarget, startPosition, sliceRange, rangeSuffix; seconds) and src/mixBrowse.js (isAudioName, sortEntries, filterEntries, capEntries, toggleSelection reusing MUSIC_EXTENSIONS); tests/mixRange.test.mjs, tests/mixBrowse.test.mjs.
- Mixer SFX lane hint: always-visible teal capital line CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS inside the static lane content box, pointer-events none so clicks still open the picker; tests/mixerSfxHintSource.test.mjs.
- Mixer preview range and loop: I/O set the range, Alt+X clears, Shift+drag and two handles on the ruler draw it, band and lane tint follow the view, Loop button (clip editor svg) repeats the range or whole mix in the existing position loop, and Download mix slices the rendered mix with the range suffix in the file name; tests/mixerRangeSource.test.mjs.
- Mixer folder panel: read-only src/MixerBrowser.jsx behind a toolbar toggle, 260px column beside the timeline, lazy folders, filter, 500-entry cap, drag by custom type onto music/effects lanes and Use as music / Add as sound effect buttons reusing the existing drop paths; tests/mixerBrowserSource.test.mjs.

## 0.2.225-beta - 2026-12-09
- Mixer: the view is built from the mix length in samples (mixSamples), not seconds or the voice length; a full view stays full when mixSec changes and a zoomed view keeps its start and span clamped; draw effects depend on mixSamples.
- Mixer: voice peaks draw only in the voice fraction of the view (voiceSec/mixSec of a full view) instead of stretching the first samples over the whole lane.
- Mixer: effect fade ramps use block-local coordinates (0 to 100 across the block) instead of lane coordinates copied from the music ramp.

## 0.2.224-beta - 2026-12-09
- Mixer: timeline equals longest non-looping lane (voice, music, effects) capped at 660 s; plan.durationSec drives engine end; export pads voice with zeros after 600 s voice limit.
- Mixer: music and effects drag-out crop (left overshoot becomes trimStart); left trim handle restores crop (offsetMin 0); both commit trimStartSec and offsetSec in ONE history entry via edgeCropMove.
- Mixer: SFX lane two fixed rows with divider, end-to-end multi-drop, fade triangles copied from music, crop handles on every block >24px screen width, fitMove refuses third overlapping row.
- Mixer: middle-mouse pan on lanes wrap with onPointerDownCapture; separate midPanRef; onMouseDown/onAuxClick preventDefault for button 1; no block/handle/trim/fade handler runs for button 1.
- Pure helpers: src/mixTimeline.js (mixSeconds, clipEndSec, padToSeconds), src/mixEdgeCrop.js (edgeCropMove with round3), src/mixSfxLane.js extended (SFX_MAX_ROWS=2, rowsNeeded, placeEffects, fitMove).
- Stale "Music starts after the end of this voice" warning removed; .mixer-warning user-select: none.

## 0.2.223-beta - 2026-12-08
- Mixer: the music file name sits after the music icons (teal, ellipsis, full name in the title) instead of at the row start; the static MUSIC label is back at the row start.
- Mixer: triggered Duck and Loop icons (music and SFX) now highlight with the same play-active teal fill as the mute buttons; the old mix-row active rule is removed and the pressed-style tests retargeted.

## 0.2.222-beta - 2026-12-08
- Mixer: the duplicate per-clip SFX volume slider is gone (adding a clip no longer makes a second volume control appear); the lane master slider is the only SFX volume control.
- Mixer: lane titles, mute buttons and volume sliders align in fixed columns (160px title slot, 540px sliders), and muting SFX now dims its lane like voice and music.
- Mixer: music Duck and Loop sit next to the music Remove X (like the SFX icons in the SFX row); the MUSIC and SFX titles show only under their lanes in teal, with the music file name under the music lane and no title in the head row (dead head-name CSS removed); tests retargeted accordingly.

## 0.2.221-beta - 2026-12-08
- Mixer: lane order is now chunks (voice), SFX, music; Undo, Redo and the zoom buttons sit in the row under all lanes.
- Mixer: the SFX lane adds several clips by clicking the lane (multi-select picker) or dropping files, and its controls row reads SFX, mute, volume slider, Remove X exactly like the other lanes (the slider is the lane master gain).
- Mixer: SFX has its own Duck and Loop icons: Duck follows the voice with the same envelope timings as music duck (effects bus curve live, envelope multiply in Download mix), Loop loops every effect clip.
- Mixer: tests retargeted for the new row, lane order and slider counts, plus engine bus-duck and export duck tests.

## 0.2.220-beta - 2026-12-08
- Mixer: the effects lane adds clips like the music lane (click the empty lane or drop files on it; the Add effects button and the Effects title under the lane are gone) and its Remove X, like the music Remove, clears all effects at once; tests/mixerSfxLaneSource.test.mjs retargeted plus one remove-all test.

## 0.2.219-beta - 2026-12-08
- Mixer: pure sound-effects lane helpers and loader in src/mixSfxLane.js (10 MB per file, 16 clips, 60 s each, 120 s total trimmed, retained-buffer pruning for undo, exact rejection reasons) with tests.
- Mixer: third Effects lane in the Mixer (drop and Add at the voice rate, stacked rows, selection with Delete/Backspace/X, live playback through the engine setSfx with a sliced-channel cache, effects records in the Mixer history present, re-decode when the voice sample rate changes) with source tests; drop, layout, drawing and sound unproven here.
- Mixer: per-effect editing (move, trim and fade drags on separate preview state so the engine is not rescheduled mid-drag, gain slider, Loop button, one commit path through the history) with source tests; drag feel and sound unproven here.
- Mixer: Download mix now includes the committed effects through renderMix (full decoded buffers, the old call unchanged when there are no effects) with source and pure fixture tests; the saved file is unproven here.

## 0.2.218-beta - 2026-12-08
- Mixer cleanup phase 1: deleted the dead modules src/timeMap.js, src/phoneView.js and src/clipTime.js with their tests (24 tests gone); no behaviour change.
- Mixer cleanup phase 1: removed the dead .mixer-music-name CSS rule and the earlier duplicate .mixer-head-name pair (the surviving later pair is byte-identical, so nothing moves).

## 0.2.217-beta - 2026-12-08
- Mixer: the music clip length no longer sits next to the title in the top row; it is shown under the music lane at the right end of the music controls row (like the voice length), with the same formatted value.

## 0.2.216-beta - 2026-12-08
- Mixer: the music title in the top row is displayed at every width again (the head slot is no longer a positioned ancestor, so the centred title resolves against the whole head row instead of clamping to zero width above 1500px).

## 0.2.215-beta - 2026-12-08
- Mixer: clicking the empty music lane to open the picker no longer seeks the playhead (the music-lane click-to-seek in onPanUp now runs only with music loaded; with music loaded the click-to-seek is unchanged).

## 0.2.214-beta - 2026-12-08
- Mixer: the Choose File button is gone from the head row; click the empty music lane or drop a file anywhere in the panel to choose music, and the lane is teal-highlighted while a file is dragged over it (without a voice the click shows the exact reason instead of opening the picker).

## 0.2.213-beta - 2026-12-08
- Mixer: pure effects schedule plan (src/mixSfxPlan.js, one envelope proven against renderSfxBus) and history helpers (src/mixSfxState.js: plain-number records, buffers held by id outside the history) with tests.
- Mixer: live engine effects (setSfx in src/mixEngine.js): a lazy bus into master with a per-clip source and gain, and no new nodes or calls when no clips are passed; call sequences tested, sound unproven here.
- Mixer: effects bus in the export (options.sfx added in mixDown before the limiter; renderMix renders clips via renderSfxBus) with tests; nothing passes clips yet, so Download mix is unchanged.

## 0.2.212-beta - 2026-12-08
- Mixer: duck alignment diagnosis found no proven cause in code (docs/mixer-duck-align-diagnosis.md); invariant tests pin polarity, alignment and the export maths (tests/mixDuckAlign.test.mjs), no behaviour change.
- Mixer: Download mix button in the head group after Choose File (save dialog first, Settings WAV/MP3 format, a <name>-mix stereo file rendered from the trimmed music buffer and the current params via renderMix; diagnosis in docs/mixer-export-diagnosis.md).
- Mixer: pure sound-effects bus renderer src/mixSfxRender.js (renderSfxBus: trim, offset, loop, fades and gain with added contributions and no limiter) with tests; not imported by the app yet; mixSfx.js lint fix (Array.from).

## 0.2.211-beta - 2026-12-08
- Mixer: Loop and Duck are now highlighted icon buttons in the Mixer row (Loop copies the clip editor's loop icon button; Duck is a matching arrow-down icon; both use aria-pressed; the Mixer switch markup and its CSS are removed).
- Mixer: duck smoothing (first-pass attack 40 ms, hold 400 ms, release 500 ms in mixDuck.js) so the music stays ducked across word gaps and recovers gently after longer pauses instead of pumping; diagnosis in docs/mixer-duck-pulse-diagnosis.md.

## 0.2.210-beta - 2026-12-08
- Mixer: fix Duck in the live preview (the plan now carries a duck envelope computed from the voice samples, cached by identity) and remove the Duck toggle's disabled-when-on guard so it can be switched off again; the Loop code path was already complete (diagnosis in docs/mixer-loop-duck-diagnosis.md).
- Mixer: pure sound-effects clip model in src/mixSfx.js (normalize/add/remove/update clips, total seconds, packRows row stacking; first-pass limits MAX_SFX_CLIPS 16 and MAX_SFX_CLIP_SECONDS 60) with tests; not imported by the app yet, no lane built.

## 0.2.209-beta - 2026-12-08
- Mixer: lane boxes (140px), ruler strip and timer chip now match the clip editor; waveform drawing already used the same parameters.
- Mixer: one 2px coral playhead across the ruler and both lanes with a handle on the ruler (--mixer-coral #ff6f6f, declared on the Mixer panel root only).
- Mixer: zoomable timeline view (pure mixView ruler ticks, wheel zoom around the pointer, drag pan, double-click to show everything, zoom buttons, playhead follow while playing).
- Mixer: fade strip above the music waveform with 12px ringed handles, live ms labels and thin filled SVG ramps.

## 0.2.208-beta - 2026-12-07
- Mixer: fades can now run up to 600 seconds (MAX_FADE_SECONDS in mixPlan.js) instead of 30 seconds.
- Mixer: a fade belongs to the clip, so its gain at a clip position no longer depends on the clip offset in the plan, the live preview or the export mixdown.
- Mixer: the Voice and Music volume sliders are about four times wider (540px in the Mixer rows) and stop at 150 percent.

## 0.2.207-beta - 2026-12-07
- Mixer: fix corrupted fade, trim and block drags with a drag-kind guard, a fade-up dragOffset reset, lane-width pxPerSec and touch-action none on the handles and block.
- Mixer: pure snap helpers SNAP_PX, snapSeconds and snapClipOffset in src/mixSnap.js.
- Mixer: holding Ctrl while dragging the block or a crop handle snaps the clip edges to the lane ends, with an accent outline on the lane while a snap is active.

## 0.2.206-beta - 2026-12-07
- Mixer: flat Reader head row like the clip editor (slot and Close as direct children), the teal music info centred with a 1500px fallback, and the head group on one line.
- Mixer: pure layout helpers clipLayout and peakWindow in src/mixLayout.js.
- Mixer: the strip draws only the cropped clip's peaks inside its block, the plan uses the cropped length, and one offsetBounds clamp serves the commit, the drag readout and the trim drag.

## 0.2.205-beta - 2026-12-07
- Mixer: fix trim start handle drag jumpiness by using a single pxPerSec for block geometry and handle maths (snapshot model in mixDrag.js).
- Mixer: fix fade handle direction — fade out now moves with the mouse (pointer RIGHT grows fade out, handle moves LEFT) via fadeDrag in mixDrag.js.
- Mixer: replace CSS rotated ramps with SVG overlay anchored at block corners.
- Mixer: guard "NaN s" label in drag readout; signedOffsetText returns empty string for non-finite values.
- Mixer: centre music info in Reader head with three-column grid (1fr auto 1fr) and ellipsis truncation.

## 0.2.204-beta - 2026-12-07
- Mixer: pure trim helpers (clampTrim, trimmedSeconds, sliceTrim) in src/mixTrim.js.
- Mixer: the music strip draws the trimmed range as a block with a trim handle at each end; the engine and the export get the sliced buffer.
- Mixer: two fade handles on the block's top edge replace the typed Fade in and Fade out inputs; Duck and Loop stay.
- Mixer: pure undo/redo history in src/mixHistory.js.
- Mixer: Undo and Redo buttons and Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z for offset, trim and fades.

## 0.2.203-beta - 2026-12-07
- Mixer: the source select, Choose File and Close sit in one right-aligned head group with the music name truncating to their left; the voice length is a bare time under the voice wave.
- Mixer: Remove is an X and the music strip repaints empty when the music is removed.
- Mixer: the muted voice or music button lights up like the player's active button.
- Mixer: drag the music strip to set the offset (double-click resets, a plain click still seeks) and the Offset slider is gone.

## 0.2.202-beta - 2026-12-07
- Mixer: the source select, voice length and Choose File moved into the Reader head; music keeps playing when a single chunk is the source.
- Mixer: the voice and music mute switches became speaker icon buttons that dim the muted wave.
- Mixer: Remove moved under the music strip and now clears the music, offset and warning; the Offset input became a -60..+60 s pill slider with double-click reset.
- Mixer: Duck shows "Not available in the live preview yet."; Loop and the fades are wired to the plan.

## 0.2.201-beta - 2026-12-07
- Mixer: the two wave lanes are back to their old height (the track keeps its 220px cap, so `flex: 1` no longer stretches them).
- Mixer: Space plays the mix again (the Mixer branch now preventDefaults before toggling) and the speed slider is hidden while the Mixer is open.
- Mixer: Choose File Only and the X remove button sit in the Reader head next to Close, with the teal music name between them.

## 0.2.200-beta - 2026-12-07
- Mixer: the bottom player bar stays visible (only Start Reading is hidden) and drives the Mixer through one control handle; the Mixer's own transport row, preview volume and keydown handler are gone.
- Mixer: Space, Left/Right (5 s, 10 with Shift) and Home act on the mix; previous, next and speed are disabled with their own reasons.
- Mixer: the clip editor's big centred timer sits above the ruler, the panel is a plain top-aligned column with the Duck row 12px below the music controls, and the music name stays on one line.

## 0.2.199-beta - 2026-12-07
- Mixer sliders fixed: the preview volume and seek sliders use the same `pill-slider mixer-volume` wrapper as the track volume sliders, so the absolutely positioned `.mixer-panel .slider` rule no longer stretches them over the window; the seek wrapper widens with `.mixer-seek-wide` (flex, min-width 200px).

## 0.2.198-beta - 2026-12-07
- Mixer music limit: music files capped at 10 minutes (600 s); reject with exact message if longer.
- Mixer hides bottom player bar: `mixer-mode` class on app root, CSS rule hides player when open.
- Mixer transport: seek slider (ruler drag) and preview volume slider added; `setVolume` on mixEngine.
- Mixer ruler: 0–10 min range with 1 min major, 15 s minor ticks.
- Mixer layout: warning rendered once under music controls; `margin: auto` removed from `.mixer-track`; track/lanes gaps set to 12px.
- Mixer keyboard shortcuts (Task 4): Space toggles play/pause, Home seeks to 0, ArrowLeft/Right seek ±5 s (Shift ±10 s); typing guard matches ClipEditor.
- Plan: `docs/mixer-edit-plan.md` created for the editing port (read-only).

## 0.2.193-beta - 2026-12-06
- Mixer really fills the width: the Reader panel spans every column (grid-column 1 / -1, order 0, width 100%) and the clip editor two-thirds rules no longer name mixer-open.
- Mixer source dropdown works: the value is the selected scope id, a request counter makes the latest choice win, a failed load keeps the previous voice and restores its scope id, and the select is disabled only with one option.
- Mixer music: one shared applyMusicFile path loads, replaces and removes music; the same file can be chosen twice; every button reads React state, never a ref.
- Mixer drag and drop: the whole panel is the drop target, a file over it highlights the music box with the Text panel tint, two files warn, and the empty hint lists the real limits.
- Mixer readability: the offset shows three decimals in a wider field, the music name truncates with the full name in the title, the ruler labels use the dim colour, and the tracks are 12px apart.
- Mixer audit fixes: Escape closes the Mixer (a focused field only blurs) and durationSec is declared above its first read.

## 0.2.192-beta - 2026-12-06
- Mixer layout: the Mixer spans the full width (Text panel and column handles hidden, saved widths untouched), the Resume/paused strip is hidden, and the bottom player bar plus Space and Left/Right are locked with "Close the Mixer first."
- Mixer tracks: the label, mute toggle and volume slider sit in one controls row under each full-width wave; both toggles carry a title and an aria-label.
- Mixer timeline: the ruler, both waves and the playhead share one positioned box and one percent conversion; the playhead is drawn in the ruler and each wave.
- Mixer music button: Choose music file is disabled only with no voice or while the voice loads, and Remove only with no music, each with its exact title.

## 0.2.191-beta - 2026-12-06
- Mixer repair: voice auto-loads the first ready chunk on open; timeline ruler with ticks and times; playhead scoped to the lanes; lanes fill the height; Mute/Duck/Loop as switches and editor-style Play/Stop controls.

## 0.2.190-beta - 2026-12-06
- Mixer timeline: parameters row (Duck, Loop, Fade in/out, Offset), live preview with playhead/readout, music offset drag, Mute and volume per track, edge-case handling (scope lost, music before voice).

## 0.2.189-beta - 2026-12-06
- Mixer is a dedicated Reader section: it replaces the Reader body, uses the head Close, and its Voice/Music/status sections use the Download card look.

## 0.2.188-beta - 2026-12-06
- Mixer part 1: live-engine preview limiter, Mixer panel shell with voice and music sources.

## 0.2.187-beta - 2026-12-06
- Add pure mix export module (renderMix, encodeStereoWav); mixer duck and parity diagnosis, real-voice try tool.

## 0.2.186-beta - 2026-12-06
- Clip name field selects on focus and Enter leaves it; Download clips shows the selected count; Selected shows the summed duration; clips under 100 ms are marked short; the clip list follows the playing clip; [ and ] move the playhead between cuts.

## 0.2.185-beta - 2026-12-06
- Removed the unused `before` local in playerEngine jump; focus returns to the opener when the settings drawer, shortcuts panel or clip editor closes by button or Esc.

## 0.2.184-beta - 2026-12-06
- Arrow Left/Right nudge the selected cut 1 ms (Shift 10 ms) in the clip editor; Tag library Save with an empty field resets to the default location.

## 0.2.183-beta - 2026-12-06
- Audit leftovers: revoke the selection blob URL when play throws, warn once when the text cannot be saved, add accessible names to the API key field and the Load/Clear buttons, collapse the player play if/else, memoize chunks and stats.

## 0.2.182-beta - 2026-12-06
- Extracted cancelScheduler and downloadBlob helpers in App.jsx; the scheduler cancel now logs one status line on failure.
- The voice/chunk-size effect and provider/file-drop paths clear stale per-chunk notes and reset the scheduler UI to idle.

## 0.2.181-beta - 2026-12-05
- Lint cleanup, no behavior change: removed the unused onClose parameter from LibraryPanel.

## 0.2.180-beta - 2026-12-04
- Reader header: shows the chosen voice name (Fish "Selene", HeyGen's name) instead of the raw id, "Random" when no voice is set and "Custom ID" for a custom id.

## 0.2.179-beta - 2026-12-04
- Settings: restored the HeyGen voice dropdown (it had turned into a text input); providers that list plain voice names keep their select, Fish keeps Random + Custom ID.

## 0.2.178-beta - 2026-12-04
- Settings: fixed the Fish voice dropdown — "Custom ID..." is now selectable and shows the input below (it was snapping back to Random); the input is hidden until Custom ID is chosen, so the row stays one line otherwise.

## 0.2.177-beta - 2026-12-03
- Settings: the Fish voice row is two lines — label and select on top (select shrinks with an ellipsis), the custom ID input full width below; HeyGen keeps the same row height with a hidden placeholder slot. Random option relabelled "Random (chunk)".

## 0.2.176-beta - 2026-12-03
- Settings: the Fish Audio providers (S2.1 Pro and S3 Pro) get a named-voice dropdown with a Random option and a Custom ID box. The stored value stays the voice id string, so the request path and the cache key are unchanged.

## 0.2.175-beta - 2026-12-02
- Clip editor: clip rows now act like Tag library rows — whole row is the play target (click toggles play/pause with loop behaviour), hover shows the Settings-cog highlight, playing shows the teal outline. Row gets tabIndex=0 and Enter/Space keyboard activation (guarded to row only). Play button keeps its handler with stopPropagation. CSS reuses library-row hover/playing rules via selector lists; reorder/drop-target priority unchanged.

## 0.2.174-beta - 2026-12-02
- Selects: open dropdowns now use the app panel style via @supports (appearance: base-select) and the app option colours (hover and selected) instead of the browser blue.

## 0.2.173-beta - 2026-12-02
- Settings panel: provider button order changed to Fish 2.1, Fish 3, HeyGen.

## 0.2.172-beta - 2026-12-02
- Settings panel: Voice row label uses the short built-in names (Fish 2.1 / Fish 3 / HeyGen) and falls back to the provider label for owner-added providers.

## 0.2.171-beta - 2026-12-02
- Settings panel: provider buttons widened (wide-lg picker) and labels shortened to Fish 2.1 / Fish 3 / HeyGen; the Voice row label follows the selected provider (Voice (Fish 3), Voice (Fish 2.1), Voice (HeyGen)).

## 0.2.170-beta - 2026-12-02
- Settings panel: third provider button added to the provider picker for Fish Audio S3 Pro Free (Fish Audio, HeyGen, Fish S3 Pro selectable).

## 0.2.169-beta - 2026-12-02
- Fish Audio S3 Pro Free added as a built-in free provider (fish-audio/s3-pro:free, mp3, default voice, tags and breaks untested). Not added to TAGS_TESTED_ON.

## 0.2.168-beta - 2026-12-02
- Tag library tweaks. Row A swapped: the All/Male/Female tabs sit on the left and the voice select on the right (space-between), and the select no longer grows (flex: 0 1 45%) so it stays shorter and leaves a gap after the tabs. Settings Tag library card simplified: the read-only samples-location row is gone; only the card label, the input and Save/Reset remain. Tests updated.

## 0.2.167-beta - 2026-12-02
- Tag library final layout pass. One TabRow component renders both the All/Male/Female filter and the category filter, styled by the slash menu's own .slash-tabs button rules (selector lists extended in place; no new colours, paddings, borders or radii). Panel order: voice select + gender row (one flex line, select flex: 1 1 auto with ellipsis), category row (wraps), full-width find-input search, the unchanged list; no footer. The samples location moved to a last Settings card: current effective root as dim ellipsized text with its full value as title, one input with placeholder "Default: <root>", Save validated by libraryRoot, and Reset disabled with the title "Already using the default location." when there is no override. New pure withLibraryRoot(raw, root) read-modify-writes voice.library so the panel's voice, gender and category survive; App owns libraryRootOverride and passes rootOverride to the panel, whose manifest effect reruns on a root change (cache keyed by full root URL). Tests: withLibraryRoot, two-root cache, source scans; 2.94e tab/footer assertions rewritten.

## 0.2.166-beta - 2026-12-02
- Tag library layout polish. Width: while library-open the Text panel takes two thirds and the Reader one third (desktop only, swapped-order variant mirrors it; phone block untouched; editor-open widths unchanged). Head: the Close button is right-aligned in the Reader head with the same container, class and hover as the clip editor's Close. Toolbar: one non-shrinking block, row 1 voice select + search, row 2 gender and category text tabs with flex-wrap, no overflow-x and no fixed height; subtle text-tab style (dim, teal active with a 2px underline); category short names mapped by id (Emotion, Delivery, Sounds, Scenes, Tone, falling back to the TAG_CATEGORIES label). Rows: the whole row is the click/Enter/Space target calling the same playTag; a decorative aria-hidden 28px play/stop span (not a button) plus Insert in one right-hand group; Insert stops propagation; sentence wraps and stays selectable; no-file rows are aria-disabled with their reason. Footer: "Samples: <url>" with a folder icon button (aria-label "Change samples location") replacing the Change text button; the edit mode stays. Tests: new tests/libraryLayoutSource.test.mjs plus the old layout assertions updated.

## 0.2.165-beta - 2026-12-02
- Move Tag library from dropdown panel into Reader section with calm roomy inline layout. Library renders inside Reader replacing chunk list, Download card, and Editor card when open. Reader gets library-open width override (two-thirds, desktop only). Removed fixed positioning, click-away, and orphan CSS. Toolbar: voice select + gender picker; category tabs (All + five from TAG_CATEGORIES, scrollable on phones); full-width search; list only scrolls; footer pinned with Samples root and Change. Row: Play/Stop (32px/44px), bold teal tag name, Insert at far right; sentence dim; note accent; hover = Settings cog highlight; playing = teal outline; no-file dimmed with "No sample for this voice." Esc/Close stop sample. Top-bar button: aria-pressed, disabled with "Close the clip editor first." while editor open; opening editor closes library first. editor-mode class NOT used. Tests updated.

## 0.2.164-beta - 2026-12-02
- Fix Tag library Play buttons grayed out: root cause was empty voiceId default causing tagsFor to show all tags but hasFile to check tag.files[''] (always false). Added resolveVoiceId() to always resolve to a valid visible voice; rowState() pure function for button disabled state with exact reasons; panel shows "No voices match this filter" when gender filter hides all voices; reading never disables Play; Insert disabled only while reading. Tests cover all cases.

## 0.2.163-beta - 2026-12-02
- Fix Tag library: samples now play correctly by using a shared library root for manifest and sample URLs (was missing "library/" segment in sample URLs); library location is now configurable via a footer override (path or absolute URL) with exact validation errors; failure messages are exact (HTTP status, CORS reachability, MediaError code/message); libraryRoot() in libraryModel.js is the single source of truth for the root; loadManifest and sampleUrl both take this root; no crossOrigin on Audio; prefs persist root override.

## 0.2.162-beta - 2026-12-01
- New Tag library panel (top-bar button): hear a pre-recorded sample of every delivery tag per voice and insert a tag at the last caret; samples are static files under public/library, so playing them makes no speech request and never touches the Requests counter; the manifest is fetched once by src/libraryClient.js (the only new network file, same-origin static JSON, no key); new src/libraryModel.js, src/LibraryPanel.jsx and tests.

## 0.2.161-beta - 2026-12-01
- Stop now keeps the current chunk: the player index is unchanged, the Text panel returns to the editor scrolled to that chunk with the caret there (no focus), and Start Reading begins at the first chunk whose text changed since the last run (or the stopped chunk when nothing changed) instead of always at chunk 1; the scheduler takes a playhead option so chunks before it are never requested (fixes the P1-3 setPlayhead-before-start hole).

## 0.2.160-beta - 2026-12-01
- lint cleanup, no behavior change

## 0.2.159-beta - 2026-12-01
- Load file and Clear text now call resetForNewText: both stop the voice, cancel the scheduler job, reset player state, and clear chunk notes; Load also saves the current text first (like Clear and New project), so typed text is never lost; neither clears the audio cache (Drop still does).

## 0.2.158-beta - 2026-12-01
- Reader footer follow-up: Edit clips now has its own card labelled "Editor" above the Download card, hidden while the clip editor is open; its hover matches the Start Reading button.

## 0.2.157-beta - 2026-12-01
- Reader footer: Edit clips moved out of the Download card into its own full-width row directly above the card; the card keeps the label "Download" and holds only All chunks and All joined; the phone block hides the Edit clips row.

## 0.2.156-beta - 2026-12-01
- The / insert menu no longer opens on the "/" of a break tag or a slash inside a word or URL (slashContext returns null), so Enter starts a new line instead of being swallowed; a validated insert still replaces only [slashIndex, caret].

## 0.2.155-beta - 2026-12-01
- The delivery tag list in src/deliveryTags.js is replaced with HeyGen's official tags: five categories (Emotion, Delivery, Acoustic event, Scenario, Tone), 58 tags, RETEST_TAGS emptied; tests updated for the new list and count.

## 0.2.154-beta - 2026-11-30
- Cancelling the clip save dialog no longer hides the editor body (exportMsg is a strip above it, AbortError logs "Save cancelled" with no message); changing or adding a break and pressing Start Reading reuses the cached raw audio (scheduler derives on a derived-key miss, handleStart resets the player and pause state when the chunk texts changed) with zero requests. Three tests added.

## 0.2.153-beta - 2026-11-30
- Fullscreen Play is now a sibling of the exit button so the playerbar transition no longer slides it; the Cache section is merged into the Projects card footer as a 50/50 Forget all / Clear cache row with the note "Stored in this browser only."; Left/Right seek 5 s (Shift 10 s) via the new pure src/seekNudge.js. Four source assertions retargeted, six tests added.

## 0.2.152-beta - 2026-11-30
- Projects card: Recall and Forget are one press (Recall saves the current text first), the duplicate Text panel + button is gone, the fullscreen Play button no longer slides, and every card button uses the drawer button states. Four source assertions retargeted, four tests added.

## 0.2.151-beta - 2026-11-30
- The clip editor's chunk dropdown text now uses the same faded gray as disabled buttons instead of near-white. One source assertion added.

## 0.2.150-beta - 2026-11-30
- Clip editor Select all is now a real app-style switch with a "Select all" label beside the Selected n/N counter, and the row has 20px of space above it. Five changed assertions were retargeted and one source test added.

## 0.2.149-beta - 2026-11-30
- The Text panel now follows the clip editor's chunk scope: onClipView carries the real chunk index, the panel renders that chunk's spoken text even with zero cuts or an idle clip player, and a scope switch clears the old highlight. One appended source test and one updated assertion.

## 0.2.148-beta - 2026-11-30
- The Reader note strip's Resume button and its CANCELLED panel are hidden while the clip editor is open; note text, paused/cap/error messages and handleResume are unchanged. One appended source test.

## 0.2.147-beta - 2026-11-30
- Edit clips opens as soon as one chunk has audio: new pure editorScopes builds the ready leading run, ready chunks and whole-text options; the loader joins the leading run and an open editor keeps its scope while generation continues.

## 0.2.146-beta - 2026-11-30
- Clip names and per-clip fades are saved with the markers, restored on open, and a name or fade edit now triggers the debounced save; old entries still load. Four expected literals updated, five tests added.

## 0.2.145-beta - 2026-11-30
- New project: a Text panel + button and a Projects card button save the current text, reset the session and clear the editor; Clear now saves the text first. Both new buttons show why they are disabled; six appended source tests.

## 0.2.144-beta - 2026-11-30
- The Settings drawer now has a Projects card: stored projects with lazy cached-audio counts, inline Recall with a session reset that keeps the audio cache, inline Forget and Forget all. Source-wiring tests added; one import assertion updated.

## 0.2.143-beta - 2026-11-30
- Cache existence checks are now cheap: IndexedDB `has` uses `store.count` in a readonly transaction that resolves on commit, the memory store has `has`, and the facade prefers it with the old get-based fallback. No caller changes; six appended tests.

## 0.2.142-beta - 2026-11-30
- Start Reading now saves the current text to the separate project store (fire-and-forget, counts only in the event log) and keeps a project list state for a later UI; source-wiring tests added. No UI or cache changes.

## 0.2.141-beta - 2026-11-30
- New src/projectStore.js: a separate IndexedDB `voice-projects` store with commit-safe writes, cap enforcement and tests with a hand-written fake; App.jsx untouched, not wired yet.

## 0.2.140-beta - 2026-11-30
- New pure src/projectHistory.js (project id, title, records, upsert with eviction, touch/remove/normalize, local date format) with tests and a projects handoff; App.jsx untouched, not wired yet.

## 0.2.139-beta - 2026-11-30
- fadePlan now emits explicit start and end gain points for every overlapping clip, so a clip with no fades returns to gain 1 at the cut after a fade-out; tests added and exact point/event expectations updated. App.jsx, ClipEditor.jsx and the export path untouched.

## 0.2.138-beta - 2026-11-30
- Loop fade preview in src/clipPlayer.js now starts repeats at the native wrap from the current position, plans about two minutes ahead and refreshes on a 60 s timer; tests updated and added. ClipEditor.jsx and App.jsx untouched.

## 0.2.137-beta - 2026-11-29
- Clip editor pushes fades and segments to the player from one effect, throttled to 30 ms with a pointerup flush; committed cuts are used except during a marker drag. App.jsx untouched; source tests added.

## 0.2.136-beta - 2026-11-29
- src/clipPlayer.js schedules fade gain automation through a new fade GainNode before the master gain; setFades re-schedules on play, seek, rate, loop and loop repeats. App.jsx and ClipEditor.jsx untouched; appended tests with a locally wrapped fake.

## 0.2.135-beta - 2026-11-29
- New pure src/clipFadePlan.js builds linear gain breakpoints over a sample range from the clip fades via fadeGain, with tests/clipFadePlan.test.mjs. No app wiring yet (2.78b, 2.78c).

## 0.2.134-beta - 2026-11-29
- Clip editor spacing: the Selected: n/N row and its Select all toggle now have a 12px top margin, separating the clip-list section from the icons, play buttons and volume slider above it. Source test updated.

## 0.2.133-beta - 2026-11-29
- Clip editor feedback: the selection dot now comes before the hover trash icon in each row, and the delete confirmation uses a tick and an X icon instead of text buttons while keeping the one-confirm-at-a-time and outside-click rules. The whole-text/chunk dropdown moved from the editor head into the reader head left of the renamed Download clip(s) button with a gap; the separate clip count above the waveform is gone and the top padding and row gap above the wave are reduced. Source tests updated and added.

## 0.2.132-beta - 2026-11-29
- Clip editor rows gain a trash button that opens an inline Remove/Keep confirmation (Esc, five seconds or a click elsewhere cancels); Remove deletes the cut at the clip's start, or its end for clip 1, through the existing marker-delete path so undo and fade realignment still work. Settings font weight and leading now use the same pill-slider style as the player sliders, with live fixed-width value pills, while keeping their ranges, commit timing and persistence. Source tests added and updated.

## 0.2.131-beta - 2026-11-29
- Clip editor fixes: the Refresh button, handler and empty-store message are gone while restore-on-open and autosave stay; right-click turns the blade off on the waveform or its icon only while it is on; a marker drag clears marker selection on pointerup and pointercancel while a plain click keeps the marker teal; the Select all dot lines up with row dots by reserving one scrollbar width; reorder and drop-target rows use a subtle teal fill that keeps times, buttons and unselected dots readable; clicking a row body no longer changes clip selection. Source tests updated and added.

## 0.2.130-beta - 2026-11-29
- Clip editor fixes: Refresh and restore-on-open/audio change now realign fades to the new clip count and keep fadesRef in sync; Refresh cancels a pending save before reading the store, clears marker selection, and leaves cuts untouched with a message when no saved cuts exist; the fade drag label reads from a zero-fade fallback instead of an undefined entry. The select dot has no transition and stays teal while selected on hover or active. Source tests added.

## 0.2.129-beta - 2026-11-29
- Clip editor fade handles: the fade lane is split into an upper fade-in sub-lane and a lower fade-out sub-lane so both handles at a cut are grabbable; the lane is taller (40px), the waveform is 20px shorter, and a hovered or dragged handle lifts above its neighbours. Drag, double-click reset, the live ms label and the ramp drawing are unchanged. Source test added.

## 0.2.128-beta - 2026-11-29
- Clip editor visual tweaks: the Reader head keeps Reader left with the voice name beside it and puts a small dim "Clip Editor" subtitle on a second left-aligned line; slider value pills have fixed widths (46px volume/speed, 54px seek) shared with the track fill offset; the select row reads "Selected: n/N" with its dot in the same column as the clip dots; dragged and drop-target rows use the Settings-cog hover colour with 10px corners and no teal drop line; editor Play and Stop share one 64px width. Source tests updated.

## 0.2.127-beta - 2026-11-29
- Clip editor UI: the Download all button is gone and Download selected is renamed Download clips (Select all covers the whole list); a "Clip Editor" subtitle shows under the Reader title while the editor is open and the floating centred title is gone; Stop and Play are swapped in both the editor and the general controls, and only in the editor the Play button matches the Stop height; clip name fields are equal width with the per-clip download icons in a fixed column aligned vertically; B toggles the blade tool (hint and shortcuts updated) and right-click turns it off; a reordered row shows a faded teal rectangle and the drop target is tinted; Select all is now the same dot as each row. General: the Requests pill is renamed "Requests:" and its border is removed on desktop and mobile.

## 0.2.126-beta - 2026-11-29
- Clip editor: the timer is a 19px teal counter with the clip count at the right of its row; the sample rate moved into the now line. The player strip's play/pause and stop buttons are now one shared element portalled into the editor (with 36px play-button padding), the go-to-start icon is gone while Home still works, loop moved to the leading icon group, name inputs are 97% wide with downloads adjacent, and clip selectors are padded clear of the scrollbar.

## 0.2.125-beta - 2026-11-29
- Clip editor UI: the "Clip editor" title now sits centred in the Reader head between the reader title and the export buttons; the length/chunk subtitle is gone and only the sample rate shows under the waveform. The waveform timer is a large centred dark counter, the play button has wider side padding, Select all is right-aligned with its toggle last, the shortcut hint row is gone, and clip rows put download right after the name with a dot for the selected state.

## 0.2.124-beta - 2026-11-29
- Clip editor: the typed-time row above the waveform (Cut at, marker dropdown, marker time) is gone; clicking a cut selects it and Delete/Backspace or the trash button deletes the selected cut, with the nearest-to-playhead fallback kept. The timer is now above the waveform at the right; every tool sits below it around a centred play button, with volume rightmost.

## 0.2.123-beta - 2026-11-29
- Shortcuts panel in the top bar (keyboard button or the ? key) lists only code-verified shortcuts, with the group matching the open view first; the clip editor's long hint lines are replaced by one short hint

## 0.2.122-beta - 2026-11-29
- New src/shortcuts.js lists only shortcuts verified against the code (general, text, clip editor) with groupsFor/allShortcuts helpers and a source-check test; not imported by the app yet (the panel is task 2.75b)

## 0.2.121-beta - 2026-11-29
- Highlight now paints only each line's non-whitespace core (per line), so the empty space at the start of wrapped rows in the clip editor is no longer highlighted; the `.text-hl` horizontal padding blob is removed

## 0.2.120-beta - 2026-11-29
- Fix: the clip editor was blank because four leftover setRestoreNote calls referenced the removed state (one ran on open); all are gone. The highlight trim is now a shared trimRange applied at render too, so no path (including the clip editor's static range) paints surrounding empty space

## 0.2.119-beta - 2026-11-29
- Sentence highlight no longer includes the surrounding empty space (the range is trimmed to non-whitespace); the clip editor's "restored n cuts for this audio" note is removed entirely

## 0.2.118-beta - 2026-11-29
- Clip editor volume: the editor's volume slider is now the App's one volume element portalled into the editor transport (same identity, always updates together); the duplicate editor slider and onVolumeChange prop are gone

## 0.2.117-beta - 2026-11-29
- Default volume is now 80% (player engine and the App's initial player state) instead of 100%

## 0.2.116-beta - 2026-11-29
- Mobile layout: player-bar top/bottom padding halved (30px -> 15px) with a bigger gap between the player buttons and the sliders; text panel and editor left/right padding trimmed to gain width

## 0.2.115-beta - 2026-11-29
- Mobile player bar: top/bottom padding tripled (10px -> 30px) so the controls no longer touch the player buttons

## 0.2.114-beta - 2026-11-29
- Player sliders spacing: extra left margin on the speed slider so it clears the volume slider on desktop, more gap between seek and speed on mobile, and top/bottom padding on the mobile player bar so it is less cramped

## 0.2.113-beta - 2026-11-29
- Player sliders spacing: more room between the sliders on desktop so the value pills never touch at maximum; tighter grid gap on mobile, and the mobile value pill is as tall as the thumb so the dot covers the whole number

## 0.2.112-beta - 2026-11-29
- Player sliders: the value now rides on the draggable dot (a teal pill showing %/1x, and m:ss on the seek) and updates live; the track fill is aligned to the thumb centre so the dot and fill move together with no gap

## 0.2.111-beta - 2026-11-29
- Player sliders unified: seek, volume and speed share one thicker track with a teal fill up to the current value (draggable); the pill behind the %/1x counters is removed, leaving plain teal text

## 0.2.110-beta - 2026-11-29
- Bottom player bar: the volume and speed sliders are thicker with their value (%, 1x) shown in a small pill centered on the track, replacing the separate labels to save space; mobile player bar reworked to fit

## 0.2.109-beta - 2026-11-29
- Text panel: the characters/pages/chunks helper moved into the icon row on the left of the icons, centered vertically with them (icons stay put), "(about)" is gone, and the editor is one row taller

## 0.2.108-beta - 2026-11-29
- General view tidy-up: the "Find works when reading is stopped" note and the request-needed / fits-today stats are gone; Start Reading is now the leftmost, compact button in the player controls on desktop, while the Text panel keeps it on mobile

## 0.2.107-beta - 2026-11-29
- Space toggles play/pause in the general layout (not while the clip editor is open, not while typing, not in the slash menu); the bottom-bar play/pause buttons and the Space key now share one handler; source test added

## 0.2.106-beta - 2026-11-29
- Clip editor: removed the speed slider from the editor transport entirely (including the portal attempt); the bottom bar keeps its original working slider, and the clip player still follows the shared rate; source tests updated

## 0.2.105-beta - 2026-11-29
- Clip editor speed slider: App now owns one speed control and portals it into the editor while it is open, so the two sliders are the same element with one handler and one shared style rule set; the duplicated editor slider and its old prop are gone; source tests updated

## 0.2.104-beta - 2026-11-29
- Clip editor Text panel highlight: the clip text mapper now returns exact spoken-text character ranges, the editor highlights by range instead of by string search (no whole-chunk fallback), the highlight follows the live cut preview and the playing clip, and the main player's highlight is suppressed while the editor is open with no cuts; appended tests

## 0.2.103-beta - 2026-11-29
- Clip editor header: the standalone Download CSV button and its handler are gone (the cut list is already inside both ZIPs); Download all and Download selected are right-aligned next to the Close button, and only Close gets the Settings-style hover highlight; source tests updated

## 0.2.102-beta - 2026-11-29
- Clip editor: per-clip fade handles in a lane under the ruler, draggable fade-in/fade-out with a live ms label and double-click reset, ramp drawing on the waveform, and the same fades in the ZIP, selected ZIP and single-clip download; source tests updated

## 0.2.101-beta - 2026-11-29
- Clip editor clip rows: the select tick and per-clip download now sit at the right end after the clip times; removed the selected-row accent line so selection is shown only by the tick, and the dragged row now fills with faded teal (--accent-fill) instead of dimming; Select all uses the Settings switch instead of a bare checkbox; source tests updated

## 0.2.100-beta - 2026-11-29
- Clip editor header: export buttons (Download all, Download selected, Download CSV) render into the Reader head slot next to a plain-text Close button; per-clip round selection toggles, Select all and a selected count; Download selected exports only the selected clips; the old fade toggles and All/Selected scope picker are removed, so exported audio has no fades until per-clip handles land; source tests updated

## 0.2.99-beta - 2026-11-28
- src/ClipEditor.jsx: the Text panel's editor highlight now appears only when the editor has at least one cut AND the clip player is playing or paused (was shown with zero cuts or while idle, highlighting the whole text); cleared on close and audio change; normal reading highlight unchanged; appended tests

## 0.2.98-beta - 2026-11-28
- src/ClipEditor.jsx + src/App.jsx + src/App.css: the editor's speed and volume sliders are now the bottom bar's controls (same markup, classes, aria-labels and RATES list), backed by the same playerState and handlers via new speed/onSpeedChange/volume/onVolumeChange props; the editor's own local slider state is gone and an effect applies speed/volume to the clip player (desktop only; bottom bar rules untouched)

## 0.2.97-beta - 2026-11-28
- src/App.jsx + src/App.css: while the clip editor is open the app root gets an editor-mode class and the bottom player bar and the Text panel chrome (find row, stats, Start Reading row, round icons) slide out of sight (opacity, max-height, pointer-events, delayed visibility), elements stay mounted; new tests/editorModeSource.test.mjs (desktop only; phone block untouched; text fullscreen unaffected)

## 0.2.96-beta - 2026-11-28
- src/clipExport.js: buildClipFiles, buildCutListFile and buildZipEntries take optional fades (per-original-clip { inN, outN }, overriding the legacy fade options) and only (original clip indexes to export, names computed over the full list); appended tests (no UI, App.jsx untouched, not imported by the app yet)

## 0.2.95-beta - 2026-11-28
- New pure src/clipFades.js: one linear fade per clip ({ inN, outN } whole samples) with createFades, clipLengths, setFade, realignFades, fadeGain, hasAnyFade and toExportFades; new tests/clipFades.test.mjs (no UI, App.jsx untouched, not imported by the app yet)

## 0.2.94-beta - 2026-11-28
- The highlight map and the clip editor align on the spoken text: buildChunkMap strips directives before aligning and maps the result back to the original chunk, and ClipEditor strips tags from clip text, the chunk strip and file names; new tests/spokenTextSource.test.mjs

## 0.2.93-beta - 2026-11-28
- App-made pauses are wired into the reader: a chunk with a break tag is requested once as clean text, the extra silence is derived and cached under the chunk key, the status bar and row show added/skipped pauses, and a selection read derives the same way; new tests/pausesWiringSource.test.mjs

## 0.2.92-beta - 2026-11-28
- The scheduler accepts an optional pauses config (prepare/derive/onReport): raw audio is fetched and cached under the clean text's key, the derived audio is cached under the chunk key, and a changed pause value costs no request; without the config nothing changes

## 0.2.91-beta - 2026-11-28
- New pure src/pauseApply.js (mapPausesToSpoken, applyPauses) maps pause markers to the spoken text and inserts their seconds as silence (aligned to a matched pause, snapped to a near quiet gap, or skipped with a reason); not imported by the app yet

## 0.2.90-beta - 2026-11-28
- The / menu now opens wherever a slash is typed in the Text editor, stays visible in fullscreen and on phones, and sizes tag buttons to their own text instead of a fixed-width grid

## 0.2.89-beta - 2026-11-28
- alignTimeMap now also returns pairs (matched break offset and silence seconds) and indexToTime (inverse of timeToIndex by bisection); ok:false results carry pairs [] and indexToTime null; existing fields unchanged

## 0.2.88-beta - 2026-11-28
- Typing / at a line start in the Text editor opens the same category/tag menu and replaces the command in place; inserted tags scroll into view and flash teal text for 3 seconds

## 0.2.87-beta - 2026-11-28
- Speech errors show the HTTP status (status bar, reader note and per-row note); Resume no longer re-sends a chunk rejected with HTTP 400 unless its text, voice or provider changed, and shows a note instead

## 0.2.86-beta - 2026-11-28
- The / menu now starts with category buttons; clicking one shows that category's tags as a button grid, typing still filters across categories, and arrows/Enter work on both tabs and buttons

## 0.2.85-beta - 2026-11-28
- The / command menu now renders inside the Text panel find row, so its absolute CSS anchor is the row and the tag list appears under the input; added a placement regression test and created docs/lessons.md

## 0.2.84-beta - 2026-11-28
- chunkText now protects delivery tags and break tags with private placeholders while splitting, restores them byte for byte, and merges chunks with nothing speakable into a neighbour; text without directives chunks exactly as before

## 0.2.83-beta - 2026-11-28
- New pure src/pauseMarkers.js (extractPauses, hasPauses, stripForRequest) pulls <break> tags out of the text and reports each pause's clean-text index and seconds (comma decimals, 60 s clamp, adjacent tags merged); not imported by the app yet

## 0.2.82-beta - 2026-11-28
- New pure slashContext(text, caret) in src/slashMenu.js decides whether a textarea caret is typing a slash command (line-start slash, no space after it, query <= 40 chars), with appended tests; not used by the app yet

## 0.2.81-beta - 2026-11-28
- Text panel find row: typing / opens a slash command menu (src/slashMenu.js) under the find input to insert delivery tags and break pauses at the last caret; arrows/Enter insert, Esc closes, disabled items show the model reason, inserting while reading shows "Stop playback to edit the text."; new tests/slashMenuSource.test.mjs

## 0.2.80-beta - 2026-11-28
- New pure src/slashMenu.js (BREAK_PRESETS, parseSlashInput, moveHighlight) builds the / command menu for tags and break tags from directiveSupport flags, with tests; not imported by the app yet

## 0.2.79-beta - 2026-11-28
- Per-provider directive capabilities: every provider entry in src/providers.js carries directives { tags, breaks, breakMode, reasonTags, reasonBreaks } and directiveSupport(provider) returns a validated copy with 'unknown' defaults; TAGS_TESTED_ON set to heygen/heygen-voice-1-turbo:free; tests appended; not wired into the app yet

## 0.2.78-beta - 2026-11-28
- New pure src/directives.js (TAG_RE, BREAK_RE, formatBreak, formatTag, normalizeBreaks, findBreaks, directiveRanges, safeSplitIndex, stripDirectives, stripWithMap, hasSpeakableText, insertAt) and src/deliveryTags.js (TAG_CATEGORIES, RETEST_TAGS, TAGS_TESTED_ON, allTags, isKnownTag) for delivery tags and break tags, with tests; not imported by the app yet

## 0.2.77-beta - 2026-11-28
- Clip editor: volume and speed sliders in the transport row drive the clip player (setVolume/setRate on src/clipPlayer.js with a master gain and per-source playbackRate); the zoom buttons move under the waveform next to play; the close button gets the settings-cog hover highlight; the editor widens to three quarters. App.jsx untouched

## 0.2.76-beta - 2026-11-28
- Clip editor: new pure src/mixEngine.js (createMixEngine) drives the live mix graph (voiceGain, musicGain, fade, duck, master) from one shared plan, with load/setPlan/play/pause/seek/getPosition/getState/setOnEnd/close and a hand-written fake-context test; not imported by the app yet

## 0.2.75-beta - 2026-11-28
- Clip editor: new pure src/mixPlan.js (MAX_MIX_VOICE_SECONDS, DEFAULT_PARAMS, normalizeParams, clampStartSec, parseOffsetTime, buildMixPlan, fadeValueAt, scheduleAt, peakBound) builds one shared plan of numbers and curves for both the live preview graph and the offline export graph, with tests; not imported by the app yet

## 0.2.74-beta - 2026-11-28
- Clip editor: new pure src/mixLoad.js (musicFileRejection, loadMusicFile) guards and decodes a music file (.mp3/.wav/.m4a/.ogg, 30 MB, 5:00, rate match) for the mixer, with tests; not imported by the app yet

## 0.2.73-beta - 2026-11-28
- Clip editor: new pure src/mixCore.js (mixDown) mixes a mono voice with optional mono/stereo music into a stereo pair with gain, offset, loop, fades, ducking and a 0.99 limiter, with tests; not imported by the app yet

## 0.2.72-beta - 2026-11-28
- Clip editor: new pure src/mixDuck.js (duckEnvelope, gainAtSample) builds a per-frame ducking gain envelope from a voice track for mixing under music, with tests; not imported by the app yet

## 0.2.71-beta - 2026-11-28
- Clip editor: src/clipPlayer.js load accepts a mono Float32Array or an array of one or two channel arrays (extra channels ignored, empty array is no audio) and builds the buffer with the matching channel count; no UI change

## 0.2.70-beta - 2026-11-28
- Clip editor: type a cut time (s, m:ss, h:mm:ss, comma decimals) in "Cut at" and press Enter, and edit a selected marker's time in place; exact reasons show under the tools row, with a marker picker, one-undo-step moves and no change to existing handlers

## 0.2.69-beta - 2026-11-28
- Clip editor: delete a cut with Delete/Backspace or the new button, clip times and list update live during marker drags, and a Refresh button reloads saved cuts for the current audio

## 0.2.68-beta - 2026-11-28
- Clip editor: Start Reading is disabled while the editor is open, clip rows can be reordered by grip drag (visual only), the Text panel highlights the playing clip's text, and sentence highlights keep rounded corners across line breaks

## 0.2.67-beta - 2026-11-28
- Clip editor: new pure src/clipTime.js parses typed cut times (seconds, m:ss, h:mm:ss, comma decimals) to an exact sample with reason strings, with tests; not imported by the app yet

## 0.2.66-beta - 2026-11-27
- Clip editor: file names now come from the clip text in src/ClipEditor.jsx (ZIP, CSV, single download and the row download title), with the single clip aligned to its own segment; App.jsx untouched

## 0.2.65-beta - 2026-11-27
- Clip editor: unnamed clips are named from the first six words of their text (nameFromText in src/clipSlices.js, optional texts argument in src/clipExport.js), so audio file names and the CSV name column match; no UI change

## 0.2.64-beta - 2026-11-27
- Clip editor: each clip row's name field shows that clip's own spoken text as its placeholder (with a ~ prefix and a hover title when estimated), and the strip below shows the clip under the playhead as "Clip N of M - chunk K"; src/ClipEditor.jsx and src/App.css only

## 0.2.63-beta - 2026-11-27
- Clip editor: new pure src/clipText.js maps a sample range back to the spoken text (pause-aligned, sentence and word snapping, 300-character cap) with tests; not imported by the app yet

## 0.2.62-beta - 2026-11-27
- Clip editor: Fade in / Fade out toggles and an All clips / Selected clips scope picker in the export row; rows are selectable (click, Ctrl+click, Shift+click) and the selection drives per-clip fades

## 0.2.61-beta - 2026-11-27
- Clip editor: a Loop clips toggle in the transport row; a clip's play button repeats between its two cuts while on, the looping row is highlighted, and cuts that change restart the loop on the new range

## 0.2.60-beta - 2026-11-27
- Clip editor: draggable playhead (ruler strip scrub, playhead handle, grab the line in the waveform) and a Go to start button plus Home key

## 0.2.59-beta - 2026-11-27
- Clip editor fits the panel height: tools row above the waveform, transport below, only the clip list flexes and scrolls, the chunk text strip stays last and fully visible; per-clip row reordered to play, download, name, times, duration

## 0.2.58-beta - 2026-11-27
- Added range looping to src/clipPlayer.js (play opts.loop, setLoop, wrapped position, loop-aware seek and getState), with appended tests and no UI change

## 0.2.57-beta - 2026-11-27
- Separate fade-in/fade-out and per-clip fade selection in clipSlices.js and clipExport.js, with tests (no UI change)

## 0.2.56-beta - 2026-11-27
- Clip editor export: ZIP, single-clip and cut-list CSV download buttons with picker-first saving, injected encoders and an opt-in fade toggle

## 0.2.55-beta - 2026-11-27
- Added src/clipExport.js: sequential clip encoding with fades, unique file names, skipped empty clips, cut-list CSV bytes and ZIP entries, with 11 focused tests

## 0.2.54-beta - 2026-11-26
- Clip editor: centre the zoom/blade/undo row, dim the helper text to teal, one more clip-list row, and the same × close button as Settings

## 0.2.53-beta - 2026-11-26
- Clip editor: reader takes two thirds while editing, coral markers and faded hint row, blade tool, taller clip list, and play/timer on the zoom row

## 0.2.52-beta - 2026-11-26
- Clip editor footer: shortcuts and restored-cut count share one row above the bottom separator, the list gets more height and the name field is much wider

## 0.2.51-beta - 2026-11-26
- Clip editor list polish: highlight only the playing clip button, show the cut's first sentence as the name placeholder, space the rows, drop the timeline end numbers, pin chunk info to the bottom and style the transport play button like the playbar

## 0.2.50-beta - 2026-11-26
- Clip editor clip list: per-clip play/pause buttons and editable names that stay with their clip when cuts change

## 0.2.49-beta - 2026-11-26
- Clip editor: hold Shift while cutting or dragging a cut to snap to the quietest spot within 80 ms, with a snapped hover preview and a marker drag preview

## 0.2.48-beta - 2026-11-26
- Remember cut markers per audio in the clip editor, with restore, debounced saving and exact storage failure reasons

## 0.2.47-beta - 2026-11-26
- Added clip editor markers: slice tool, M key, undo/redo, cut lines, clip list and CSS

## 0.2.46-beta - 2026-11-26
- Added clip editor playback with playhead, click-to-seek, Space control, chunk text strip and transport CSS

## 0.2.45-beta - 2026-11-26
- Locked the bottom player bar while the clip editor is open, with an exact tooltip, and passed chunk texts to the editor

## 0.2.44-beta - 2026-11-26
- Added src/clipSnap.js: quiet-spot snapping and key-press reaction compensation with tests

## 0.2.43-beta - 2026-11-26
- Added src/clipMarkerStore.js: per-audio marker store with injected storage and tests

## 0.2.42-beta - 2026-11-26
- Added src/clipSlices.js: pure sample slicing, edge fades and safe clip names with tests

## 0.2.41-beta - 2026-11-26
- Added src/clipCsv.js: pure cut-list CSV writer with spreadsheet-safe escaping, with tests

## 0.2.40-beta - 2026-11-26
- Added a 15-minute decoded-audio length limit to the clip editor loader, with tests

## 0.2.39-beta - 2026-11-26
- Limited clip editor max zoom to about 0.4 s, moved the close button to the Reader head, and put zoom tools between elapsed and remaining time

## 0.2.38-beta - 2026-11-26
- Added wheel zoom, drag scroll and zoom tools to the clip editor waveform with pure clipView maths

## 0.2.37-beta - 2026-11-26
- Added src/clipView.js: pure zoom and scroll window maths for the clip editor

## 0.2.36-beta - 2026-11-26
- Added src/clipPlayer.js: lazy AudioContext-backed mono buffer player with play, pause, seek, position and end callback

## 0.2.35-beta - 2026-11-26
- Fixed the Edit clips tooltip and closed a stale clip editor when provider, voice, chunk size or text changes

## 0.2.34-beta - 2026-11-26
- Wired the clip editor into the Reader panel: Edit clips button, scope picker, waveform view and desktop-only gating

## 0.2.33-beta - 2026-11-26
- Added src/clipEditorLoad.js: pure loader that joins cached chunk audio to mono and reports skipped chunks

## 0.2.32-beta - 2026-11-26
- Added src/ClipEditor.jsx: read-only waveform view with chunk boundaries and scope picker

## 0.2.31-beta - 2026-11-26
- Added src/clipEditorAudio.js: pure mono chunk concatenation for a later clip editor

## 0.2.30-beta - 2026-11-26
- Added src/waveformPeaks.js: pure waveform peak pyramid for a later clip editor

## 0.2.29-beta - 2026-11-26
- Added src/clipCuts.js: pure cut-marker state with undo/redo for a later clip editor

## 0.2.28-beta - 2026-11-22
- Settings labels shortened: "Cache", "Clear", "Save" and "Clear"; removed the blue mobile tap-highlight

## 0.2.27-beta - 2026-11-22
- Text fullscreen: play/pause and exit buttons are the same 48px round size, both offset 24px from the sides and 32px from the bottom

## 0.2.26-beta - 2026-11-22
- Text fullscreen keeps a floating play/pause button in the bottom-left corner on desktop and mobile; the fullscreen exit button gets more margin

## 0.2.25-beta - 2026-11-22
- Settings: "Audio cache" is now just "Catch"; the fullscreen exit button moved from the top-right to the bottom-right corner with a margin

## 0.2.24-beta - 2026-11-22
- Settings drawer now spreads over the full height with more room between rows and a little more between sections

## 0.2.23-beta - 2026-11-22
- Settings drawer: Save key / Clear key split the row 50/50, Save settings is centred in its footer, the voice field stays on screen for providers without a voice list so switching providers no longer jumps, Chunk size and Lookahead share one row, and number inputs lost their stepper arrows

## 0.2.22-beta - 2026-11-22
- Settings drawer: one text-button style for provider, daily limit, highlight and download format (icons kept on WAV/MP3); removed the reset layout control and its helpers, the section titles and the separator lines; cache size now sits next to the Audio cache label

## 0.2.21-beta - 2026-11-22
- Settings drawer mobile: icon-button pickers (provider, daily limit, highlight, download format) matching Plinth Upscaler node Size section; shortened inputs/sliders/buttons to match Clear key width

## 0.2.20-beta - 2026-11-22
- Settings drawer mobile: label + input in one row per setting, tighter sections, no dividers, spellcheck hidden, reset layout hidden

## 0.2.19-beta - 2026-11-22
- Settings drawer mobile layout: full-width inputs, wrapped rows, equal buttons, proper footer

## 0.2.18-beta - 2026-11-22
- Highlight back on phones: removed phone-only override, uses saved setting
- Player buttons equal width on mobile (4 columns)

## 0.2.17-beta - 2026-11-22
- Mobile: player seek 2/3 width, speed slider 1/3 width on same row (corrected)

## 0.2.16-beta - 2026-11-22
- Mobile: player seek 2/3 width, speed slider 1/3 width on same row; speed label hidden

## 0.2.15-beta - 2026-11-22
- Mobile: player seek bar 2/3 width, speed slider 1/3 width, speed label hidden; text panel horizontal padding reduced

## 0.2.14-beta - 2026-11-22
- Fix undeclared setStatus in handleReadSelection: four failure/info calls replaced with setNotice + logEvent so selection read errors show in player-bar notice and status bar log instead of throwing ReferenceError

## 0.2.13-beta - 2026-11-22
- Phone errors visible: status bar shows while a failure reason is set, with room reserved only then

## 0.2.12-beta - 2026-11-22
- Lint cleanup only: three no-unused-expressions warnings in App.jsx rewritten, no behavior change

## 0.2.11-beta - 2026-11-22
- Highlight off on phones: effective mode forces none under 768px, map building skips; saved setting untouched

## 0.2.10-beta - 2026-11-22
- Phone: the text panel row splits, speaker/talker icon left and the three icon buttons pushed to the right edge

## 0.2.9-beta - 2026-11-22
- Phone space cleanup: hide find row, TEXT label, speaker icon and status bar; two-row player grid; small scrolling reader list; Start Reading becomes a circular talking icon on phones

## 0.2.8-beta - 2026-11-22
- Phone settings: requests chip in the drawer header, Provider dropdown at the top of the Voice card; top bar originals hidden on phones

## 0.2.7-beta - 2026-11-21
- Phone top bar as a grid with explicit rows; player notice hidden, equal 40px slider labels

## 0.2.6-beta - 2026-11-21
- Phone layout fix: Text row spacer hidden, provider select forced onto the second top-bar row

## 0.2.5-beta - 2026-11-21
- Phone layout polish: full-height Text panel, one-line find and Start rows, two-row top bar, equal sliders

## 0.2.4-beta - 2026-11-21
- Phone layout under 768px: panels stack, bars wrap, tap targets 44px, drawer full width

## 0.2.3-beta - 2026-11-21
- Favicon and touch icon added for the browser tab

## 0.2.2-beta - 2026-11-20
- Reject files that are not .txt or .md; IndexedDB open no longer hangs; cache failures are logged in the status bar

## 0.2.1-beta - 2026-11-20
- Web build uses base /voice/app/; Load and drop accept only .txt and .md

## 0.2.0-beta - 2026-11-09
- Project moves from alpha to beta testing; version 0.2.0-beta.

## 0.1.105-alpha - 2026-11-09
- Text fullscreen: a floating exit button in the top-right corner closes it with the mouse.

## 0.1.104-alpha - 2026-11-09
- Text fullscreen: only the textarea stays visible (the reading view while playing); the panel title, find row, stats, buttons and reason are hidden.

## 0.1.103-alpha - 2026-11-09
- Text fullscreen: a toggle button next to Clear, the Ctrl+Shift+Space handler listens in the capture phase and also accepts event.code Space, and the status bar log shows 'Text fullscreen on/off'.

## 0.1.102-alpha - 2026-11-09
- Ctrl+Shift+Space shows the Text panel fullscreen; fix: the panel was hidden together with its parent .columns. Reader, player bar, status bar and settings are hidden while it is on.

## 0.1.101-alpha - 2026-11-09
- Two panels: Job panel removed; job errors, pause state and Resume live in the Reader note.

## 0.1.100-alpha - 2026-11-09
- Reader pane: .job-note strip for errors and paused/cap state.

## 0.1.99-alpha - 2026-11-09
- Reader chunk rows: per-chunk progress bar and Pause/Resume/Cancel icons on the active row.

## 0.1.98-alpha - 2026-11-09
- Selected-character count moved from Job panel to bottom status bar.

## 0.1.97-alpha - 2026-11-09
- Top bar: "Requests today" shown as a teal pill, "(estimate)" removed.

## 0.1.96-alpha - 2026-11-09
- Highlight map: retry failed maps and log the real reason.

## 0.1.95-alpha - 2026-11-09
- Highlight now uses alignTimeMap (break-to-pause alignment) instead of the timeMap.js map, and corrects the decoded-audio/player length difference before looking up the character; log lines now read "aligned X of Y breaks, Z pauses".

## 0.1.94-alpha - 2026-11-09
- Added src/alignMap.js: alignTimeMap matches the punctuation breaks of a chunk text to the real pauses in its audio by dynamic programming (skippable breaks, long-pause bonus), so one wrong pause no longer shifts every later break.

## 0.1.93-alpha - 2026-11-09
- Highlight map is now triggered by the player (reading + chunk index + status) instead of the scheduler playhead effect, so every playing chunk gets a map; a chunk with no cached audio yet logs "no cached audio yet (estimated)".

## 0.1.92-alpha - 2026-11-09
- Highlight now follows the real pauses: the playing chunk's cached audio is decoded, its silences are found and mapped to character indexes; word and sentence highlight use that map, falling back to the old estimate when a chunk's map cannot be built.

## 0.1.91-alpha - 2026-11-09
- Added src/timeMap.js: buildTimeMap turns findSilences pauses into a playback-time to character-index map (longest pauses kept, weighted inside a sentence, holds during a pause).

## 0.1.90-alpha - 2026-11-09
- Added src/silenceMap.js: a pure module that finds the real pauses in a chunk's decoded audio (10 ms RMS frames, relative threshold, leadIn and tail reported separately).

## 0.1.89-alpha - 2026-11-09
- Requests today now refreshes at once after a speaker icon request (success, failure or cap error).

## 0.1.88-alpha - 2026-11-09
- Selection speaker icon now sits at the top-right corner of the selection (above it), not below it.

## 0.1.87-alpha - 2026-11-09
- Selection speaker icon now works: appears after a selection, reads it aloud, stops on a second press, hides on outside mousedown, Esc, scroll and text/provider/voice changes, and yields to main playback.

## 0.1.86-alpha - 2026-11-09
- Selection speaker icon groundwork: selectionReadState module and tests; App state and handler.

## 0.1.85-alpha - 2026-11-09
- Reader panel: the Download card sits closer to the panel edges with tighter padding, and its label is "Download".

## 0.1.84-alpha - 2026-11-09
- Reader panel: the two download buttons now sit in a Downloads card with a separator, and their labels are shortened to "All chunks" and "All joined".

## 0.1.83-alpha - 2026-11-09
- Settings Display card: the Font leading slider now also drives the reading view line spacing, so the row distance persists while reading.

## 0.1.82-alpha - 2026-11-09
- Settings Display card: a Font leading slider next to Font weight adjusts the text panel line spacing (1.0-2.5) and is saved with the settings.

## 0.1.81-alpha - 2026-11-09
- Text panel find: the match is selected and scrolled into the middle of the textarea while typing and on Previous/Next, and the selection uses the accent colour.

## 0.1.80-alpha - 2026-11-09
- Text panel: a find row above the textarea searches the text case-insensitively, with a match count, Previous/Next buttons, Enter/Shift+Enter/Esc, and a clear button.

## 0.1.79-alpha - 2026-11-09
- Job panel: Pause and Cancel now each take half the panel width.

## 0.1.78-alpha - 2026-11-09
- Settings drawer Storage title: cache size back to two decimals (e.g. 123.04 MB), and the duplicate size under Audio cache is removed.

## 0.1.77-alpha - 2026-11-09
- Settings drawer: the Storage card title now shows the live cache size in parentheses, Save settings also slides the drawer closed, and the slide-out is slower (0.5s) than the slide-in (0.3s).

## 0.1.76-alpha - 2026-11-09
- Settings drawer: audio cache size now shows whole MB only, and the drawer slides in from the right on the cogwheel and slides back out to the right when it closes.

## 0.1.75-alpha - 2026-11-09
- Settings drawer: every drawer button (including the X close) now uses the same hover style as Save/Clear key, and clicking outside the drawer (e.g. into the text) closes it and saves the settings automatically.

## 0.1.74-alpha - 2026-11-09
- Settings drawer Storage & layout card: Clear audio cache and Reset layout buttons are the same width, the card label uses "&", the "Panel order and size." text is gone, and the cache size now shows as just "X MB" next to Audio cache.

## 0.1.73-alpha - 2026-11-09
- Settings drawer footer: removed the "Applies voice..." helper under Save settings and gave the button a balanced 16px margin above and below.

## 0.1.72-alpha - 2026-11-09
- Settings drawer Downloads card: "Chunk download format" is now "Download format" and its helper text is removed; the MP3/WAV dropdown is unchanged.

## 0.1.71-alpha - 2026-11-09
- Settings drawer Display card: font weight slider, highlight dropdown and spell check toggle are now the same width and line up on the same left edge.

## 0.1.70-alpha - 2026-11-09
- Settings drawer Display card: removed the font weight, highlight and spell check helpers, renamed "Highlight while reading" to "Highlight on reading", and removed the font weight slider's number indicator; the controls are unchanged.

## 0.1.69-alpha - 2026-11-09
- Settings drawer Reading card: removed the chunk size, lookahead and daily limit helpers and all three "Applied with Save settings." notes; the controls are unchanged.

## 0.1.68-alpha - 2026-11-09
- Settings drawer Voice card: removed the voice hint, the model line and the "Applied with Save settings." footnote; the voice dropdown is unchanged.

## 0.1.67-alpha - 2026-11-09
- Settings drawer Connection card: API key field is longer, "Saved key" and its divider are gone, and Save key / Clear key each take half the width.

## 0.1.66-alpha - 2026-11-09
- Settings drawer: removed the "Stored in this browser only", "Your text is sent to OpenRouter." and Key set/No key texts from the Connection card; no function changed.

## 0.1.65-alpha - 2026-11-09
- Settings drawer: controls grouped into cards with a sticky header and a sticky Save settings footer; no control or handler changed.

## 0.1.64-alpha - 2026-11-09
- Reader panel: the two download buttons moved to the bottom of the panel, are always visible, and are renamed "Download all chunks" and "Download all joined".

## 0.1.63-alpha - 2026-11-09
- Job panel: download the whole text as one joined audio file (MP3 concatenated or encoded, WAV streamed); the save dialog opens first and the status bar shows progress.

## 0.1.62-alpha - 2026-11-09
- Job panel: download the ready chunks as one ZIP (stored, no compression); the save dialog opens first, chunks with no audio are skipped and logged.

## 0.1.61-alpha - 2026-11-09
- Chunk download can now encode MP3 in the browser from PCM/WAV (lazy lamejs import), and one shared convertChunk handles every format pair.

## 0.1.60-alpha - 2026-11-09
- Reader: each chunk row's Play button is now a Download icon button; Settings chooses MP3 or WAV, and WAV is decoded from MP3 in the browser when needed.

## 0.1.59-alpha - 2026-11-08
- Text pane: word highlight timing is weighted per character so it moves slower across pauses, and words mode leads the voice by 0.12s; sentence timing is unchanged.

## 0.1.58-alpha - 2026-11-08
- Settings: a Spell check toggle turns the browser's red underlines in the Text pane on or off; it is saved and stays across reloads.

## 0.1.57-alpha - 2026-11-08
- Job pane: selecting text in the reading view while the voice plays shows the selected character count; the word/sentence highlight pauses during the selection.

## 0.1.56-alpha - 2026-11-08
- Reader: click a chunk row to jump to that chunk and start reading; Retry and Play still work on their own.

## 0.1.55-alpha - 2026-11-08
- Job pane: the character count of the text selected in the Text pane shows at the bottom and disappears when the selection is cleared.

## 0.1.54-alpha - 2026-11-08
- Text pane: the sentence highlight is pulled back 0.15s so it no longer rushes ahead of the voice.

## 0.1.53-alpha - 2026-11-08
- Text pane: Ctrl+wheel zoom works during playback, the word highlight tracks the voice more closely, and a None option shows the text without highlights.

## 0.1.52-alpha - 2026-11-08
- Text pane highlights the word or sentence being read while playing; Settings can switch words/sentences.

## 0.1.51-alpha - 2026-11-08
- Settings: font weight slider moves in steps of 100 and uses the player slider accent color.

## 0.1.50-alpha - 2026-11-08
- Settings: font weight is a slider from 100 to 800 using the variable font, replacing the four-weight dropdown.

## 0.1.49-alpha - 2026-11-08
- Job panel: one Pause/Resume button works (highlighted while paused); Resume continues from the playing chunk, also after Cancel. Fix: an unexpected scheduler error now shows the error state.

## 0.1.48-alpha - 2026-11-08
- Generation follows playback: scheduler playhead tracks the player, ready chunks wake the player

## 0.1.47-alpha - 2026-11-06
- Dropping a file clears audio cache and resets playback.

## 0.1.46-alpha - 2026-11-06
- Status hint to press Start Reading after dropping a file.

## 0.1.45-alpha - 2026-11-06
- Fix drag-over tint being overridden on the textarea.

## 0.1.44-alpha - 2026-11-06
- Lighter full-area tint while dragging a file over the text panel.

## 0.1.43-alpha - 2026-11-06
- Highlight text panel while a file is dragged over it.

## 0.1.42-alpha - 2026-11-06
- Drop .txt/.md/.doc files onto the text panel to load them.

## 0.1.41-alpha - 2026-11-06
- No entry was written for this version.

## 0.1.40-alpha - 2026-11-06
- Text panel clear/load moved to right as circular icons.

## 0.1.39-alpha - 2026-11-06
- Drag shows grip as drag image.

## 0.1.38-alpha - 2026-11-06
- Highlight playing chunk row via activeRowIndex.

## 0.1.37-alpha - 2026-11-06
- Fix jumpy speed slider.

## 0.1.36-alpha - 2026-11-06
- player forgets loaded audio when provider or voice changes

## 0.1.35-alpha - 2026-11-06
- Move Reset layout button into Settings drawer.

## 0.1.34-alpha - 2026-11-06
- Fix provider handler and switch lock.

## 0.1.33-alpha - 2026-11-06
- provider switch: Fish Audio and HeyGen

## 0.1.32-alpha - 2026-11-06
- Add provider registry, PCM/WAV support, and provider-aware settings.

## 0.1.31-alpha - 2026-11-06
- middle panel may grow up to 80 percent

## 0.1.30-alpha - 2026-11-06
- panels resize by drag and keyboard, always fill the window

## 0.1.29-alpha - 2026-11-06
- Wire panelWidths logic into the UI with grid columns and resize handles.

## 0.1.28-alpha - 2026-11-06
- Make side and middle panel sizing depend on current panel order.

## 0.1.27-alpha - 2026-11-06
- Add maximum widths to side panels and the middle panel.

## 0.1.26-alpha - 2026-11-06
- Make the middle panel flexible and keep the rightmost panel inside the app border.

## 0.1.25-alpha - 2026-11-06
- Make the middle panel fill the space between the leftmost and rightmost panels.

## 0.1.24-alpha - 2026-11-06
- Make the rightmost panel always stick to the right application border.

## 0.1.23-alpha - 2026-11-06
- Make all panels stick together and fill the application width with no gaps.

## 0.1.22-alpha - 2026-11-06
- Make rightmost panel stick to the app edge and show a small drag ghost.

## 0.1.21-alpha - 2026-11-06
- Keep resized panels within application borders and prevent overflow.

## 0.1.20-alpha - 2026-11-06
- Fix panel resize minimum width and keep all panels filling the available width.

## 0.1.19-alpha - 2026-11-06
- Add functional panel width resize handles with minimum widths and flex reflow.

## 0.1.18-alpha - 2026-11-06
- Implement functional player controls: play, pause, stop, previous, next, seek, speed, volume, and playback state.

## 0.1.17-alpha - 2026-11-06
- Draggable panels: grip in each panel header, teal drop marker, order saved in the browser, Reset layout button, Alt+Left and Alt+Right on a focused grip.

## 0.1.16-alpha - 2026-11-06
- Layout polish: panel headers, wrapped chunk rows with status badges, player bar placeholder, JetBrains Mono, no overlap with the status bar.

## 0.1.15-alpha - 2026-11-06
- Fix catch blocks that used an undefined e and hid the real error; add a source-scan test.

## 0.1.14-alpha - 2026-11-06
- Add theme.css: teal buttons, thin dark scrollbars, focus outlines, 0.25s transitions.

## 0.1.13-alpha - 2026-11-05
- playerEngine with tests.

## 0.1.12-alpha - 2026-11-05
- playerCore with tests.

## 0.1.11-alpha - 2026-11-05
- Daily limit setting (50 or 1000).

## 0.1.10-alpha - 2026-11-05
- Fix cache read path: store returns bytes, cache no double unwrap.

## 0.1.9-alpha - 2026-11-05
- Honest cache writes and on-screen cache check.

## 0.1.8-alpha - 2026-11-05
- Play path visibility in status bar.

## 0.1.7-alpha - 2026-11-05
- Visible status bar and swallowed-error surfacing.

## 0.1.6-alpha - 2026-11-05
- wiring and first live read of 3 chunks with HTML audio.

## 0.1.5-alpha - 2026-11-05
- scheduler with tests.

## 0.1.4-alpha - 2026-11-05
- App shell: dark layout, text panel with counts, settings drawer.

## 0.1.3-alpha - 2026-11-05
- audioCache and requestCounter with tests.

## 0.1.2-alpha - 2026-11-05
- speechClient: classifyError and requestSpeech with retry and tests.

## 0.1.1-alpha - 2026-11-05
- textPipeline: cleanText and chunkText with tests.

## 0.1.0-alpha - 2026-11-05
- Repo setup: Vite shell with a dark top bar and the version read from package.json.
