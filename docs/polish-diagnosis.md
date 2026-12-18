# Polish diagnosis (batch 20261218-4, task 1)

Read-only. No npm test. Line numbers are current at writing; grep for code.

## a) Every slider

- Bottom bar seek/volume/speed: `src/App.jsx` `playerControls`/`volumeControl` (`input[type="range"]` with class `slider pill-slider`, `id="seek"`, `id="volume"`, `id="speed"`); label spans `.slider-bubble` (seek shows elapsed, volume shows `Math.round(volume*100)%`, speed shows the multiplier).
- Settings font weight/leading: `src/SettingsPanel.jsx` rows `.drawer .settings-row .pill-slider input[type="range"]`, value in a `.slider-bubble` span.
- Mixer lane volumes: `src/MixerPanel.jsx` lane `input[type="range"]` with class `pill-slider`, value bubble.
- Clip editor volume portal: `src/ClipEditor.jsx` volume slider with the shared class and a bubble.
- Video dock size/volume: `src/MixerVideo.jsx` size slider with the shared pill thumb and a `Size` bubble, volume slider with `.mixer-video-dock-volume`.
- CSS sizing: the shared `.pill-slider` rules in `src/App.css` (track/thumb pseudo-elements, `--val` gradient, `--thumb` 20px, `--pill` 46px/54px, seek bubble `min-width: 54px`) and overrides: `.playerbar .slider-seek`, `.playerbar .slider-volume`, `.playerbar .slider-speed`, `.drawer .settings-row .pill-slider`, `.mixer-lane-volume`, `.clip-editor-volume`, `.mixer-video-dock-size/volume`, the 768px block (`--thumb: 20px`, `font-size: 10px; height: 20px`).

## b) Track fill percent

The fill is a CSS gradient on the input/track driven by the inline custom property `--val` (0..1) set by React: `linear-gradient(to right, var(--accent) 0%, var(--accent) calc(var(--val,0) * 100%), var(--line-strong) calc(var(--val,0) * 100%))`. No JS style width; no `output` element.

## c) Text panel and find

- Head: `src/App.jsx` `<div className="panel-head">` with collapse button, `.panel-title` "Text", `.stats.text-head-stats` (characters/pages/chunks), a flex spacer, the Tag button `.icon-btn.library-btn.text-head-tags`.
- Find row: `<div className="find-row">` containing `input.find-input` (placeholder "Find in text, or type / to insert a tag or pause"), `span.find-count` (`{findIndex + 1} / {matches.length}`), `.find-btn` prev/next (↑/↓), `.find-clear` (×), `.find-reason`, and the slash menu.
- Handlers: `handleFindChange` (line ~1191) bails when `parseSlashInput(q, support).active`; `jumpToMatch` logs and scrolls the hidden mirror; `handleFindNext/Prev`; `handleFindClear` clears query/editor slash/slashCategory/findIndex; `handleFindKeyDown` (~1230) handles the find slash arrows/Enter/Escape and then Enter (next/prev) and Escape (clear).
- Slash participation: `const findSlash = parseSlashInput(findQuery, support);` and `const slash = slashFromText ? textSlash : findSlash;` and `const slashInput = slashFromText ? editorSlash.query : findQuery;`; `handleSlashEntry(item, slashFromText)`; the menu is gated on `slash.active`; `syncEditorSlash` reads the textarea only.
- `src/shortcuts.js`: `text-slash-menu` "Insert a tag or pause at the line start or in Find" and `text-find-nav` "Esc clears the find box".

## d) Editor slash menu

Element `<div className="slash-menu" role="listbox">` inside `.find-row`; CSS `.slash-menu` at `src/App.css` ~658: `position: absolute; top: 100%; left: 0; right: 0; z-index: 4; background: var(--bg-raised); border: 1px solid var(--line); border-radius: var(--radius-lg); box-shadow: var(--pop); max-height: 320px; overflow-y: auto; padding: 6px; animation: pop-in`. Rows are `.slash-menu button` (padding 4px 8px); `.slash-grid`, `.slash-tabs`, `.slash-note`, `.slash-hint`. It sits below the find row (`top: 100%`), with no flip above the caret; search is `slashEntriesList`/`slashFiltering` from the text after the slash.

## e) Tag library rows

`src/LibraryPanel.jsx` ~214-251: each `<div className="library-row..." role="button" tabIndex={0} aria-disabled=... title=...>` contains line1 (`.library-tag-name` + `.library-row-actions` with the `.library-play-icon` aria-hidden span and the `.btn-secondary.library-insert-btn` "Insert"), line2 `.library-sentence`, line3 `.library-note` when present, and a `.library-no-file` message. `onClick`/`onKeyDown` (Enter/Space) call `playTag(tag)`; `playTag` (~122) does `if (playingId === tag.id) { stopSample(); return; }` so the same row stops. `rowState` (~100) computes play/insert disabled and reasons. `tagsFor` in `src/libraryModel.js` ~135 reads `t.tag + ' ' + t.sentence` for the query.

