# Studio UI Diagnosis — Batch 20261211-1 Task 1

Date: 2026-12-11. Version: 0.2.264-beta. Baseline: 2009 pass, 0 fail.

## C1) Reader head per mode
**Normal**: `reader-head-titles` → `reader-head-line` → `reader-head-slot` (empty, receives portal).
**Clip Editor**: headSlot → ClipEditor transport (1406–1460): Loop clips (SVG `M17 1l4 4-4 4...`), Blade, Cut sentences, Undo, Redo, Delete, Zoom out/in, playerControls portal, volumeControl portal. Below: Select all switch. App.jsx:2616–2618: Mixer switch (`switch-view-btn`), Close.
**Mixer**: headSlot → MixerPanel head (3507–3518): `mixer-head-group` with scope select, Download mix, Load video. MixerPanel.jsx:3853–3899 (`mixer-mix-row`): Folder, Loop playback (same SVG as clip editor), Undo, Redo, Zoom out/in, Toggle range.
**Library**: Close button (App.jsx:2619).

## C2) open/close handlers
| Handler | File:line | Disabled reason | State |
|---------|-----------|-----------------|-------|
| `openClipEditor` | 2067 | — | editorOpen, mixerOpen, libraryOpen |
| `closeClipEditor` | 2021 | — | editorOpen |
| `openMixer(force)` | 2123 | editorOpen, libraryOpen, playing | editorOpen, mixerOpen, libraryOpen, playerState.status |
| `closeMixer` | 2131 | — | mixerOpen |
| Switch ed→mix | 2617 | playing, no scopes | editorOpen, playerState.status, editorScopes.length |
| Switch mix→ed | 2611 | zipRunning, joinedRunning, no scopes | editorOpen, mixerOpen, editorScopes.length |
**One-call "go to tab X"**: Does NOT exist.

## C3) Source lists
| | Editor (`editorScopeOptions`) | Mixer (`mixerVoiceOptions`) |
|---|---|---|
| Source | `src/editorScopes.js:9` | App.jsx:2377, 2387 (`[...editorScopes, ...pushedVoices]`) |
| Values | `all`, `ready`, `chunk-N` | Editor scopes + `Clips (n)` |
| State | `editorScope` (2069) | `scope` (MixerPanel.jsx:76) |
| Handler | App.jsx:2662 | MixerPanel.jsx:3510 |
| Shared select? | **No** — different state, handlers, Mixer has extra option |

## C4) Download actions
| Action | Handler | Disabled reason | Title | Settings |
|--------|---------|-----------------|-------|----------|
| Download clips (sel) | `exportZip(selectedClips)` | `exportDisabledReason` or "Select clips in the list first" | `Download clips (N)` | `downloadFormat` |
| Download clips (all) | `exportZip()` | same | `Download clip(s)` | `downloadFormat` |
| SRT | `buildSrt` | "No audio loaded" | "Download SRT" | — |
| Send to Mixer | `onSendToMixer` | "No audio loaded" | "Send to Mixer" | — |
| Download mix | `onDownloadMix` | `mixExportDisabledReason` | range? `Download the selected range as WAV/MP3` : `Download the mix as WAV/MP3` | `downloadFormat` |

## C5) Loop controls — two meanings
| Control | File:line | SVG | Meaning |
|---------|-----------|-----|---------|
| Clip editor Loop clips | 1410–1415 | `M17 1l4 4-4 4 M3 11V9a4 4 0 014-4h14 M7 23l-4-4 4-4 M21 13v2a4 4 0 01-4 4H3` | **B** = loop PLAYBACK of clip |
| Per-clip loop (row) | 1483 | CSS `.clip-row.looping` same icon | **B** |
| Mixer Loop playback | 3862–3868 | **Identical SVG** (test mixerFxButtonsSource:36–40) | **B** = loop PLAYBACK of range/mix |
| Music Loop (track repeat) | **No UI** — `params.loop` data only | — | **A** = repeat track until end |
| Effects Loop | **No UI** — `eff.loop` data only (removed 20261208-10) | — | **A** = repeat effect until end |
Only Meaning B has UI. Task 4a adds icon for Meaning A.

## C6) Zoom controls
| View | Zoom +/- | Handler | Show-all | Disabled title when full |
|------|----------|---------|----------|--------------------------|
| Clip Editor | 1459–1460 | `zoomBy` | `fullView(total)` via double-click (1131) | 'Already showing the whole audio' |
| Mixer | 3886–3887 | `onZoomOutClick`/`onZoomInClick` | `fullView(mixSamples)` via double-click ruler (3552) | 'Already showing everything.' |
Wheel: both use `wheelFactor` (`{passive:false}`). Drag pan: both use `panByPixels`.

