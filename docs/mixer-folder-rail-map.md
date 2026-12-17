# Mixer Folder Panel — Map and Measurements (Task 1)

Version: 0.2.336-beta (package.json)
CHANGELOG: ## 0.2.336-beta - 2026-12-17

---

## F1) Folder panel markup

**Component**: `src/MixerBrowser.jsx` (lines 19–506)
**Conditional render**: `src/MixerPanel.jsx` line 3624 — `{browserOpen ? <MixerBrowser ... /> : null}`

**Class names**:
- Container: `.mixer-browser` (data-no-box)
- Header: `.mixer-browser-head`, `.mixer-browser-icon`, `.mixer-browser-root`, `.mixer-browser-change`, `.mixer-browser-filter`
- List: `.mixer-browser-list`, `.mixer-browser-row`, `.mixer-browser-folder`, `.mixer-browser-dimrow`
- Row parts: `.mixer-browser-chevron`, `.mixer-browser-chevron-open`, `.mixer-browser-name`, `.mixer-browser-badge`, `.mixer-browser-badge-music`, `.mixer-browser-badge-sfx`, `.mixer-browser-actions`, `.mixer-browser-action`
- Empty state: `.mixer-browser-empty`, `.mixer-browser-dimline`, `.mixer-browser-empty-actions`, `.mixer-browser-recents`, `.mixer-browser-recent`
- Ghost: `.mixer-browser-ghost`

**Open/close state**: `browserOpen` in `MixerPanel.jsx` line 108 (`useState`, restored from snapshot), passed to conditional render at line 3624.

---

## F2) Controls that open or close the panel

**Folder button in lane button row** (`MixerPanel.jsx` lines 3979–3986):
- Title: `browserOpen ? 'Hide the folder panel' : 'Show the folder panel'`
- aria-label: `"Folder panel"`
- aria-pressed: `{browserOpen}`
- Class: `'icon-btn' + (browserOpen ? ' active' : '')`
- Handler: `() => setBrowserOpen(!browserOpen)`
- Icon: folder SVG (same as `.mixer-browser-icon`)

No other open/close controls found.

---

## F3) CSS of panel, column, stage row; z-index inventory

**`.mixer-browser`** (App.css line 334):
```
flex: 0 0 280px; width: 280px; min-width: 280px; min-height: 0; max-height: 100%;
overflow: auto; display: flex; flex-direction: column; gap: 8px;
border: 1px solid var(--line); border-radius: 6px; padding: 8px; background: var(--panel);
```

**`.mixer-stage-row`** (App.css line 332):
```
display: flex; align-items: stretch; gap: 12px; min-height: 0; min-width: 0; flex: 1 1 0;
```
**position**: `static` (no position property set).

**z-index values inside the stage row** (from App.css):
| Selector | z-index |
|----------|---------|
| `.mixer-fade-handle:hover`, `.mixer-fade-handle:active` | 7 |
| `.mixer-fade-label` | 7 |
| `.mixer-fade-handle` | 6 |
| `.mixer-range-handle` | 6 |
| `.mixer-range-zoom` | 6 |
| `.mixer-playhead` | 4 |
| `.mixer-fade-svg` | 3 |
| `.mixer-music-block` | 2 |
| `.mixer-sfx-block-selected`, `.mixer-music-block-selected` | 2 |
| `.mixer-lane-empty` | 1 |
| `.mixer-sfx-block-dup-preview` | 1 |

**Highest z-index in stage row**: **7** (fade handle hover/active, fade label).

---

## F4) How a file from the list reaches a lane

**Drag start** (`MixerBrowser.jsx` lines 205–218):
- `onFileDragStart(row)` → sets `dragRef.current = { handles, at: seq }`
- `event.dataTransfer.setData('application/x-voice-browser', String(seq))`
- `effectAllowed = 'copy'`
- Ghost element created with class `mixer-browser-ghost`

