# Patch diagnosis — batch 20261218-5, task 1 (read-only)
2026-12-18. Version 0.2.341-beta (package.json). Read-only: this is the only file written; npm test not run, as the task says. Line numbers are current now.

## a) Focus rules (App.css, theme.css)
- App.css:20 `.text-panel .text-read:focus-visible` — outline: 2px solid var(--accent); outline-offset: 2px.
- App.css:62 `.chunk-seg:focus-visible` — outline: 2px solid var(--accent-strong, #6bd1c8); outline-offset: 2px.
- App.css:86 `.icon-btn:focus-visible` — outline: 2px solid var(--accent-strong); outline-offset: 2px.
- App.css:89 `.sel-speaker:focus-visible` — outline: 2px solid var(--accent); outline-offset: 2px.
- App.css:96 `.chunk-row .icon-btn.chunk-download:focus-visible` — outline: 2px solid var(--accent); outline-offset: 2px.
- App.css:172 `.drawer .switch input:focus-visible + .slider` — outline: 2px solid var(--accent); outline-offset: 2px.
- App.css:223-226 `.drawer .segmented-text-button:focus-visible` — outline: 2px solid var(--accent); outline-offset: 1px.
- App.css:245-247 `.grip:hover, .grip:focus-visible` — opacity: 1; color: var(--accent) (highlight, not a ring).
- App.css:250-251 `.col-handle:hover::before, .col-handle:focus-visible::before, .columns.resizing .col-handle::before` — background: var(--accent); plus `.col-handle:focus-visible { outline: none; }`.
- App.css:258 `.provider-select:hover:not(:disabled), .provider-select:focus-visible` — border-color: var(--accent); outline: none.
- App.css:287 `.pill-slider input[type="range"]:focus-visible` — outline: 2px solid var(--accent-strong, #6bd1c8); outline-offset: 2px.
- App.css:403/409 `.mixer-browser-row:hover, .mixer-browser-row:focus-within` — background: var(--accent-fill); border-color: var(--accent); actions opacity: 1 (row state, not a ring).
- App.css:542 `.video-strip:hover, .video-strip:focus-visible` — color: var(--accent); border-color: var(--accent) (row state).
- App.css:598-599 `.clip-row:hover .clip-delete, .clip-row:focus-within .clip-delete` — opacity: 1 / 0.35 (row state).
- App.css:610 `.clip-select-all .switch input:focus-visible + .slider` — outline: 2px solid var(--accent); outline-offset: 2px.
- App.css:616 `.clip-select:focus-visible` — outline: 2px solid var(--accent); outline-offset: 1px.
- App.css:723 `.library-search:focus-visible` — outline: 2px solid var(--accent); outline-offset: 1px.
- theme.css:53 `button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible` — outline: 2px solid var(--accent-strong); outline-offset: 2px.
- theme.css:55 `input:focus, select:focus, textarea:focus` — border-color: var(--accent).
- theme.css:69 `option:focus-visible` (inside @supports base-select) — background: var(--accent); color: var(--bg-app).
- No `::-moz-focus-inner` rule exists (grep exit 1). `theme.css:46` already sets `-webkit-tap-highlight-color: transparent` on `*`, so an html-level rule is redundant.

## b) Status bar
- Markup: src/StatusBar.jsx:1-15 (whole component; no hooks). Rendered once by App.jsx:2808 with props statusIsError/events/selectedChars/showEvents/setShowEvents.
- State: App.jsx:228 `const [events, setEvents] = useState([])`. logEvent App.jsx:296-300: signature logEvent(msg), builds `${new Date().toLocaleTimeString()} ${msg}`, stores `[line, ...prev].slice(0, 20)`.
- Callers: 133 occurrences of `logEvent(` in App.jsx (grep -c); the only definition is 296; StatusBar.jsx has no logEvent.
- Collapsed line: StatusBar.jsx:5 `events[0] || 'ready'` plus optional `span.status-selected` (StatusBar.jsx:6); the row itself is clickable and toggles showEvents (StatusBar.jsx:4).
- Expandable log: StatusBar.jsx:8-12 `.eventlist` with `events.map((e, i) => <div key={i}>{e}</div>)`; every entry is one pre-formatted string, no per-entry level.
- CSS: App.css:120 `.statusbar` (fixed, 28px, mono), :122 `.statusbar.err` color #e27e7e, :121 `.status-selected`, :123 `.eventlist` (max-height 160px, overflow auto); 768 block :914-917 hides `.statusbar` unless `.err`.

## c) Player bar notice
- State: App.jsx:219 `const [notice, setNotice] = useState('')`; 31 `setNotice(` call sites (grep -c).
- JSX: PlayerBar.jsx:36-37 — `mixerFullscreenError` renders `span.notice[role=alert]`; the real notice is a plain `<span style={{flex:1,textAlign:'center'}}>{notice}</span>` with no class.
- CSS: App.css:43 `.reason, .notice` and :292 `.playerbar .notice` (color: var(--accent)). App.jsx only passes the string (App.jsx:2640).

## d) Text panel head
Order in App.jsx:2475-2513: button.text-panel-collapse (chevron, aria-label studioTextOpen, aria-expanded) → span.panel-title "Text" → div.stats.text-head-stats (characters/pages/chunks) → when findOpen && text !== '' div.text-find (input.find-input, span.find-count, button.find-btn ×2 with aria-label Previous/Next match, button.find-clear when a query) → button.icon-btn.find-icon-btn.text-head-find → span style flex 1 → button.icon-btn.library-btn.text-head-tags (style marginLeft auto).
CSS: .icon-btn App.css:83-91 (28×28, box-shadow raise); .text-find .find-btn App.css:27 (min-width 32 only) and 863 in the 768 block (36×36); .find-icon-btn :95 (flex none); .text-head-stats :32; .panel-title :14. The arrows are .find-btn with no fixed box, the search/Tag buttons are .icon-btn 28×28.

## e) Top switcher
App.jsx:2441-2467: div.studio-tabs[role=tablist][aria-label="Studio view"] with two buttons.studio-tab. Mixer (2442-2459): ref mixerTabRef, aria-selected={mixerOpen}, disabled={!mixerOpen && (playing || editorScopes.length === 0)}, title built from playing/noReadyReason, onClick={mixerOpen ? () => {} : () => { setStudioTextOpen(false); if (editorOpen) closeClipEditor(); if (libraryOpen) setLibraryOpen(false); openMixer(true); }}. Clip editor (2460-2466): ref editorTabRef, aria-selected={editorOpen}, disabled={... zipRunning || joinedRunning || no scopes || phone ...}, title likewise, onClick={editorOpen ? () => {} : () => { setStudioTextOpen(true); if (mixerOpen) closeMixer(); openClipEditor(); }}. Active state is aria-selected only; there is no .active class.
Openers/closures: openClipEditor App.jsx:1951 (ref, pause engine, close library, set scope/clipView/editorOpen, load), closeClipEditor 1904 (bump editorLoadId, close, clear clipView/audio/error/loading/key, log), openMixer 2009 (guard unless forced, pause, setMixerOpen(true), log), closeMixer 2017 (close, log, refocus mixerOpenerRef).

## f) Close buttons
- App.jsx:2603 library close (editorOpen && libraryOpen), :2604 the single Mixer/editor Close (mixerOpen ? closeMixer : closeClipEditor + focusIfConnected), :2608 library close (libraryOpen && !editorOpen). All className="close-editor-btn"; only :264 has CSS (.close-editor-btn:hover:not(:disabled)).
- MixerPanel.jsx has no Close and no onClose prop (tests/mixerLayoutSource.test.mjs:22-26 pins that); ClipEditor.jsx has no Close.
- Escape: App.jsx:2427 — shortcutsOpen closes the shortcuts, libraryOpen closes the library, mixerOpen closes the Mixer (blurring an input first), projectConfirm cancels; there is no editorOpen branch. ClipEditor.jsx:751 Escape only cancels a confirm and clears selection, so Escape does not close the clip editor.

## g) Tag library
- Markup LibraryPanel.jsx:190-253: div.library-inline > div.library-toolbar-row1 (gender TabRow + select.library-voice-select) > category TabRow (slash-tabs library-tabs) > input.find-input.library-search > div.library-list > div.library-row[role=button][tabindex][aria-disabled][title] > div.library-row-line1 > span.library-tag-name + div.library-row-actions > button.btn-secondary.library-insert-btn (disabled while reading, title insertReason || 'Insert tag').
- CSS: .library-row App.css:728 (flex column, gap 4, padding 8px 12px), :733 .library-row-line1 (flex row, gap 6), :734 .library-tag-name (flex 1, 13px, ellipsis), :735 .library-row-actions, :736 .library-insert-btn (min-height 28, padding 0 10); .library-voice-select :719 (flex 0 1 45%); .library-toolbar-row1 :718 (flex row, nowrap, space-between).
- Tabs: .slash-tabs.library-tabs App.css:666 (display flex, flex-wrap: wrap, gap 4, padding 2px 2px 6px) — the wrap comes from that shared rule; :667 buttons padding 3px 7px, 11px.
- Drawer width: App.css:744 `.columns:has(.reader-panel.library-open) { grid-template-columns: minmax(0,1fr) 12px 340px !important; }` and :745 the swapped-order variant 340px 12px minmax(0,1fr).
- tagsFor src/libraryModel.js:137-149 filters by category, voice file and query and returns manifest order; there is no sort anywhere.

## h) Generation
- requestSpeech src/speechClient.js:52-169: signal is a destructured parameter (52) and is passed to fetch (89); AbortError is caught at 132-135 and 154-157 as kind 'aborted', never retried (the retry block only runs when err.retryable, 148) and never logged with text; retryable is true only for 429 without free-models-per-day and 5xx (20-34).
- makeSpeak src/wiring.js:8-15: speak({input, voice, provider, signal}) forwards signal in args (11) to requestSpeech.
- createScheduler src/scheduler.js:3-349: one AbortController per in-flight request (144), passed to speak (147), cleared after (151); cancel() (331-338) sets paused, aborts it, state 'cancelled', emits. States: idle, generating, paused, done, error, waiting_reset, cancelled. On an aborted result (153-157) it sets state 'cancelled' and breaks but leaves that chunk 'generating' with error null — no failure note, no retry, no further request.
- App.jsx has no handleCancel; the cancel path is cancelScheduler 2221-2231 (scheduler.cancel(), ref=null, readySeenRef=[], lastPlayheadRef=null); handleRetry 734-745 (retryChunk(i), map delete); handleStart 640-700 builds a scheduler and calls sched.start().
- generating reaches the strip through App.jsx schedState.chunks; src/chunkStrip.js:26-45 groupState maps 'generating' to the segment state before queued/partial, and ChunkStrip.jsx:19 classes it chunk-seg-generating.
- CSS: App.css:51 `.chunk-seg.generating` (border-color accent, color text-dim, animation chunk-pulse 1.6s infinite) and :69 @keyframes chunk-pulse (opacity 1 → 0.6). That is the whole current generating look.

## i) Tests that pin
- Focus: chunkStripSource.test.mjs:55-59 (pins .chunk-seg:focus-visible outline and --accent-strong), clipEditorSource.test.mjs:756 (pins the clip-select-all switch ring), projectsUiSource.test.mjs:292 (pins .drawer .segmented-text-button:focus-visible).
- Status bar: refactorMoves.test.mjs:49-58 (pins StatusBar.jsx as the only owner, that App.jsx contains no 'statusbar', and that StatusBar has no hooks).
- Notice: no test pins the text; startResetSource, clearKeyOutcome, dropResetAndClearKeySource, mixerFullscreenSource and auditLeftoversSource only mention notice/settings strings elsewhere.
- Text head: studioTextDrawerSource.test.mjs:13 (pins `<span className="panel-title">Text</span>` and chevron order), findIconSource.test.mjs:13,34 (find icon and Tag button classes), libraryLayoutSource.test.mjs:149-151 (library Close in App.jsx).
- Switcher: studioTabsSource, studioHeaderSource, editorMixerSwitchSource.test.mjs:70-74 (labels "Clip editor"/"Mixer", no switch-view-btn), headerSwitchFrontPageSource.test.mjs:36-40 (one switch, not gated on open flags).
- Close buttons: clipEditorSource.test.mjs:37,413-414 (close-editor-btn in App.jsx and its CSS rule), mixerLayoutSource.test.mjs:33-40 (head Close bound to closeMixer/closeClipEditor), mixerHeadSource.test.mjs:44 (fixed block has close-editor-btn and "Close mixer"), mixerHeadGroupSource.test.mjs:53 (portal must not have close-editor-btn).
- Tag library: libraryCompactSource.test.mjs:27-31 (tagsFor exists, no sentence read), libraryLayoutSource.test.mjs:45-62,149-151, libraryPanelSource, libraryReaderSource.
- tagsFor ordering: libraryModel.test.mjs:65-72 (pins manifest order).
- Scheduler cancel: scheduler.test.mjs:170-187 (test 9: aborted true, state cancelled), schedulerPause.test.mjs:57-72 (cancel then resume; chunks 0-2 ready, 4 calls after resume).

## Risks
1. The status bar markup is in StatusBar.jsx and the notice in PlayerBar.jsx; neither is in task 2's file list, so steps 3-4 cannot be done inside the named files.
2. refactorMoves pins StatusBar.jsx as the only owner and that App.jsx must not contain 'statusbar', so an App.jsx-only status bar would break that test.
3. chunkStripSource and clipEditorSource pin the exact focus rules task 2 deletes; they need retargeting, not weakening.
4. The scheduler leaves the aborted chunk 'generating'; the batch's queued state needs a 2-line scheduler change.
5. theme.css:46 already sets -webkit-tap-highlight-color on *, so the new html rule is redundant but harmless.
6. MixerPanel.jsx has no Close and no onClose prop, so task 3's MixerPanel.jsx clause is a no-op; its tests pin that absence.
7. The 768 block at App.css:914-917 hides .statusbar unless .err, so "same height, empty line" only holds above 768px.
8. ClipEditor.jsx is never editable but owns the clip editor's Escape handler; removing the head Close does not touch it.

## Proposal
- T2 step 1 anchors: App.css:20, 62, 86, 89, 96, 172, 223-226, 251, 258, 287, 610, 616, 723; theme.css:53, 55, 69. Delete only the outline/outline-offset/focus box-shadow/focus border-colour declarations, keep the rest of each rule.
- T2 step 3: StatusBar.jsx:1-15 (:5 collapsed line, :8-12 log) plus App.jsx:228 and :296-300 — not in the task's file list.
- T2 step 4: App.jsx:219/:2640 plus PlayerBar.jsx:37 — not in the task's file list.
- T3: App.jsx:2475-2513 (head), 2441-2467 (switcher), 2603-2608 (Closes); App.css:264 (close rule), :666 (tabs).
- T4: LibraryPanel.jsx:190-253, libraryModel.js:137-149, App.css:666, 718-746 (drawer 744-745).
- T5: speechClient.js:52/:89/:132-157, wiring.js:8-15, scheduler.js:144-157/:331-338, App.jsx:2221-2231, ChunkStrip.jsx:33-52, App.css:51/:69.