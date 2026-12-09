# Voice handoff

Date: 2026-12-09 (batch 20261209-3). Owner: @Eleven. Plan: docs/plan.md. Rules: AGENTS.md. Detail: docs/clip-editor-handoff.md, docs/directives-handoff.md, docs/projects-handoff.md, docs/mixer-plan.md, docs/mixer-handoff.md, docs/mixer-clip-parity.md, docs/mixer-sfx-plan.md, docs/mixer-browser-tree-diagnosis.md, docs/mixer-range-browser-diagnosis.md, docs/mixer-timeline-diagnosis.md, docs/mixer-halt-notes.md, docs/mixer-sfx-engine-diagnosis.md, docs/mixer-sfx-lane-diagnosis.md, docs/mixer-edit-plan.md (superseded), docs/mixer-check.md, docs/mixer-bugs.md, docs/provider-groundwork.md, docs/ui-pitfalls.md, docs/tests-audit.md, docs/chunk-rows-plan.md, docs/mixer-fade-live-diagnosis.md, docs/mixer-trim-fade-diagnosis.md, docs/mixer-head-strip-diagnosis.md, docs/test-baseline.md.

## Version and git
- package.json: 0.2.229-beta. CHANGELOG 0.2.229-beta entry added.
- Backup counter: 4 (merged behavior changes since the last backup). BACKUP DUE.
- Sandbox has no .git; on the P75 `git -C ~/Work/Voice log --oneline -5` and `git status --short`.

## What was done (2026-12-09, batch 20261209-3)
- Task 1: diagnosis docs/mixer-browser-tree-diagnosis.md (B1-B10 with file:line; baseline 1799 pass, 0 fail). B6: both lanes already accept application/x-voice-browser via isFileDrag, so MixerPanel.jsx needed no change. B2: height fix is .mixer-body align-items stretch.
- Task 2: pure model src/mixBrowseTree.js: nodeId, parentOf, toggleExpanded, flattenRows (rows carry depth; loading/empty/more rows; query mode searches loaded folders only), keyAction (arrows/Home/End). Reuses isAudioName/sortEntries/filterEntries/capEntries from mixBrowse.js. Test: tests/mixBrowseTree.test.mjs. Note: query 'x' also shows SFX by its own name (the batch fixture omitted it).
- Task 3: folder panel is a real tree (src/MixerBrowser.jsx rewritten, 398 lines after task 5, only .mixer-browser- CSS plus the one .mixer-body stretch rule). 300px wide, as tall as the timeline column, only the tree scrolls. Empty state: dim line "Open a folder with your music and sound effects." plus Open folder button (exact disabled title where showDirectoryPicker is missing). Open folder: folder icon + name header, Change folder button, filter (placeholder "Filter files"), "Filter searches opened folders only." while querying, tree (role tree/treeitem, aria-level/aria-expanded/aria-selected, roving tabindex, chevrons rotate 90deg, 28px rows, padding-left 8 + depth*14), bottom line "Drag a file onto SFX or MUSIC.". Keyboard: arrows/Home/End via keyAction, Space toggles file selection. Drag: files only, ghost via setDragImage (class mixer-browser-ghost), dragend sets dragRef.current = null. Tests: tests/mixerBrowserTreeSource.test.mjs; retargeted tests/mixerBrowserSource.test.mjs (picker slice, no-write, drag ghost, row helpers, 300px) and tests/mixerLayoutLikeEditorSource.test.mjs (260px -> 300px).
- Task 4: remembered folder. src/mixBrowseStore.js createBrowseStore({ idb }): get()/put(handle, name)/clear(), database voice-mixer-browser, store roots, keyPath id with record id 'root', writes resolve on transaction complete, exact IDB errors. Panel mounts only when open: get(), queryPermission({mode:'read'}); granted loads the root, prompt shows folder name + "Reconnect <name>" button (requestPermission only in that click handler, mode read), denied shows "Permission was not granted for <name>."; failures show exact message and never clear the stored handle; a successful Open folder puts the handle (failure shows its message, folder still works this session). No Forget button: Change folder replaces it. Expanded/selection are session only. Tests: tests/mixBrowseStore.test.mjs (fake IDB incl. pending-put), tests/mixerBrowserRememberSource.test.mjs. MixerBrowserSource retargeted: no-readwrite instead of no-requestPermission.
- Task 5: preview play. Each file row: Play preview / Stop preview icon button first in the hover group; playing row carries mixer-browser-row-selected plus mixer-browser-playing. One shared Audio ref (no crossOrigin); URL.createObjectURL once per play; releasePreviewUrl() revokes on ended, error, stop, failed play and unmount cleanup (cleanup also pauses). Failures show exact message, log file name + message, row not left playing. Never touches engine/transport/playhead/range/params; Requests counter never changes. Test: tests/mixerBrowserPreviewSource.test.mjs (revoke asserted per site via releasePreviewUrl calls, not four textual revoke lines).
- Task 6: this handoff, docs/mixer-handoff.md, docs/mixer-sfx-plan.md folder-drops line, docs/mixer-plan.md Status (5 lines added, 5 older pairs merged with semicolons, stays 80), version 0.2.226-beta -> 0.2.227-beta, one CHANGELOG entry (4 code-task lines), backup counter 1 -> 2.
- Feedback fix (0.2.228-beta): folder panel icons no longer squeeze on window resize (flex none on row/header svgs and action buttons, panel flex 0 0 300px); the in-panel error banner is gone - browser errors go through fail() to logEvent (bottom status bar) and the Mixer status line, which auto-clears error messages after 6000 ms (statusTimerRef in MixerPanel showStatus). Test: tests/mixerBrowserErrorIconsSource.test.mjs.
- Five ideas (0.2.229-beta): icons now sit in fixed 14px mixer-browser-icon spans and the panel has min-width 300px (the earlier flex:none on bare svgs was not enough); expanded folders + tree scrollTop persist in the root record (setFolderState, restored on loadRoot); recent folders (last 5, deduped by name) listed in the empty state with queryPermission reconnect; double-click file or Enter toggles preview, double-click/Enter on a folder toggles it; type-to-jump via mixBrowseTree typeJump (800ms buffer, wraps); badges: teal dot = current music (musicName prop), grey dot = in effects (effectNames prop, matched by name so >40-char effect names may miss), lazy getFile size in the name tooltip on hover/focus (metadata failure stays silent). Tests: tests/mixerBrowserFiveIdeasSource.test.mjs; mixerBrowserPreviewSource retargeted to runPreviewToggle; mixBrowseStore/mixBrowseTree tests extended.
- UNITS RULE (hard): every view value in the Mixer is in SAMPLES. Opening/closing/resizing the panel changes lane width in pixels only; the view is not recomputed. browserOpen stays in both lane draw effect deps (MixerPanel.jsx unchanged this batch).
- Panel stays read-only: read permission only, no createWritable, no fetch, no speech requests. With the panel closed, behaviour and the exported file are identical to before.

