# Editor unification diagnosis — batch 20261219-1, task 1

Read-only. Created before any edit. No npm test run. Current version 0.2.347-beta.

## a) Reader head in each mode

- Script mode: `src/App.jsx:2616-2645` — `.panel-head.studio-head` > `.studio-head-left` > grip + `.reader-head-titles` > `.reader-head-line` with `<span className="panel-title">Reader</span>` (2621) and `<span className="now" style={color accent}>{voiceLabel(provider, settings.voice)}</span>` (2622); `.studio-head-actions` (2630/2636) holds `<span className="reader-head-slot" ref={setHeadSlot}>` and no Close when nothing is open. States read: editorOpen/mixerOpen/libraryOpen/schedState.
- Clip editor mode: same head 2621/2622 plus `<span className="editor-subtitle">Script</span>` (2624); the portal is `src/ClipEditor.jsx:1332-1341` — `.studio-head-group` with `<select aria-label="Audio to edit">` (1334), `<button>Download</button>` (1339), `<button>SRT</button>` (1340), `<button>Send to Mixer</button>` (1341). No READER word, voice name, subtitle or collapse button in that group.
- Mixer mode: same head 2621/2622 plus `<span className="editor-subtitle">Mixer</span>` (2626); the portal is `src/MixerPanel.jsx:3631-3640` — `.studio-head-group.mixer-head-group` with `.editor-scope-select` aria-label "Voice source" (3632), `Download` (3636), `Export SRT` (3637). No READER word, voice name or subtitle in the group.
- Library mode: same head 2621/2622 plus `<span className="editor-subtitle">Tag Library</span>` (2625); the actions cell (2636-2639) holds only `<button className="close-editor-btn">Close tag library</button>`; LibraryPanel mounts in the panel.
- Collapse square: NOT in the Reader head. The only one is `.text-panel-collapse` in the Text panel head (`src/App.jsx:2514`, CSS `src/App.css:753`), 28x28, rendered only when editorOpen. The Reader head has grip + titles + actions only. The batch answer's premise is wrong for this element.
- `headSlot` (App.jsx:280 state, 2632 span, passed at 2645/2648) is the portal target; each editor injects its own group, so the two heads share the cell, not the markup.

## b) Strings

- "Text" panel head label: `src/App.jsx:2515` `<span className="panel-title">Text</span>` (no aria-label on that span; the visible text is the label). Only this line produces "Text" as a head title.
- "Script" subtitle: `src/App.jsx:2624` `editorOpen ? <span className="editor-subtitle">Script</span> : null`. Only this line. The clip editor portal has no Script/Text string.
- "Tag Library": `src/App.jsx:2625` (`libraryOpen && !editorOpen`); "Mixer": `src/App.jsx:2626` (`mixerOpen`).
- The topbar tab "Script" is `src/App.jsx:2479`, a mode switch, not a head. The Text panel label "Text" and the tab "Script" are separate strings.

## c) Timecode readout in both editors

- Clip editor: element `<span className="clip-time" ref={timeRef} />` in `src/ClipEditor.jsx:1357`, inside `.clip-time-row` (grid `1fr auto 1fr`, App.css:563). Rule `.clip-time` (App.css:572): mono, 19px, weight 600, accent, tabular-nums, 0.02em letter-spacing, background rgba(0,0,0,0.55), 1px solid var(--line), radius 6, padding 4px 14px; grid-column 2 centres it.
- Mixer: same `.clip-time` element `<span className="clip-time" ref={readoutRef}>` at `src/MixerPanel.jsx:3661`, inside `.clip-time-row` at 3660 under `.mixer-chip-row` (3658) with a 208px `.mixer-chip-spacer` (3659). `.mixer-chip-row .clip-time-row` (App.css:564) is a fixed row of var(--mixer-readout-height); the grid 1fr auto 1fr still centres the auto cell, and the 208px spacer pushes it right of the head column.
- Both are painted/ref-driven (ClipEditor timeRef, Mixer readoutRef textContent), not React-rendered text.

## d) Waveform and lane frames

