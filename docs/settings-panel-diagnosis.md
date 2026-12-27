# Settings panel diagnosis — batch 20261227-1 Task 1 (read-only)

Only file created: docs/settings-panel-diagnosis.md. Nothing else changed.

## S1 — Settings: button, markup, state, handlers, CSS
- Gear: src/App.jsx:2585 `<button className="settings-btn" ... title="Settings">` toggles drawerOpen, records drawerOpenerRef when opening; no disabled, no aria-pressed, no active class.
- State: drawerOpen App.jsx:145, drawerOpenerRef :270, keyInput/chunkInput/lookInput/dailyInput/downloadFormatInput/highlightInput/spellCheckInput near :145-230.
- Handlers: handleSaveKey :944 (saves key at once, clears input, "Key saved."), handleClearKey :958 (removes key, "Key cleared."), handleSaveSettings :966 (saves chunkSize/lookahead/dailyLimit only, cancels scheduler when idle, closes panel, restores focus), handleLibraryRootSave :994 and handleLibraryRootReset :1017 (write voice.library at once), font/leading/highlight/spell/download commits :1506-1560 (save at once).
- Markup: one `<aside className={drawerOpen ? 'drawer open' : 'drawer'}>` at App.jsx:2785-2881, not its own component. Header :2786-2792 (h3 Settings, req-pill mobile-only, Close button aria-label "Close settings" with ×); ApiKeyCard :2793; ChunkSizeCard :2794; Font weight/Font leading/Highlight/Spell check :2795-2842; DownloadFormatCard :2843; ProjectsCard :2844-2862; Tag library card :2863-2877; footer Save settings :2878-2880.
- CSS src/App.css:153-157 `.drawer` fixed top 0 right 0 bottom 28, width 400, bg-card, left border, overflow auto, translateX(100%) hidden; `.drawer.open` slides in 0.3s; `.drawer-header` sticky :155; `.drawer .close-btn` 32px round :157; `.drawer .settings-card` :158; `.drawer .settings-row` :159; `.drawer .settings-footer` sticky :181; phone block :964-999 (`.drawer { width: 100vw; bottom: 0 }`).
- No Settings component file exists; the markup and all `.drawer` rules live in App.jsx/App.css.

## S2 — Tag library and Models shell
- Both render inside the reader panel body, not the drawer. Root `.library-inline` (LibraryPanel.jsx:191-256, ModelsPanel.jsx:44-68): flex column, height 100%, background var(--panel), radius 8, padding 12 14, gap 10 (App.css:806).
- Tab row: `.slash-tabs.library-tabs` + `.slash-tabs button` (App.css:756-764, 811-812), 36px tall measured, nowrap, active = accent border/bg-raised.
- Rows: `.library-row` (App.css:821) padding 6px 10px, 1px line border, radius 6, bg var(--bg); name `.library-tag-name` teal 13px (:827); `.library-row-actions` + `.btn-secondary.library-insert-btn` Insert (:828-829). Models: `.models-row` (:698) same padding/radius/bg, `.models-in-use` teal 11px (:702), `.models-reason` (:703), `.models-custom` (ModelsPanel.jsx:63).
- Scroller: `.library-list` (App.css:820) flex 1, overflow-y auto, scrollbar-gutter stable — the only scroller.
- Width: the reader panel is the 336px grid column (App.css:837-838) with 14px left/right padding and a 1px left border, so its content is 307 wide. Measured with Tag library open at 1896x1030: reader 1560,55 336x896; panel 1575,113 307x826. Models uses the same root and the same 307 box.
- Replacement: the reader body is one ternary, App.jsx:2751-2761 — MixerPanel when mixerOpen, ModelsPanel when modelsOpen && !editorOpen, ClipEditor when editorOpen, LibraryPanel when libraryOpen && !editorOpen, else null. The head title uses the same flags at :2731. Opening one does not close the others today.

## S3 — per view
- Script: right column is `.reader-panel` (grid col 3) when a panel is open; with nothing open the app is `reader-idle` (App.jsx:2543) and `.app.reader-idle .reader-panel { display:none }` (App.css:57-59). Today opening Settings adds no class, so the app stays reader-idle: measured reader 0x0 and the text panel full width 1896. Tag library/Models open here (head button / voice button).
- Clip editor: right column is `.reader-panel` in grid column 3, width 100% (App.css:848), holding ClipEditor; measured 644,55 1252x896. Today the drawer is a 400 fixed overlay at 1496,0 400x1002; the editor width is unchanged. Tag library/Models cannot open: the library button is not rendered when editorOpen (App.jsx:2649) and the body is ClipEditor.
- Mixer: right column is `.reader-panel` spanning grid 1/-1 (App.css:379-383) holding MixerPanel; measured 0,55 1896x896. Same 400 overlay; the mixer width is unchanged. Tag library/Models cannot open (body is MixerPanel; the library button sits in the hidden text-panel head).
- So today Settings is a 400 fixed overlay in all three views, never in the right column in Script and never 307/336 wide.