## C7) Keyboard
**SHORTCUT_GROUPS** (shortcuts.js:5–465): general(13), text(7), editor(25), **mixer(32)** — YES, Mixer group at line 281.
**groupsFor(view)** (shortcuts.js:467–480): matching group first with `current:true`.
**Mixer keys in MixerPanel.jsx**: I, O, Ctrl+I/O, Alt+X, Shift+Drag (range/scrub), Drag (box select), Alt+Drag (dup), Delete/Backspace, Ctrl+Z/Y, Home, Space, Wheel, Double-click, Click ruler, F, Ctrl+F, Arrows/Home/End (browser), Space/Enter/Type (browser).

## C8) CSS rules
**Reader head** (App.css:222, 224, 502–508): `.close-editor-btn`, `.switch-view-btn`, `.reader-head-titles`, `.reader-head-line`, `.reader-head-slot`, `.mixer-head-group`.
**Slash/library tabs** (App.css:525–533): `.slash-tabs`, `.library-tabs`, button active/disabled.
**Phone block** (App.css:618–625): `@media (max-width: 768px) { .switch-view-btn { display: none; } ... }`

## C9) Tests that pin changes (10 source-scan files + shortcuts.test.mjs)
- `editorMixerSwitchSource.test.mjs`: Switch labels, class `switch-view-btn`, order vs Close
- `mixerHeadGroupSource.test.mjs`: Mixer head group: select + Download mix, no Choose File, no Close
- `mixerHeadControlsSource.test.mjs`: Source select before Download mix in portal
- `clipDownloadCountSource.test.mjs`: Download clips label uses `selectedClips.length`
- `mixerExportSource.test.mjs`: Download mix button, titles, no Choose File
- `mixerFxButtonsSource.test.mjs`: Mixer loop SVG **copied exactly from clip editor**
- `mixerRangeSource.test.mjs`: Loop button copies clip editor SVG and titles
- `clipEditorSource.test.mjs`: "Loop clips", Download clips, scope select markup
- `clipSrtSentencesSource.test.mjs`: SRT button next to Download clips
- `shortcuts.test.mjs`: Every token exists in source; groupsFor order for editor/mixer/text/general

## C10) Focus and Escape
| View | Focus after close | Escape |
|------|-------------------|--------|
| Clip Editor | `focusIfConnected(editorOpenerRef.current)` (2618, 2068) | Deselects clips (shortcuts.js:208) |
| Mixer | `focusIfConnected(mixerOpenerRef.current)` (2134) | Blurs input/select/textarea, closes mixer (2474) |
| Library | `focusIfConnected(libraryOpenerRef.current)` | Closes library (2474) |
| Shortcuts | `focusIfConnected(shortcutsOpenerRef.current)` (2968) | Closes panel, focuses opener (2474) |

## Proposal (max 12 lines)
**Task 3**: New `src/studioTabs.js` (Task 2) exports `STUDIO_TABS`, `studioTab`, `otherTab`, `tabState`, `studioDownload`. App.jsx: replace switch buttons with tablist + two tabs "Clips"/"Mix" left of Close, desktop only. Active tab no-op; other tab calls existing close+open. Import `tabState`, `studioDownload` for disabled/title. ClipEditor.jsx + MixerPanel.jsx: move scope select and Download into shared head slot (left of tabs), same class family, keep own handlers/state. Secondary buttons stay after Download.
**Task 4**: ClipEditor keeps loop clips SVG (Meaning B). Mixer music Loop (Meaning A) gets new SVG: three rounded rectangles in a row on 24x24 viewBox, last dashed, stroke currentColor, no fill. Title "Repeat the track until the end of the mix". Both views: remove zoom +/-, add "Fit" text button in same row, handler = existing show-all path (`fullView` + `setView`/`setMixView`). Disabled when `isFullView` with existing title; enabled title "Show everything. Wheel zooms, drag scrolls." Delete unused zoom handlers/constants.
**Task 5**: shortcuts.js already has `mixer` group (32 items). `groupsFor` already puts it first for `view==='mixer'`. Extend source-check mapping for each key (I, O, Alt+X, etc.) — tokens already in MixerPanel.jsx. App.jsx already passes `view={mixerOpen ? 'mixer' : ...}` to ShortcutsPanel.

---

Baseline: 2009 pass, 0 fail.
UNPROVEN: Live browser rendering, drag/keyboard/layout, IndexedDB, permissions, preview playback, real audio, saved files, network.