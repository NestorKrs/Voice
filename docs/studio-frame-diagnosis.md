# Studio frame diagnosis

Date: 2026-12-11. Batch 20261211-2, Task 1 (read-only). No project file was edited; no temp files used.

## Baseline
`npm test` once, unfiltered: 2053 pass, 0 fail, exit 0 (`ℹ pass 2053`, `ℹ fail 0`, duration 16827ms). No failing test names.

## S1) Reader head element tree from `.panel-head`
- `src/App.jsx:2596-2672` is the only Reader head. `2597` `.panel-head` holds `2598` grip (`aria-label="Move the Reader panel"`), `2599-2608` `.reader-head-titles`: `2601` `Reader`, `2602` `voiceLabel(provider, settings.voice)` in `.now` with `color:var(--accent)`, `2604-2607` the small subtitle (`Clip Editor`, `Tag Library`, `Mixer`, or the generation-continues note), then one branch.
- Mix branch `2609-2635`: `2611` `<span className="reader-head-slot" ref={setHeadSlot}>` is the portal target; `2612-2633` `.studio-tabs` role="tablist" aria-label="Studio view" with two `.studio-tab` role="tab" buttons — `Mix` selected, `Clips` disabled when `zipRunning || joinedRunning || editorScopes.length === 0` (`2627-2628`) and `onClick` `closeMixer(); openClipEditor()` (`2629`); `2634` `<button className="close-editor-btn" onClick={closeMixer} aria-label="Close mixer">Close</button>` is last.
- Editor branch `2636-2663`: same shape, `Clips` selected, `Mix` disabled while `playerState.status === 'playing' || editorScopes.length === 0` (`2654`), `onClick` `closeClipEditor(); openMixer(true)` (`2656`), `2661` Close calls `closeClipEditor(); focusIfConnected(editorOpenerRef.current)`; `2662` an extra `marginLeft:auto` Close for the tag library when `libraryOpen`.
- Library-only branch `2664-2667`: one tag-library Close at the far right, no tabs. Neither-studio branch `2668-2671` is an empty fragment.
- ClipEditor portal `src/ClipEditor.jsx:1352-1362`: `<div className="studio-head-group">` with `<select aria-label="Audio to edit">` (`1354`), `Download` (`1359`), `SRT` (`1360`), `Send to Mixer` (`1361`), portalled into `headSlot`.
- Mixer portal `src/MixerPanel.jsx:3542-3552`: `<span className="studio-head-group mixer-head-group">` with `<select className="editor-scope-select" aria-label="Voice source">` (`3545`) and `Download` (`3549`), portalled into `headSlot`.
- So Download/SRT/Send to Mixer exist only in the ClipEditor portal; the Mixer portal is source select + Download only; tabs and Close exist only in App.jsx. No control sits in a third file.

## S2) CSS rules for the head
- `src/App.css:11` `.panel-head` — position relative, flex, align center, gap 8px, min-height 20px. `12` `.panel-title` — 11px, weight 600, letter-spacing .08em, uppercase, `var(--muted)`.
- `526` `.reader-head-titles` — flex column, align flex-start, min-width 0. `527` `.reader-head-line` — inline-flex, gap 8px, min-width 0. `528` `.editor-subtitle` — margin 2px 0 0, 10px, `var(--muted)`, nowrap.
- `529` `.reader-head-slot` — inline-flex, justify flex-end, gap 8px, margin-left auto. `530` `.mixer-head-group` — inline-flex, gap 16px, flex none, nowrap. `534` `.studio-head-group` — inline-flex, gap 12px, flex none, nowrap; `535` its buttons nowrap; `536` its select flex 0 1 auto, max-width 280px, ellipsis, `var(--muted)`.
- `538` `.studio-tabs` — inline-flex, gap 4px, padding 2px 2px 6px, bottom border 1px `var(--line)`, margin-left 8px. `539` `.studio-tab` — padding 3px 7px, 11px, `var(--muted)`, transparent background, 1px transparent border, radius 4px. `540` hover `var(--bg)`. `541` `[aria-selected="true"]` border `var(--accent)`, color `var(--text)`. `542` disabled `var(--muted)`, not-allowed.
- `222` `.close-editor-btn:hover:not(:disabled)` — background `var(--accent)`, color `var(--bg)`, border `var(--accent)`. There is no base `.close-editor-btn` rule; it inherits the global `button` in `src/theme.css:14` (accent-fill background, accent border, 6px radius).
- `676` `.studio-tabs { display:none }` and `738` `.text-panel .panel-head { display:none }` are the only 768px phone rules touching the head. `271-277` hides the Text panel head and stats in fullscreen.