## S4 — controls, state, timing, disabled
- API key: keyInput + ApiKeyCard (App.jsx:2793; component ApiKeyCard.jsx:1-16). Save handles immediately and clears the box (:944-957); Clear removes it (:958-965). No disabled state.
- Chunk size: chunkInput number input (App.jsx:2794, ChunkSizeCard.jsx:8). Lookahead: lookInput (:9). Daily limit: 50/1000 segmented, setDailyInput (ChunkSizeCard.jsx:12-30). All three are saved only by handleSaveSettings (:970) which cancels the scheduler and resets when not generating; notice differs while generating. Footnote about the $10 credit is ChunkSizeCard.jsx:31.
- Font weight: FontWeightControl initial settings.fontWeight, onCommit handleFontWeightCommit (:1506-1514) saves on change. Font leading: handleLeadingCommit (:1516-1524). Highlight: three TextToggles, handleHighlightModeChange (:1526-1536) saves on change. Spell check: checkbox, handleSpellCheckChange (:1538-1548) saves on change; row has class `mobile-hide`, hidden under 768px (App.css:989).
- Download format: WAV/MP3 segmented, handleDownloadFormatChange (:1550-1560) saves on change.
- Projects: New project disabled with newProjectReason and titled with it (:2844-2862 → ProjectsCard.jsx:24); Recall disabled with recallReason (:44); Forget never disabled; Forget all opens a confirm and is disabled with no projects, title 'Nothing to forget' (:55); Clear cache (:56); cache size line (:53); confirm row (:58-66).
- Tag library card: Samples location input libraryRootInput, placeholder 'Default: ...' (:2868); Save handleLibraryRootSave writes voice.library at once (:994-1016) and shows an exact error; Reset disabled when !libraryRootOverride, title 'Already default' (:2873).
- Footer Save settings (App.jsx:2878-2880) calls handleSaveSettings and closes, restoring focus to the opener.

## S5 — what closes it, and the keys while it is open
- Today closes: the gear toggle, the Close button, and the root click-away (App.jsx:2543 onClick, which saves settings and closes when the click is outside .drawer and outside .settings-btn). No Escape branch: the root onKeyDown has no drawerOpen case, and the Mixer branch only blurs a field. Measured: Escape from the Chunk size and API key inputs left the drawer open with focus still in the input.
- No view-switch close: switchStudio (App.jsx:2513-2533) closes libraryOpen but not drawerOpen, so switching view keeps it open.
- Space: the window handler (App.jsx:786-822) returns for a focused INPUT that is not a range, TEXTAREA or SELECT, so a Settings number/text/password field never starts playback (measured: player stayed "Play", 0 requests). On a focused Settings button it does toggle playback, because the guard checks the tag only.
- Arrows: seekNudge (App.jsx:837-887) returns for any INPUT in the Script layout and for INPUT/TEXTAREA/SELECT in the Mixer, so fields are safe; on a Settings button they move the playhead. In the Clip editor both Space and arrows return early (:804, :865).
- ? opens the shortcuts panel, guarded on INPUT/TEXTAREA/SELECT so it cannot open from a Settings field, but it can from a Settings button.
- Close and Escape are the same code path today: neither exists for Escape.

## S6 — what re-measures on width change
- App: ResizeObserver on `.columns` → setBoxWidth (App.jsx:394-406). MixerPanel: :144 measures the library panel height when libraryOpen, :1744 the SFX lane row, :2165/:2177/:2196 lane, video and layout measures. ClipEditor: :502 measures the wrapper width into canvas width and then sizes the canvas. Opening Settings today does not change those widths because the drawer is a fixed overlay.

## S7 — tests that read Settings markup/CSS
- focusRestoreSource.test.mjs:53-54 (drawer click-away must stay in the root onClick and must not restore focus), libraryOrderCompact.test.mjs:39-40 (the two 336px grid rules), projectsUiSource.test.mjs:24-26,53-54,60-62 (settings-card/projects-card markup and CSS), fishVoiceRowSource.test.mjs:45-50 (voice-row CSS gone), modelsPanelSource.test.mjs:15-17,29-31 (the head title expression), mixerBrowserPreviewSource.test.mjs:40 (`.audio-library` absent), studioTextDrawerSource.test.mjs (the Clip editor drawer, a different element), audioLibraryDrawerSource.test.mjs (the audio library drawer, a different element).

## S8 — measurements, 1896x1030
- Script, Tag library open: reader 1560,55 336x896; library panel 1575,113 307x826; tabs 1589,125 135x36.
- Script, Settings open today: drawer 1496,0 400x1002; reader 0x0 (hidden by reader-idle); text 0,55 1896x896.
- Clip editor, Settings open today: drawer 1496,0 400x1002; editor reader panel 644,55 1252x896 (unchanged).
- Mixer, Settings open today: drawer 1496,0 400x1002; reader panel 0,55 1896x896 (unchanged).
- No horizontal overflow in any view (scrollWidth == innerWidth 1896); no page errors; 0 speech requests from Space in a Settings field.

## Baseline
npm test unfiltered: 2688 pass / 0 fail / 11 suites.

## Plan
- Task 2: add settingsOpen state and a settingsOpen class on the reader panel; the drawer becomes the single Settings markup, moved inside the reader panel; CSS makes it static and 307 wide in Script view (same slot, grid 336) and fixed at right 0 / top 55 / bottom 28 / width 307 in editor and mixer (overlay, no resize); the gear toggles it, closes the other two panels, shows the active state, and Escape closes only it (first Escape leaves a focused field); the root click-away stays; switchStudio keeps it open. Files: App.jsx, App.css, new tests/settingsPanelShell.test.mjs.
- Task 3: one Settings markup with four tabs (Reading/Audio/Projects/Setup) and the Projects/Setup bodies, rows on the Tag library background, segmented controls like the tabs, quiet buttons with only Save settings solid, a fixed footer on Audio/Setup, one scroller under the tabs, phone width 100%. Files: App.jsx, App.css, new tests/settingsPanelContent.test.mjs; retarget only the assertions that break.

## Stop conditions
- HALT if Settings cannot be shown in all three views without changing Clip editor or Mixer logic: NOT triggered — the panel is markup/CSS only, the editor and mixer keep their widths (measured unchanged today), and the engine/player handlers are untouched.
- HALT if a needed anchor is missing or an existing test pins markup the task removes without a retarget: not yet known; the S7 list above is the set to check.