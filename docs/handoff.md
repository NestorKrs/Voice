# Handoff

Version: 0.2.292-beta (2026-12-13). Backup counter: 2 in docs/backup-log.md.

## State

- Header switch task DONE (0.2.292-beta): the top-bar "Mixer | Clip editor" switch (studio-tabs) now renders unconditionally on desktop, including the front page, in the same centred position/size/style as inside either view (same CSS, App.css .studio-tabs/.studio-tab unchanged). Neither half is highlighted on the front page (aria-selected={mixerOpen}/{editorOpen}); the open view's half is highlighted. Clicking a half reuses the existing openMixer(true)/openClipEditor() handlers (and closeClipEditor()/closeMixer() when switching), so there is one open path per view. The Clip editor half carries the old Edit clips disabled condition and titles (pure ready-scope list, download-running, phone-width reason); the Mixer half carries its old disabled condition and titles minus the editor/library branches, because a click now closes the other view or the Tag library itself first. With the Tag library open, the Mixer half calls setLibraryOpen(false) then openMixer(true), and openClipEditor already closed the library. Clicking the highlighted half is a no-op as before.
- Editor card removed: the front-page reader-card-edit card with its Edit clips and Mixer buttons is deleted from App.jsx, and its two CSS rules (hover rule and the phone display:none rule) are deleted from App.css. grep proves no reader-card-edit or Edit clips remains in src. The Download card (All chunks, All joined) is unchanged and stays at the bottom of the Reader panel (chunk-list flex:1 above the flex:none cards).
- Focus: new mixerTabRef/editorTabRef (App.jsx, declared with the other opener refs, above the open handlers) are attached to the switch halves; openMixer/openClipEditor record the matching tab element in mixerOpenerRef/editorOpenerRef. Close in the Reader head and Mixer Escape (closeMixer) therefore return focus to the matching switch half, not to the removed card buttons. Editor Escape inside ClipEditor.jsx is unchanged (it cancels confirm/selection; it never closed the editor).
- Phone layout unchanged: the 768px block still hides .studio-tabs, and the only phone-block change is the removed reader-card-edit rule (the card itself is gone). The switch was not visible on phones before this task and still is not.
- Identifiers: mixerTabRef/editorTabRef are new useRef declarations beside mixerOpenerRef/editorOpenerRef, above openClipEditor/openMixer and above every effect/handler that reads them; all other names in the switch (editorScopes, noReadyReason, zipRunning, joinedRunning, playerState, readyFlags, editorScopeOptions, editorChunkLabel, setLibraryOpen, setStudioTextOpen) are pre-existing component state/consts declared above the header render.

## Verified here

- Full npm test: 2196 pass, 0 fail (tee'd log in the review packet). node --check clean on the nine changed test .mjs files. App.jsx duplicate check prints only the two known pre-existing names (chunks, commit). JSX/CSS are not compiled here, so the owner's vship build is the real check.
- New: tests/headerSwitchFrontPageSource.test.mjs (8 tests: Editor card gone, Download card remains, switch renders with no view open, each half's handler/disabled/title, library closes first, focus targets the switch halves, phone hide rule kept).
- Retargeted, named: tests/clipEditorGatingSource.test.mjs (Edit clips button tests now pin the Clip editor switch half; Editor-card test now asserts the card is gone and Download remains); tests/editorMixerSwitchSource.test.mjs (tab handler test slices the header halves; disabled/title test pins the old Edit clips expressions; desktop-only test now expects unconditional render; old card Mixer button assertion flipped to its absence); tests/studioTabsSource.test.mjs (same handler-slice and old Mixer button retargets); tests/focusRestoreSource.test.mjs (editor/mixer opener refs now take their tab refs); tests/libraryReaderSource.test.mjs (title/comment only); tests/mixerShellSource.test.mjs ('Close the Tag library first.' reason dropped, the switch closes the library itself); tests/studioTextDrawerSource.test.mjs (guarded close calls in the two tab branches); tests/mixerVideoDockSource.test.mjs (768px block hash updated for the one removed reader-card-edit rule).
- Not verified here: layout, clicks and focus in a browser (no DOM/browser in the sandbox). Playback, scheduler, text, audio cache and request counter are untouched by this change (no new fetch/speech path; a source test asserts no fetch/requestSpeech/counter in the switch), but that is source evidence only.

## Owner must test live

1. On the front page (desktop), the Mixer | Clip editor switch is visible centred in the top bar with neither half highlighted, with no layout jump when opening/closing views.
2. Click Mixer from the front page: the Mixer opens and its half is highlighted. Click Clip editor: the editor opens and its half is highlighted. Switch back and forth.
3. Close button and Escape (Mixer) return to the front page and focus lands on the matching switch half; editor Escape behaviour is unchanged.
4. A disabled half shows its exact reason (hover): e.g. no ready chunk disables both, a running download disables Clip editor, playing disables Mixer.
5. With the Tag library open on the front page, clicking either half closes the library first, then opens the view.
6. The Download card (All chunks, All joined) is still at the bottom of the Reader panel, same margins and width, and the Editor card is gone.
7. Start reading, then use the switch: playback pauses into the opened view as before, and the Requests counter does not change from using the switch.
8. Phone width: the switch stays hidden and the layout is unchanged.

## Known gaps / Unsure

- The Mixer half cannot keep the old button's exact disabled/title for the editorOpen and libraryOpen cases: the old button was disabled with "Close the clip editor first." / "Close the Tag library first.", but the switch must close that view/library itself and open (task steps e and f). All other old Mixer reasons are unchanged.
- Editor Escape does not close the editor (unchanged from before); only the Mixer Escape and both Close buttons return to the front page.
- Layout, clicks and focus are unproven in the sandbox; see the live list above.

## Next steps

Owner: run the live checks above, paste any issue, then commit (vship, then vdocs).

## Files not yet committed

src/App.jsx, src/App.css, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/clip-editor-handoff.md, tests/headerSwitchFrontPageSource.test.mjs, tests/clipEditorGatingSource.test.mjs, tests/editorMixerSwitchSource.test.mjs, tests/studioTabsSource.test.mjs, tests/focusRestoreSource.test.mjs, tests/libraryReaderSource.test.mjs, tests/mixerShellSource.test.mjs, tests/studioTextDrawerSource.test.mjs, tests/mixerVideoDockSource.test.mjs.

## Task log (latest)

- 2026-12-13 header switch task (0.2.292-beta): switch renders on the front page and is the only opener for Mixer and Clip editor; Editor card and its CSS removed; Download card unchanged; focus returns to the matching switch half; full npm test 2196/0; JSX/CSS not compiled; browser/live unproven.