## S3) Text panel visibility and Reader width
- The app root is `className="app ${textFullscreen ? 'text-fullscreen-mode' : ''} ${editorOpen ? 'editor-mode' : ''} ${mixerOpen ? 'mixer-mode' : ''}"` (`src/App.jsx:2475`); `editor-mode`/`mixer-mode` only hide the player bar (`App.css:574`) and Start Reading (`651`) — no width rule.
- Widths come from one inline style: `style={{ gridTemplateColumns: columnsTemplate(shown) }}` (`App.jsx:2502`); `shown` is `clampWidths(widths, usablePx)` (`1509`) from `widths` loaded from `voice.panelWidths` (`445`, `DEFAULT_WIDTHS` 33.33/66.67 in `src/panelWidths.js:5`); `columnsTemplate` builds `minmax(0, Xfr) 12px minmax(0, Yfr)` (`panelWidths.js:48-50`).
- `:has` rules that exist today: `315-316` hide `.chunk-list`/`.reader-card` under `.reader-panel.editor-open` and `.reader-panel.mixer-open`; `317-318` set the grid to `minmax(0,25fr) 12px minmax(0,75fr)` and the swapped 75/25 form when `.reader-panel.editor-open` (both orders, `!important`); `319` sets `grid-template-columns: 1fr !important` under `.reader-panel.mixer-open`; `320-322` hide `.text-panel` and `.col-handle` and make the reader full width (`grid-column: 1 / -1`, `width: 100%`) in mixer-open. Library-open has its own pair at `647-648` (75/25 and 25/75).
- So in Clips mode the Text panel is visible; in Mix mode `App.css:320` hides it and the reader takes the full width (`319`). There is no rule that gives the Text panel a one-third width in Mix mode today.
- Text panel itself is always mounted; `2503` `.text-panel`; `2568` textarea `display: editorPanelShown ? 'none' : undefined`; `2570` renders `TextReadView` when `editorPanelShown`. `App.css:646` hides `.chunk-list`/`.reader-card` only when `library-open`.
- So the saved widths apply in Clips mode only; editor-open replaces them with 25/75 (`317-318`) and mixer-open collapses the grid to one column (`319`).

## S4) theme.css :root and App.css variables
`src/theme.css:5-16` (`:root`):
```
  --bg: #15171a;  --panel: #1d2024;  --line: #2c3036;  --text: #e6e8eb;  --muted: #8b929a;
  --accent: #4fa9a2;  --accent-fill: #182322;  --accent-text: #79c7c0;  --danger: #c9605f;
  --accent-hover: #60aaa2;  --disabled: #1c2023;  --ease: 0.25s ease;
  --font: 'JetBrains Mono', ui-monospace, 'Cascadia Mono', monospace;
```
- Surface/line/text/accent/danger variables: `--bg` (page), `--panel` (panels/cards/inputs), `--line` (borders), `--text`, `--muted`, `--accent`, `--accent-fill` (button fill/active selection), `--accent-text`, `--accent-hover`, `--danger`, `--disabled` (button disabled background). `--ease` and `--font` are not colours.
- `src/App.css` has NO `:root` and no root-level variable declaration (grep `:root` exits 1); it uses only the theme variables, plus `var(--video-rail-width, 280px)` at `App.css:432` which is set inline on `.video-rail` (`VideoRail.jsx:115`), not on `:root`.
- Hard-coded colours outside variables, raw counts: `src/App.css` 42 matches in 28 distinct literals; `src/theme.css` 15 matches in 14 distinct. Top 10 App.css: `#4fa9a2` 5, `rgba(0, 0, 0, 0.35)` 4, `#e27e7e` 3, `#000` 3, `#fff` 2, `#c9605f` 2, `#182322` 2, then four 1-count literals in the top ten (`rgba(79, 169, 162, 0.30)`, `rgba(79, 169, 162, 0.55)`, `#3f8f6a`); the full list is in the run output. `theme.css` top is `#3a4047` 2 (scrollbar), everything else 1. `#000` occurs 3 times in App.css (video frame/strip/caption) and 0 in theme.css; `#000000` nowhere.