## Verified
- npm test: 1838 pass, 0 fail (baseline at task 1: 1799 pass, 0 fail).
- node --check passes on src/mixBrowseTree.js, src/mixBrowseStore.js and every new/changed .mjs test. .jsx/.css cannot be compiled here (owner's vship build is the real check); 6 context lines printed before/after every .jsx/.css edit.
- NOT verified: build, lint, browser rendering, tree keyboard/drag ghost/layout height, folder access, IndexedDB handle round trip, permission prompts, preview playback and cleanup, real audio, saved files, live network.

## Owner must test live
1. Open the panel with no folder: empty state line + Open folder button; Firefox shows the disabled button with its exact title.
2. Open a folder: name in header; folders show chevrons and expand/collapse by click and by arrow keys; deep folders indent; long names ellipsis with full name on hover; the tree scrolls and the panel is as tall as the timeline; lanes keep drawing after open/close.
3. Filter: matching files and their opened parent folders show; the "Filter searches opened folders only." line appears only while querying; unopened folders are not searched.
4. Reload the page: the folder comes back, maybe after one Reconnect click; a denied reconnect shows "Permission was not granted for <name>."
5. Drag one file to the SFX lane and to the MUSIC lane: a name ghost follows the pointer and both lanes tint; drag three selected files to the SFX lane (side by side).
6. Play preview plays the file; Stop preview stops it; switching files stops the previous; closing the panel while previewing stops it.
7. A deleted file shows its exact message (buttons, drag-drop, preview). The Requests counter never changes; everything from the last batches unchanged.

## Known bugs and gaps
- CHANGELOG gap 0.2.194-0.2.197.
- docs/codebase-map.md does not list src/mixBrowseTree.js and src/mixBrowseStore.js.
- Clip text approximate unless cut lands on pause; clip-row drag order display-only.
- Fade edits in clip editor not undoable; deleting a clip drops its name; whole-text editor limited to 15 min decoded audio.
- Shortcuts panel desktop only, no Mixer view. Chunk rows not memoized.
- Mixer: trim, fades and offset are not saved; Duck may pump (owner tunes by ear); range is not saved with the project; no range fades; second effects row timing not yet checked.
- .jsx/.css compile, tree rendering/keyboard/drag/layout, IndexedDB/permissions, preview playback and saved-file behaviour all unproven here; owner's vship build and live check are the real test.

## Open decisions
Drop an effect at the pointer position instead of the playhead; remembering expanded folders; dragging a whole folder onto the Effects lane; a resizable panel width; Firefox support. Earlier: Push to Mixer and Open mix in clip editor; markers inside the music; when to remove Duck and Loop; saving mixer settings; chunk-row memoization after a live lag measurement; saving the range with the project; range fades.

## Next steps in order
1. Owner runs the live list above, then commits (vship plus explicit docs git add lines).
2. Live-verify this batch's items and fix whatever fails.
3. Decide open items, then live lag measurement before chunk-row memoization.

## Files not yet committed (check on the P75)
This batch: src/MixerBrowser.jsx, src/MixerPanel.jsx, src/App.css, src/mixBrowseTree.js, src/mixBrowseStore.js, tests/mixerBrowserFiveIdeasSource.test.mjs, tests/mixBrowseTree.test.mjs, tests/mixBrowseStore.test.mjs, tests/mixerBrowserTreeSource.test.mjs, tests/mixerBrowserRememberSource.test.mjs, tests/mixerBrowserPreviewSource.test.mjs, tests/mixerBrowserErrorIconsSource.test.mjs, tests/mixerBrowserSource.test.mjs, tests/mixerLayoutLikeEditorSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/batch.md, docs/handoff.md, docs/mixer-handoff.md, docs/mixer-plan.md, docs/mixer-sfx-plan.md, docs/mixer-browser-tree-diagnosis.md (vship stages src and tests; explicit git add lines for docs in report).