**Drop targets** (in `MixerPanel.jsx`):
- SFX lane: `onSfxDragEnter`, `onSfxDragOver`, `onSfxDragLeave`, `onSfxDrop` (line 3700)
- Music lane: `onMusicChosen` via hidden file input (line 3620)
- Video dock: `onDockDragEnter`, `onDockDragOver`, `onDockDragLeave`, `onDockDrop` (lines 4021–4024)

**Double click**: On file row → `runPreviewToggle` (preview only, not load). On folder row → `toggleDirectory`.

**Panel close on drop**: **No**. Drop handlers (`onSfxDrop`, `onMusicChosen`, `onDockDrop`) do not call `setBrowserOpen(false)`. Panel stays open.

---

## F5) Escape and outside click

**Mixer Escape handler** (`MixerPanel.jsx` lines 1364–1370):
- Only stops propagation when `document.fullscreenElement === videoStageRef.current`
- Does **not** close the mixer or the folder panel.

**App.jsx `closeMixer`** (lines 2041–2045):
- Sets `mixerOpen = false`, logs, focuses opener.
- Called from: close button (line 2549), editor open (line 2427), error boundary (line 2560).

**App.jsx Escape handlers** (lines 1251, 1259, 1283):
- Close shortcuts panel, library, drawer — none close the folder panel.

**Outside-click closer for panel**: **None found**. No `onMouseDown` on mixer root with `closest()` check for the panel.

---

## F6) Where folder state is used elsewhere

1. **`src/mixVideoWidth.js`** (line 6): `export const FOLDER_PANEL_PX = 280;`
2. **`src/MixerPanel.jsx`** (line 3623): `'--mixer-video-w': computeVideoWidthPx(videoDockWidth, stageRowWidth, browserOpen ? FOLDER_PANEL_PX : 0) + 'px'`
3. **`src/mixSession.js`** (line 23): `'browserOpen'` in `SESSION_FIELDS` (persisted in snapshots)
4. **Tests** (all pin the import and ternary usage):
   - `tests/mixerVideoUiSource.test.mjs` (lines 13, 15)
   - `tests/mixerVideoWidthSource.test.mjs` (lines 25, 64)
   - `tests/mixerVideoDockSource.test.mjs` (line 117)
   - `tests/mixerVideoPanelSource.test.mjs` (line 115)
   - `tests/mixerBatch20261213_5Source.test.mjs` (line 23)

---

## F7) Tests that mention the folder panel

| Test file | What it pins |
|-----------|--------------|
| `tests/mixerBrowserSource.test.mjs` | `.mixer-browser {`, `.mixer-browser-row-selected`, `.mixer-browser-more`, `.mixer-browser-actions`; `aria-label="Filter files"` |
| `tests/mixerBrowserPreviewSource.test.mjs` | `mixer-browser-playing` class; `.mixer-browser-playing` in CSS |
| `tests/mixerBrowserFiveIdeasSource.test.mjs` | `.mixer-browser-icon` fixed size; badges |
| `tests/mixerBrowserTreeSource.test.mjs` | `"Change folder"` string; `.mixer-browser-ghost` class |
| `tests/mixerBrowserErrorIconsSource.test.mjs` | `.mixer-browser { flex: 0 0 280px;` (280px basis) |
| `tests/mixerFolderBesideSource.test.mjs` | `.mixer-browser {`, `.mixer-browser-list {` |
| `tests/mixerRangeTintLoopShortcuts.test.mjs` | Shortcut ids: `mixer-browser-keys`, `mixer-browser-type` |
| `tests/mixVideoWidth.test.mjs` | `FOLDER_PANEL_PX === 280` |
| `tests/mixerBatch20261213_5Source.test.mjs` | Import of `FOLDER_PANEL_PX` |
| `tests/mixerVideoUiSource.test.mjs` | Import + ternary `browserOpen ? FOLDER_PANEL_PX : 0` |
| `tests/mixerVideoWidthSource.test.mjs` | Import + ternary usage |
| `tests/mixerVideoDockSource.test.mjs` | Import + ternary usage |
| `tests/mixerVideoPanelSource.test.mjs` | Import + ternary usage |