- Clip waveform: wrapper `.clip-wave` (App.css:565) — position relative, width 100%, height 140px, 1px solid var(--line), radius 6, overflow hidden, cursor grab, user-select none, touch-action none; children `.clip-ruler` (20px strip, rgba black 0.35, z2), `.clip-fadelane` (40px, 0.35), canvas (100% x 100%), `.clip-playhead-line` (2px accent), `.clip-playhead-handle` (8px accent triangle).
- Mixer lane: `.mixer-lane` (App.css:445) — position relative, min-height 0, height auto, flex none, min-width 0, 1px solid var(--line), radius 6, overflow hidden; canvas absolute inset 0 (`:not(.mixer-lane-video)` at 479); `.mixer-lane-music`/`.mixer-lane-video` are flex column; `.mixer-lane-empty` is bg-panel centered text.
- Mixer lane header box: `.mixer-track-head` (App.css:419) — box-sizing border-box, height auto, margin 0, align-self stretch, padding 6, flex column gap 6, overflow hidden, 1px solid var(--line), radius 6, background var(--bg-panel); `.is-short` only changes height; title `.mixer-track-head-name` (422) is 11px/600/0.08em/accent.
- Video preview panel: `.mixer-video-dock` (App.css:522) — sticky top 8, flex column gap 8, padding 8, background var(--bg-card), 1px solid var(--line), radius 8, min-width 280, width var(--mixer-video-w), flex 0 0, align-self stretch, height var(--mixer-dock-height). Inside: `.mixer-video-frame` (493) — position relative, width 100%, aspect-ratio auto, flex 1 1 auto, min-height 0, overflow hidden, background #000, 1px solid var(--line), radius 4, flex centre; `.mixer-video-stage` (517) is the centred frame.

## e) Tool buttons

- Clip editor icon row: `.clip-transport` (App.css:567) — flex, align-items center, gap 12, padding 4px 0; inner `.transport-side` (568) flex wrap, gap 8, min-width 0; buttons are `.icon-btn` (App.css:87) 28x28, radius var(--radius), bg-raised, 1px line, shadow raise, text colour; active rules at 574/575 fill accent with accent-strong and a 1px accent ring; Blade tool adds a second active selector. Row sits directly under the wave, above `.clip-select-all`.
- Mixer lane buttons: `.mixer-lane-buttons` (App.css:425) — flex none, flex wrap, gap 6, margin-top auto, align-items center; per-lane `.mixer-head-row` (424) flex none, gap 8, min-width 0, holding the mute button and the 140px volume; `.mixer-lane-buttons` holds Remove/Duck (SFX) and the music lane equivalents. Buttons are `.icon-btn` (87) with active/play-active rules.

## f) Clip list

- Select row: `.clip-select-all` (App.css:593) — flex, align-items center, gap 12, padding-right calc(list pad + scrollbar), font 11, colour muted, margin-top 20; `.clip-select-count`/`.clip-select-label` (594-595) muted; switch 40x22 at 596-607.
- Clip row: `.clip-row` (579) — grid `auto auto minmax(0,1fr) 28px 28px 22ch 9ch var(--clip-dot-col) var(--clip-delete-col)`, align-items center, gap 12, padding 6px 0, 1px solid transparent, cursor pointer, transitions; reorder/drop-target rows (585) get the teal wash and radius 10; `.clip-row input` (586) is mono 12, bg var(--bg), 1px line, radius 6, padding 4px 8px; `.clip-grip` (589) muted, 13px; `.clip-delete` (590) opacity 0 until hover/focus-within; `.clip-select` (608) 16px circle, bg panel, 1px line, bg accent-fill when selected; `.clip-push-reason` (581) full width.
- Footer: `.clip-now` (576) — padding-top 8, 1px solid var(--line) top border, font 12, colour muted, min-height 2.6em, 2-line clamp. `.clip-editor` (346) is a flex column gap 4, padding 0 12px 12px, overflow auto; `.clip-list` (578) is flex column gap 8, flex 1 1 auto, min-height 72, overflow-y auto, padding-right var(--clip-list-pad), scrollbar-gutter stable, mono 11 muted; `.clip-editor > .clip-list` (348) flex 1 1 auto. That is what makes the list area end where it does: the editor is a scroll column, the list fills the leftover height, the footer sits after it.

## g) Canvas drawing colours

