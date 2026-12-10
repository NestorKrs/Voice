# Voice handoff

Date: 2026-12-09 (good night). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-browser-tree-diagnosis.md, docs/mixer-range-browser-diagnosis.md, docs/mixer-timeline-diagnosis.md, docs/mixer-halt-notes.md, docs/mixer-sfx-engine-diagnosis.md, docs/mixer-sfx-lane-diagnosis.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.247-beta. CHANGELOG 0.2.247-beta entry added; entries 0.2.221 through 0.2.247 all present, no gaps in that range.
- Backup counter: 1 (the backup-log counter was reset by the 0.2.246 backup; this task adds 1). No BACKUP DUE.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (2026-12-09)
- Batch 20261209-3 (0.2.227-beta): Mixer folder panel became a real tree. Diagnosis docs/mixer-browser-tree-diagnosis.md; pure model src/mixBrowseTree.js (nodeId, parentOf, toggleExpanded, flattenRows with depth + query mode over opened folders only, keyAction); src/MixerBrowser.jsx rewritten (role tree, chevrons, roving tabindex, lazy reads, drag ghost via setDragImage, dragend clears dragRef); 300px full-height panel (.mixer-body stretch, only the tree scrolls); remembered folder in IndexedDB voice-mixer-browser/roots (src/mixBrowseStore.js, read permission only, Reconnect button, requestPermission only in that click); preview play on its own Audio with revoke on ended/error/stop/failed-play/unmount, never touches engine or Requests.
- Feedback fix (0.2.228-beta): panel icons stopped squeezing (flex rules, later fixed-size spans); in-panel error banner deleted - browser errors go to the bottom status bar via logEvent plus the Mixer status line, which auto-clears errors after 6000 ms.
- Five ideas (0.2.229-beta): icons in fixed 14px spans + panel min-width 300px; expanded folders and tree scrollTop persist with the folder (setFolderState); recent folders (last 5) in the empty state; double-click/Enter preview and folder toggle; type-to-jump in the tree (typeJump, 800 ms buffer); used-file badges (teal dot current music, grey dot in effects, matched by name) and lazy file sizes in tooltips.
- Range tint, Loop highlight, shortcuts (0.2.230-beta): lane tint was an opaque fill hiding waveforms in the range - now a slight wash with dashed edges; preview Loop button took the teal play-active fill; src/shortcuts.js audited against every keydown handler with a new Mixer group shown first while the Mixer is open; README Shortcuts section lists all entries (guarded by test).
- Range snap/zoom (0.2.231-beta): Ctrl+I, Ctrl+O and Ctrl+dragging a range handle snap the edge to the quietest voice spot (clipSnap.snapToQuiet, 80 ms radius); Zoom button on the range band fits the view to the range; edges became faded coral dashes over a coral wash; --danger added to theme.css :root.
- Range wash + undo (0.2.232-beta): lane wash is now faded teal (10% accent), dashed edges stay faded coral; range edits joined the shared Mixer history (commitRange for I/O/Alt+X/clear, one push on drag release, undo/redo restore the clamped range).
- UNITS RULE (hard): every view value in the Mixer is in SAMPLES. Opening/closing/resizing the panel changes lane width in pixels only; the view is not recomputed. browserOpen stays in both lane draw effect deps.
- Panel stays read-only: read permission only, no createWritable, no fetch, no speech requests. With the panel closed, behaviour and the exported file are identical to before.