---

## F8) Measurements from real build

Measured with Playwright at 1920×1080 and 1366×768, Mixer open with voice loaded (Kokoro local), panel closed and open.

**1920×1080 — Panel CLOSED**
- `.mixer-stage-row`: x=47, y=142, width=1826, height=510
- `.mixer-browser`: null (not rendered)
- `.mixer-lanes-block`: x=47, y=142, width=1826, height=510 (fills stage row)

**1920×1080 — Panel OPEN**
- `.mixer-stage-row`: x=47, y=142, width=1826, height=510 (unchanged)
- `.mixer-browser`: x=47, y=142, width=280, height=510
- `.mixer-lanes-block`: x=339, y=142, width=1534, height=510 (stage row width − 280 − 12px gap)

**1366×768 — Panel CLOSED**
- `.mixer-stage-row`: x=47, y=142, width=1272, height=510
- `.mixer-browser`: null
- `.mixer-lanes-block`: x=47, y=142, width=1272, height=510 (fills stage row)

**1366×768 — Panel OPEN**
- `.mixer-stage-row`: x=47, y=142, width=1272, height=510 (unchanged)
- `.mixer-browser`: x=47, y=142, width=280, height=510
- `.mixer-lanes-block`: x=339, y=142, width=980, height=510 (stage row width − 280 − 12px gap)

**Key observations**:
- Stage row width is stable between open/closed states (no layout shift of stage row itself).
- Lanes block loses 292px (280 panel + 12 gap) when panel opens.
- Panel always 280px wide, full height of stage row.
- Gap between panel and lanes: 12px (matches `.mixer-stage-row { gap: 12px }`).

---

## Proposal (for Task 2)

1. **Rail**: 40px wide vertical strip at left edge of `.mixer-stage-row`, always visible. One button at top: folder toggle, same round `icon-btn` class family as Loop buttons, folder SVG icon. Title/aria-label: "Show files" (closed) / "Hide files" (open); `aria-pressed` matches state; `active` class when open (like Loop buttons). Uses existing panel background/border variables.

2. **Panel**: Existing `MixerBrowser` markup/handlers unchanged inside. Positioned as overlay: `position: absolute` inside `.mixer-stage-row` (which gets `position: relative`), `top: 0`, `bottom: 0`, `left: 40px`, `width: 280px`, `z-index: 8` (one above highest found: 7). Box-shadow from slash menu rule (`.slash-menu` has `z-index: 4` but no shadow; need to check — likely `0 4px 12px rgba(0,0,0,0.3)` or similar). Conditional render (`browserOpen && <MixerBrowser ... />`), not `display: none`. Closed by default at start; state not saved.

3. **No layout shift**: Lanes block and video dock take full stage row width minus 40px rail in both states. Old behavior (open panel took 280px from lanes) removed.

4. **Remove folder button under lanes**: The button at lines 3979–3986 in `MixerPanel.jsx` is deleted. Row keeps only Loop and Range.

5. **Closing**: Rail button; Escape (with panel open, closes ONLY panel, does not reach `closeMixer`; with closed, behaves as before); mousedown outside panel and rail via `closest()` on mixer root's `onMouseDown` (not document listener); finished drop (dragend or drop handler).

6. **Dragging**: Drag start keeps panel open until drag ends (never unmount drag source). Lane bodies stay valid drop targets while panel open; lane headers under panel are covered (accepted).

7. **Video width reserve**: If `mixVideoWidth.js` exists and `MixerPanel` passes `folderOpen ? FOLDER_PANEL_PX : 0`, change argument to constant `FOLDER_RAIL_PX = 40` declared in `MixerPanel.jsx` next to other Mixer constants (always reserved). Module and its tests untouched.

8. **Reader/Mixer locks, Escape, Fullscreen**: Unchanged.