## S5) Mixer timeline from the timer chip down
- `3555-3557` `.clip-time-row` grid 1fr auto 1fr with `.clip-time` (`readoutRef`) — the timer chip. `3559` `.mixer-body`; `3560` `.mixer-timeline` (`timelineRef`); `3561` `.mixer-lanes-wrap` (`lanesWrapRef`) with the pan/drag handlers.
- `3562` the single playhead: `<div className="mixer-playhead" ref={playheadRef} style={{ left: playheadLeft, top/bottom from rangeArea }} aria-hidden="true">`; `3245` `playheadLeft = secToX(position, 100) + '%'`. `3563-3568` `.mixer-ruler` (canvas `3564`, range band `3565`, range handles `3566-3567`, `mixer-playhead-handle` `3568`). `3570` `.mixer-lanes` (`lanesRef`).
- VOICE `3571-3593`: `.mixer-lane` (`3572`) with canvas `3573`, blocks `3574`, overlap note `3575`, empty text `3576`; controls `3578` = name `3579` VOICE, mute `3580-3587`, volume `3588-3591`, length `3592`.
- VIDEO AUDIO `3595-3612`: lane is `VideoAudioLane`; controls `3612` = name `3613`, mute, volume, remove audio, remove video.
- SFX `3640-3692`: `.mixer-lane.mixer-sfx-lane` (`3650`, `ref={sfxLaneRef}`) holding `.mixer-sfx-content` (`3685`, height `SFX_MAX_ROWS * SFX_ROW_HEIGHT` = 2×70 = 140px), blocks, empty text `3687`, divider `3688`, aria-hidden hint `3689`; controls `3692` = name `3693` SFX, mute, volume, remove `3694`, duck; `3690` warning.
- MUSIC `3716-3790`: lane `3720` (`ref={musicLaneRef}`) with fade strip, `.mixer-wave-box` (canvas, empty text `3763`), block/trim handles, fade handles; controls `~3780` = name MUSIC, mute, volume, remove, duck, loop, music name, length; `3786` warning.
- After the lanes: `3795-3799` range tint, range zoom button, box-select portal, then `VideoRail`. `3802-3820` `.mixer-mix-row`: Folder panel, Loop playback, Undo, Redo, Zoom out, Zoom in, Toggle the range (the seventh is a brackets range button, not a fit button). `3821-3823` `.mixer-message` > `.mixer-status` (`{status}`).
- Geometry reads: `musicLaneRef` and `sfxLaneRef` and `lanesRef` are measured with `getBoundingClientRect` in a `useLayoutEffect` (`223-224`, `218-230`) for the range area; `timelineRef` for drag/pan/zoom (`1623`, `2003`, `2524`, `2767`, `3184`); `sfxLaneRef.current?.clientWidth` for SFX block pixel width (`3641`). The lane element is the same ref that geometry reads; the controls row is a sibling below it.

## S6) Empty SFX and music lanes today
- SFX empty: `3687` `.mixer-lane-empty` inside the 140px `.mixer-sfx-content` with `sfxHint` (`3241`, "Click or drop sound effects here (.wav .mp3 … up to … s each, … clips)"); `3688` a divider at 70px and `3689` an aria-hidden uppercase hint at 11px are always rendered, empty or not. `.mixer-sfx-content` is `height:140px` (`App.css:419`); `.mixer-lane` is 140px with overflow hidden (`App.css:389`).
- Music empty: `3763` `.mixer-lane-empty` inside `.mixer-wave-box` with `musicHint` (`3238`, "Click or drop a music file (.wav, .mp3 …; up to … MB and …)"); the lane stays 140px and `.mixer-fade-strip` (22px) sits above the wave box (`App.css:385-387`).
- Both empties are plain text, not a collapsed strip; nothing collapses by height.

## S7) "Mixer saved"
- `src/MixerPanel.jsx:3333` `logEvent('Mixer saved')` and `:3334` `showStatus('Mixer saved', false)` in `saveMixNow`. The status bar log line is that logEvent; the in-panel strip is `.mixer-message` > `.mixer-status` (`App.css:474-475`) rendering `{status}` (`3821-3823`). `tests/mixerSaveSource.test.mjs:128` asserts the logEvent text.

## Proposal
- Task 2: only `src/theme.css` `:root` values and the duplicate hard-coded greys in `App.css`/`theme.css` plus the new `tests/themeTokens.test.mjs`; no markup moves.
- Task 3: `src/App.jsx:2597-2672` — move the portal group (`reader-head-slot` + its panel content) into the LEFT zone, `.studio-tabs` into a new CENTRE grid cell, the three Close buttons into the RIGHT zone as the last items; `src/MixerPanel.jsx:3544` and `src/ClipEditor.jsx:1353` keep their classes but the shared head CSS moves to a three-zone grid (`1fr auto 1fr`) in `src/App.css`; add `tests/studioHeaderSource.test.mjs`. `src/ClipEditor.jsx` max 30 changed lines, head portal only.
- Task 4: `src/App.jsx` — add `studioTextOpen` state and the Text toggle in the LEFT zone after the source select, and the tab-handler branch that resets it per mode; `src/App.css` — one root class plus a scoped `:has` width rule with a swapped-order variant, desktop only; add `tests/studioTextDrawerSource.test.mjs`. No new localStorage key.
- Task 5: `src/MixerPanel.jsx` — wrap each lane in a 208px header grid cell, move the `.mixer-track-controls` blocks above the lane, move the seven `.mixer-mix-row` buttons between the timer chip and the ruler, replace the empty-lane text with a 44px dashed strip; `src/App.css` — the grid and strip rules; add `tests/mixerTrackHeadersSource.test.mjs`. The lane element and its refs stay the geometry target.

## Stop conditions
- Any task 3/4/5 change that needs a handler, state or effect edit: the batch forbids it. Stop and list the exact spot.
- Task 4: if the Text panel cannot be shown/hidden with one root class plus a scoped `:has` rule without touching saved widths or the phone block, stop.
- Task 5: if the playhead cannot stay one element across ruler and lanes with one percent conversion (`secToX(position,100)`), or if a lane's geometry ref cannot stay the lane element, stop. The current playhead already uses one element with `left: secToX(position,100)+'%'` and `rangeArea` top/bottom, so this is a proposal, not a proven requirement.
- Task 3: if the head needs more than 40 changed lines in any file, stop and list it.