## What was done (2026-12-10)
- 0.2.238-beta: the "Effects limit reached" message no longer sets the SFX lane warning (status bar only); a pointerdown on the music lane inside the music block is ignored by the box tool, so dragging the music clip drags it instead of box-selecting. Drags outside the music block still box-select. npm test: 1882 pass, 0 fail.
- 0.2.239-beta: the music box ignore now uses the drawn block's real getBoundingClientRect (the lane-percentage check was off by the wave-box border), so the clip drag no longer starts the selection box; F toggles the folder panel and focuses its filter, Ctrl+F focuses the text search field. Shortcut entries added to src/shortcuts.js and README.
- 0.2.240-beta: box-select starts only inside .mixer-sfx-lane; presses in the music lane, voice lane or ruler return 'not-sfx' and never start a box; the box and its hits are clamped to the lane rect, so a drag that leaves it cannot paint or select outside; the old musicLane/blockEl/blockRect block is gone; tests/mixerBoxOnlySfxSource.test.mjs. Not tested live.
- 0.2.241-beta: shortcuts audit — every catalog entry was checked against its keydown handler; the Mixer group was missing Space (play or pause the mix, src/App.jsx mixer toggle), so src/shortcuts.js and README gained the row; 59 entries, 24 in Mixer. npm test: 1887 pass, 0 fail.
- 0.2.242-beta: removed the SFX lane Loop button and its sfxLoopAll wiring (play/export lists, effect deps, block highlight); SFX clips no longer loop from a lane toggle. The per-clip loop flag stays in the data model with no UI. tests/mixerSfxEditSource.test.mjs and tests/mixerSfxLaneSource.test.mjs retargeted; npm test: 1887 pass, 0 fail.
- 0.2.243-beta: the SFX row-limit refusal no longer sets the lane warning; it shows only in the bottom status bar, whose existing 6 s error timer clears it. The SFX click-or-drop hint is bottom-aligned with 12 px padding so it does not sit on the centered empty-state message. tests/mixerSfxEditSource.test.mjs and tests/mixerSfxHintSource.test.mjs extended; npm test: 1889 pass, 0 fail.
- 0.2.244-beta: the SFX click-or-drop hint is vertically centered in the bottom SFX lane (top 70px, bottom 0, the second row) instead of being pinned at the very bottom; the centered empty-state message stays centered in the lane. tests/mixerSfxHintSource.test.mjs retargeted; npm test: 1889 pass, 0 fail.
- 0.2.246-beta: the Mixer's Voice source dropdown labels its joined entry "Joined chunks" (was "Ready chunks 1 to N (joined)"); the clip editor's scope list and its stale-selection fallback use the same label.
- 0.2.247-beta: the Mixer playhead is draggable — press within 10px of it and drag to scrub; the playhead and time readout are painted straight to the DOM per move (no per-move re-render, so they track the pointer), audio pauses on the first move and resumes on release, and the click after a drag is skipped so it does not seek twice; range handles, clear and zoom buttons stay clickable. tests/mixerPlayheadDragSource.test.mjs (4 source tests); npm test: 1893 pass, 0 fail.
- 0.2.245-beta: the SFX click-or-drop hint also spans the lane width (left/right 0) so the text is horizontally centered as well as vertically centered in the bottom lane. tests/mixerSfxHintSource.test.mjs retargeted; npm test: 1889 pass, 0 fail.

