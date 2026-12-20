# Editor unification plan (batch 20261219-2, 0.2.351-beta)

## Batch 1: look and shell (DONE, 0.2.348-beta)

- One head for the clip editor and the Mixer: a single `edit-title` mode name, the scope dropdown, Download, SRT and (clip editor only) Send to Mixer on the right; the library head keeps Reader; the Text panel title is "Script" with aria-label. No READER word, voice name or square collapse button in the clip editor/Mixer head code.
- Shared colours: `src/editorColors.js` (frozen: surface #0e1013, frame/grid #262b32, rulerText/text #a0a5ac, wave #4fa9a2, waveDim rgba(79,169,162,0.45), playhead/marker #ff6f6f, selection rgba(79,169,162,0.18), fadeLine #6bd1c8, fadeWash rgba(0,0,0,0.35)). `clipDraw.js` literals swapped; both editors draw with EDITOR_COLORS; no hex literal outside the palette.
- Timecode: one `.edit-timecode` (mono 20px, tabular-nums, accent on bg-app, 1px line, radius 8, 6px 14px, margin 12px auto 8px) used by both editors; the per-editor rule is gone.
- Frames: `.clip-wave` and every `.mixer-lane` share bg-app, 1px line, radius 8, no shadow; the teal lane tint is gone.
- Tools: one `.edit-tool` (32px, radius 8, 18px icon, gap 8) on the clip editor transport and the Mixer lane/mix buttons; handlers, titles, pressed states and active styling kept.
- Flat clip rows: 44px, 0 8px, transparent, 1px line bottom; selected/playing 2px inset accent bar with an 8% color-mix wash and no outline; ghost 28px row buttons with 16px icons; UI 13px name input (transparent, no border, faint placeholder, raised hover, no focus ring); mono 12px text-dim times; 12px text-dim select row with 8px margin; sticky 12px footer with a 1px top border.
- Flat Mixer lane headers: no border/background/radius, 11px uppercase faint labels, mono 12px text-dim values, 12px lane gap, 4px panel gap (the clip editor's value), 20px side padding, the video preview on the app-surface frame with a small label title. The audio file popup is "Not found in code" (hidden OS inputs only); no popup was created.
- Tests: editorHeadSource (6), editorColors (2), editorFrameSource (6), clipRowLookSource (7), mixerLookSource (7); full suite 2490/0.

## Batch 20261219-2: consistency patch, pass 1a (DONE, 0.2.351-beta)

- One ruler and one playhead look: `src/editorTicks.js` `rulerTicks` (largest step with step * pxPerSec >= 80, integer-aligned ticks, m:ss / m:ss.d labels, [] for invalid) drives a new 20px `.edit-ruler` row with `.edit-tick` / `.edit-tick-line` above the clip waveform, pointer-events none; the Mixer ruler stays its canvas and the clip playhead stays DOM; both playheads are coral #ff6f6f (clip CSS `var(--signal, #ff6f6f)`, Mixer DOM) and both gained a small downward triangle handle at the top; cut markers and numbered flags are amber #e9b25f via `EDITOR_COLORS.marker`. No hex literal in the ClipEditor playhead/marker code.
- Removed the undo, redo, zoom-out and zoom-in buttons from the clip tool row (keyboard Ctrl+Z/Ctrl+Shift+Z/Ctrl+Y and wheel zoom stay; zoomBy/applySpan/minSpan were only used by the buttons); the Tag library button is conditional on !editorOpen in App.jsx and stays in plain Script; the empty mixer-chip-spacer is gone and .mixer-chip-row is one column; selects use var(--font-ui), 13px, 32px; the clip footer and Script stats say "part"/"parts" and the dropdowns "Part N"; the head square buttons were not present (diagnosis h).
- Clip list: 40% name column clamped 180-420px, a 1fr free track, a 76px nowrap right-aligned duration column, and the fixed 28/28/22ch columns before the dot/delete; dragged rows get a 30% accent wash plus a 3px left bar and drop targets 20%, both 10px corners; the Select all switch sits at the row's right edge.
- Script slide: one 220ms `grid-template-columns` transition on `.columns` with the eased curve from --ease (cubic-bezier(0.2,0.8,0.2,1), no overshoot) and none while `.columns.resizing`; the old panel transition and 4px nudge are gone; no keyframe animates the panel width.
- Removed the head "Send to Mixer" button, the sendToMixer handler, the onSendToMixer prop and the App pass-through; the per-row "Push voice to Mixer lane" icon stays and is the only way to push. Tests: editorTicks, editorRulerSource, clipListSlideSource (5), sendToMixerSource (1) plus the retargeted clipRowLookSource, clipEditorSource, clipRowPlaySource, editorModeSource, mixerBlocksSource, studioTabsSource, editorHeadSource, mixerTrackRowsSource and mixerVideoLayoutSource; 2520/0.
- No clip-name text was shortened; the 40% column is the change. The head squares were not present, so nothing was removed there.

## Next batch: pass 2, structure (not started)

The clip editor gets the same lane layout as the Mixer: a lane header column with VOICE and its duration, the same ruler under the timecode, and the clip list docked under the Mixer lanes so one view can cut and mix. The Mixer voice lane shows the cut markers. Clip editor and Mixer switch directly through one shared timeline instead of only through Script. The video lane preview moves into the same layout. The audio popup, if built, anchors below its trigger; canvas colours come from CSS variables for the rest of the app.

## Pass 2 built (20261220-1, 0.2.354-beta, 2536/0)
- Lane header column: --lane-head-w declared once on .app (208px) and used by the Mixer's ruler-row, ruler-spacer, track-row, playhead-layer and range-area; the clip timeline is a two-column grid with a ruler spacer and a VOICE/duration head left, and the timecode/ruler/waveform right. One .edit-lane-head rule covers all four Mixer lane heads and the clip head. tests/editorLaneHeadSource.test.mjs.
- Cut markers: new src/markerOverlay.js (pure, numbered over the whole sorted list, view-filtered, frozen input); App.jsx loads the saved markers read-only per Mixer scope with the same store/key and passes cutMarkers; the Mixer voice lane renders .edit-cutmarks/.edit-cutmark from markerOverlay at the current view. tests/markerOverlay.test.mjs and tests/mixerCutMarksSource.test.mjs.
- Straight switching: switchStudio(target) in App.jsx drives the Mixer, Clip editor and Script tabs in one click; the other-mode reason is gone from those segments and their real reasons stay. tests/studioSwitchSource.test.mjs plus retargeted switch/studio-text tests.
- Narrow clip list: .clip-list is a container and @container (max-width: 700px) shrinks the name column to 120px minimum, hides the times span and reuses --clip-actions-w on .clip-select-all. tests/narrowClipListSource.test.mjs.
- The audio popup step is SKIPPED: no audio popup exists (hidden OS file inputs only). The Mixer shortcuts group already existed and was verified, not duplicated.
## What is left
Mixer settings are not saved (trim, fades, offset, loop, duck); one shared timeline with the clip list docked under the Mixer lanes; the video lane preview in the same layout; canvas colours from CSS variables for the rest of the app; a signature motion piece chosen by the owner; palette tuning after live use. The audio popup remains unbuilt because the code has none, and the opener optional argument was not needed (the existing force flag covers the stale read).
## Guardrails

- Never edit scheduler, wiring, speechClient, playerEngine, mixEngine/mixCore/mixPlan/mixDuck/mixExport, clipPlayer/clipCuts/clipView/clipFades/clipExport/waveformPeaks, or any pointer/zoom/drag/cut/trim/fade/loop/duck/export/playback logic.
- Only class names, head/label markup (task 2), colour literals (task 3), row look (task 4) and lane header/preview look (task 5) may change.
- All var() carry a literal fallback; a selector with an existing rule is extended in place, never duplicated.
- Tests pin the markup; retarget only broken assertions to the new state, never delete a test.