- `src/clipDraw.js` (drawWaveform, 14-147): panel = fillRect background (18), line = centre line + cut lines (20, 35, 41), accent = wave stroke (27), fade wash `rgba(0, 0, 0, 0.35)` (46), marker/drag/slice `#ff6f6f` (85-86, 93-94, 114-115, 136-137), selected marker uses accent (93-94). `ctx.font = '11px monospace'` (83) for ruler/markers numbers.
- `src/mixerDraw.js` (drawVoiceLane 9-38, drawMusicLane 40-68, drawRuler 70-84, drawSfxLane 86-107): panel = lane fillRect (15/44/90), line = centre line + cut lines + ruler ticks (17/46/92/70-71), accent = wave/SFX stroke (30/61/100), muted = ruler background fill (72). No marker, drag-preview or slice role; ruler font is `11px monospace` (74).
- Both take the colours from `getComputedStyle(root)` in the component (ClipEditor.jsx:514-517 accent/line/panel; MixerPanel.jsx:2658-2662 and 2706-2709 accent/line/muted/panel).
- Roles that differ: the clip editor alone has markers, drag preview and slice hover, all coral except the selected marker (accent); the Mixer alone has the ruler background in muted and no markers. Both share panel, line, accent and the 11px mono ruler font.

## h) Typography

- Clip name input: mono, 12px, colour var(--text) (App.css:586). Times/duration: inherit `.clip-row > span` mono 11, colour muted, tabular-nums (587); `.clip-short` 11px muted (588). Timecode: mono 19px accent (572). Lane labels: mono? No — `.mixer-track-head-name` is UI font 11px 600 0.08em accent (422). Lane values: `.mixer-voice-length`/`.mixer-music-length` mono 12 accent tabular-nums (642-643). Buttons: `.icon-btn` 28px, UI font inherited, colour var(--text) (87); header group buttons inherit UI font.

## i) Audio file popup in the Mixer

- Not found in code: there is no custom audio-file popup. The Mixer uses hidden OS inputs (`<input type="file">` for music and SFX, MixerPanel.jsx around 3664-3672) and click/drop handlers on the empty lanes (1440-1441, 1671-1672). The only popup-like element is the Download menu (`src/DownloadMenu.jsx:18-30`, `download-menu-pop`, role menu), which is for download formats, not audio files.

## j) Tests that pin this

- clip-row 5 files (clipEditorSource, clipRowPlaySource, clipListFollowSource, clipNameFieldSource, clipSrtSentencesSource), clip-select-all 2, clip-wave 2, clip-time 7, clip-transport 1, mixer-lane 36, mixer-track-head 18, mixer-video-dock 13, mixer-head-group 9, mixer-lane-buttons 2, reader-head-titles 3, editor-subtitle 1.
- Header/SRT specifically: srtExportSource, mixerVideoPanelSource, mixerVideoLane, mixerVideoHeaderSource, mixerVideoLayoutSource, mixerHeadGroupSource, mixerHeadControlsSource, studioTabsSource, clipEditorSource (head slice), editorMixerSwitchSource, headerSwitchFrontPageSource, mixersHeadSource (mixerHeadSource).

## Risks

- The Reader head has no collapse square; removing one would delete nothing. The Text panel's square stays.
- Changing "Export SRT" to "SRT" breaks several tests that pin the old label; they must be retargeted to the new label plus the kept title/aria.
- The clip editor's Download has no class today, so the shared header button class must be introduced there; that is a markup change to the clip editor head.
- Canvas colours are runtime-computed from CSS variables, not literals in the components; the literal swap is in clipDraw.js/mixerDraw.js only.
- No browser or audio run here; colour, layout and pointer behaviour cannot be proven in the sandbox.

## Proposal

- Task 2 anchors: App.jsx:2515 (Text label), 2621-2627 (Reader line/subtitles), 2630-2639 (actions/Close), 2645/2648 (headSlot props); ClipEditor.jsx:1332-1341 (portal group); MixerPanel.jsx:3631-3640 (portal group); CSS App.css:607-633 (reader-head, editor-subtitle, studio-head, studio-head-actions) and 616-631 (studio-head-group, mixer-head-group).
- Task 3 anchors: clipDraw.js:14-147 and mixerDraw.js:9-107 (all colour params); App.css:563-593 (clip time/wave/list/row) and 419-445 (lane head/lane); new src/editorColors.js; tests/editorColors.test.mjs and tests/editorFrameSource.test.mjs.
- Task 4 anchors: ClipEditor.jsx:1446-1600 (select row, row markup, footer); App.css:578-593 (list, row, input, grip, delete, select, footer); tests/clipRowLookSource.test.mjs.
- Task 5 anchors: MixerPanel.jsx:3631-3640 (header), 3700-3860 (lane rows/headers), 522-529 CSS (dock), 419-445 CSS (track head/lane); App.css:419-445, 522-529; tests/mixerLookSource.test.mjs.