## f) Library-open layout CSS

`src/App.css` ~738-739: `.columns:has(.reader-panel.library-open) { grid-template-columns: minmax(0, 75fr) 12px minmax(0, 25fr) !important; }` and the swapped `minmax(0, 25fr) 12px minmax(0, 75fr)` variant. The drag handle is `.col-handle`, always visible; the Reader keeps `border-left: 1px solid var(--line)`.

## g) Card look

`.columns` has `padding: 12px` and a gap; `.panel` has `background: var(--bg)`, `border: 1px solid var(--line)`, `border-radius: 8px`, `box-shadow`; the Text head/footer and the Reader panel inherit it; the textarea/read-only view have a 1px border and `background: var(--bg)`; the top bar, player bar and status bar are `var(--bg-app)` with a 1px border on the content-facing side; the app root has an outer margin/padding. (Task 2 flattens all of these.)

## h) Font weight/leading

Applied inline on the textarea and read-only view (`style={{ fontWeight, fontVariationSettings }}` from the Settings sliders) via the existing mechanism; `src/theme.css` has `--font-mono`/etc.; `font/Literata.ttf` exists (plus `font/Literata/`). The new `--font-text` and the Literata `@font-face` (200 900) are added in task 2.

## i) Textarea and read-only view

They share a class/rule (`.text-panel textarea` and `.text-read`) for padding/font; `src/textScroll.js` measures a hidden mirror div and reads the computed padding/line-height, and the `selectionTopRight` helper reads padding from the textarea/view.

## j) Tests that pin

`tests/clipEditorSource.test.mjs` (pill-slider shared rule, ~489), `tests/mixerVideoBoxSource.test.mjs` (thumb, ~44), `tests/mixerVideoDockSource.test.mjs` (768px block sha256, ~213), `tests/shortcuts.test.mjs` (token lines, ~73), `tests/slashMenuSource.test.mjs` (find row/placeholder/menu), `tests/libraryLayoutSource.test.mjs` (75fr/25fr, play icon), `tests/libraryModel.test.mjs` (sentence query), `tests/clipRowPlaySource.test.mjs` (combined hover/playing rule).

## Risks

- The old `.pill-slider` width variables and the absolute bubble offset must not be reused; every consumer inherits the new flex row.
- The find box must not keep any slash path; the editor menu must keep its handlers and its placement below its container.
- The library row's click/Enter/Space must stay the play target; removing the icon must not change `rowState` or the Insert stopPropagation.
- The 768px block and the Settings SWITCH selectors are pinned; retarget only the assertions that break.
- Colour, type, hover, click and audio cannot be proven in the sandbox; the owner's live list is the gate.

## Proposal

- Task 2 anchors: `.columns` padding 0/gap 0/`background: var(--bg-panel, #15181c)`; `.panel`, `.text-panel textarea`, `.text-read` transparent/border 0/radius 0/no shadow; `.reader-panel` `border-left: 1px solid var(--line, #262b32)`; textarea/read-only shared padding `max(40px, calc((100% - 860px) / 2))` block 28px, phone 16px; `--text-reading: #c5c2bc`, `--font-text: "Literata", Georgia, ...`, Literata `@font-face` 200 900.
- Task 3 anchors: rewrite `.pill-slider` and its overrides once (3px track, `--line-strong` rest, `--accent` fill via `--val`, 14px round `--text` thumb, hover/active scale 1.15, 2px focus ring, label `min-width: 40px`/seek 54px, right-aligned 12px `--text-dim`); delete `--pill`/`--thumb` and the absolute bubble offset; give every non-shared slider the shared class.
- Task 4 anchors: add `findOpen`; find icon in the Text head left of the Tag button; `.text-find` group (input flex `0 1 220px`, count, prev/next, clear) after the stats; remove `findSlash`, the find change/key branches and the find placeholder slash; `.slash-menu` 280px/260px/28px rows; hide `.text-find`/`.find-icon-btn` in fullscreen/editor/Mixer/library and keep the phone one line.
- Task 5 anchors: LibraryPanel row = name + Insert only (no sentence/note/play icon/no-file message), row click/Enter/Space still `playTag` with the same-id stop; `tagsFor` hay = tag + category label; `.library-row` padding 8px 12px, name 13px accent, Insert `btn-secondary`; library-open `1fr/340px` and `340px/1fr`, `.col-handle` hidden under library-open, reader border-left kept.