## Verified
- npm test: 1893 pass, 0 fail (run at 0.2.247-beta, before and after bookkeeping; baseline before today's batches: 1799 pass, 0 fail).
- node --check passes on the changed test .mjs files. MixerPanel.jsx cannot be compiled here (owner's vship build is the real check); each edit was verified with grep/read around the changed lines; duplicate-const checks clean.
- 0.2.240-beta undo of the 0.2.238 music box-select skip and the SFX limit warning was reverted by the owner with vundo; this task starts from 0.2.239-beta and adds only the SFX lane box change. Not tested live here.
- NOT verified: build, lint, browser rendering, tree keyboard/drag ghost/layout, folder access, IndexedDB round trips, permission prompts, preview playback, range snap/zoom/undo behaviour, real audio, saved files, live network.

## Owner must test live
1. Folder panel: empty state, open folder, chevrons/expand, keyboard arrows/Home/End/Space/Enter, type-to-jump, filter over opened folders only, double-click preview, drag ghost to both lanes.
2. Reload the page: folder, expanded folders and scroll position come back (maybe one Reconnect click); Recent folders reconnect from the empty state; used-file dots match current music/effects.
3. Squeeze the window narrow: no icon distorts (panel keeps 300px, names ellipsize).
4. Range: set with I/O, check waveforms visible in all lanes between the coral dashes with teal wash, after zoom/pan; Ctrl+I/O and Ctrl+handle-drag snap to quiet spots; Zoom button fits the range; Alt+X then Ctrl+Z recalls it, Ctrl+Shift+Z redoes the clear; handle drag is one undo step.
5. Music Loop button shows the teal fill when on; press ? with the Mixer open and check the Mixer group is first and complete against README Shortcuts. The Mixer group lists Space for play/pause the mix.
6. Deleted preview file shows its exact message in the status bar (auto-clears); Requests counter never changes from any Mixer browsing.
7. Music clip drag: press on the music block and drag - it moves the clip and no box appears; drag on the empty lane outside the block still box-selects.
8. Push SFX past the limit with Alt+drag: the status bar shows the limit and no warning appears under the SFX lane.
9. Press Ctrl+F with the Mixer open: the folder panel opens and its filter (or Open folder button) gets focus; with the panel already open it focuses the filter.
10. SFX lane: the controls row is SFX, mute, volume, Remove X, Duck with no Loop button; drop several clips and play — they should play once, not all loop together; Duck still works.
11. SFX row-limit: drag a duplicate or a multi-selection into a third row; the message should appear only in the bottom status bar and disappear after 6 s, with no lane warning left behind.
12. SFX empty lane: the all-caps CLICK OR DROP hint is vertically and horizontally centered in the bottom lane (second row, top 70px, bottom 0, left/right 0) with no padding; the centered "Click or drop sound effects here (...)" message stays centered in the lane and does not overlap it.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197.
- docs/codebase-map.md does not list src/mixBrowseTree.js and src/mixBrowseStore.js.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; Duck may pump (owner tunes by ear); range is not saved with the project; no range fades; effect badges match by name so >40-char effect names may miss their dot; second effects row timing not yet checked; Undo/Redo buttons keep their musicInfo gate (keyboard undo works without music).
- SFX lane has no loop control by design (0.2.242-beta); the per-clip loop flag exists in the data but is not exposed.
- SFX lane warnings for file rejection and no-voice still sit under the lane and do not auto-hide; only the row-limit refusal is status-only (0.2.243-beta).
- .jsx/.css compile, tree rendering/keyboard/drag/layout, IndexedDB/permissions, preview playback, range snap/zoom/undo and saved-file behaviour all unproven here; owner's vship build and live check are the real test.

## Open decisions
Drop an effect at the pointer position instead of the playhead; dragging a whole folder onto the Effects lane; a resizable panel width; Firefox support; range keyboard fine-tune arrows (idea 1, not implemented); saving the range with the project; range fades. Earlier: Push to Mixer and Open mix in clip editor; markers inside the music; when to remove Duck; saving mixer settings; chunk-row memoization after a live lag measurement.

## Next steps in order
1. Owner runs the live list above, then commits (vship plus docs).
2. Fix whatever the live list turns up (first candidates: any remaining icon squeeze, Zoom button crowding the range times on narrow ranges, wash strength).
3. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
Today's session: src/editorScopes.js, src/MixerBrowser.jsx, src/MixerPanel.jsx, src/App.css, src/App.jsx, src/theme.css, src/shortcuts.js, src/mixBrowseTree.js, src/mixBrowseStore.js, README.md, package.json, CHANGELOG.md, tests/editorScopes.test.mjs, tests/mixBrowseTree.test.mjs, tests/mixBrowseStore.test.mjs, tests/mixerBrowserTreeSource.test.mjs, tests/mixerBrowserRememberSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs, tests/mixerBrowserErrorIconsSource.test.mjs, tests/mixerBrowserFiveIdeasSource.test.mjs, tests/mixerBrowserSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs, tests/mixerRangeTintLoopShortcuts.test.mjs, tests/mixerRangeSnapZoomSource.test.mjs, tests/mixerRangeUndoSource.test.mjs, tests/mixerRangeSource.test.mjs, tests/mixerSfxLaneSource.test.mjs, tests/mixerSfxEditSource.test.mjs, tests/mixerSfxHintSource.test.mjs, tests/mixerFxButtonsSource.test.mjs, tests/shortcuts.test.mjs, tests/mixerPlayheadDragSource.test.mjs, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-sfx-plan.md, docs/mixer-browser-tree-diagnosis.md (vship stages src and tests; docs via vdocs per report).
