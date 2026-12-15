# Mixer video and lane UI diagnosis (20261215-4, read-only)

Baseline: `npm test` = 2326 pass, 0 fail, 10 suites, 0 skipped (raw log /tmp/voice-baseline-20261215-4.log).

## V1 Markup order and the CSS that places it

Mixer body: `mixer-body` (App.css:331 block) > `mixer-timeline-column` (App.css:332 flex wrap gap 12) > `MixerBrowser` (line 3390) > `mixer-timeline-headers` (App.css:384 flex column) > `mixer-rows-area` (App.css:333 flex row gap 16) > [`mixer-timeline-rows` (chip row, `mixer-lanes-wrap` with `mixer-ruler-row` + `mixer-lanes` + `mixer-mix-row`), `mixer-video-dock` when a video is loaded (line 3767)] > `mixer-message`. With no video, `VideoStrip` (line 3761) sits in the headers block instead of the dock.
CSS: lanes wrapper `.mixer-lanes` flex column gap 16 (App.css:393); lane box `.mixer-lane` height 140px (399); header cell `.mixer-track-head` flex column gap 6, padding 6 (387); header buttons `.mixer-head-actions` flex row wrap gap 6 (391); folder panel `.mixer-browser` flex 0 0 300px width 300 (334), list `.mixer-browser-list` flex 1 min-height 0 overflow-y auto (347); video column `.mixer-video-dock` sticky, flex column, min-width 280, flex 0 0 auto, max-width 100% (463); stage `.mixer-video-stage` relative, container-type inline-size (459); frame `.mixer-video-frame` aspect-ratio 16/9 width 100% (443); timer chip `.mixer-chip-row` grid 208px 1fr (383); video element `.mixer-video` object-fit contain (447).

## V2 Lane header cells (children in order, file:line)

VOICE 3406-3431: `mixer-track-head-name` 3407, `mixer-head-row` 3408 (mute button 3409, `.pill-slider.mixer-volume` 3422 with range + bubble), optional `mixer-voice-length` 3431. No actions row.
SFX 3432-3459: name 3433, head-row 3434 (mute 3435, slider 3446), `mixer-head-actions` 3448: remove button 3449-3453 (`icon-btn mixer-remove mixer-sfx-remove`, svg X `M6 6l12 12M18 6L6 18`, width 18) and duck 3454-3460.
MUSIC 3522-3560: name 3523, head-row 3524 (mute 3525, slider 3536), `mixer-head-actions` 3538: remove 3539-3543 (same X svg width 18), duck 3544-3550, loop 3551-3557.
VIDEO 3657-3722: name 3659, head-row 3660 (mute 3661, slider 3669), `mixer-head-actions` 3674: remove 3675-3677 (a text `&times;`, not an svg), disabled duck stub 3678-3684, loop 3685-3693, replace 3694-3701 (same loop svg path).
There is no download button in any header: Download/Export SRT are in the bottom `mixer-mix-row` at 3375-3376. Loop path: `M17 1l4 4-4 4 / M3 11V9a4 4 0 014-4h14 / M7 23l-4-4 4-4 / M21 13v2a4 4 0 01-4 4H3` (3551-3557, 3685-3693). Replace video reuses that same path (3696-3700).

## V3 Video lane today

The `<video>` is `src/MixerVideo.jsx:151` (`ref={setVideoNode} className="mixer-video"`), inside `.mixer-video-frame` (146-148), inside `.mixer-video-block` (145), inside `.mixer-video-stage` in `src/MixerPanel.jsx:3779`; captions are `.mixer-video-caption` at MixerVideo.jsx:187 inside the block. Size slider: MixerPanel.jsx:3818-3820, `input[type=range]` min `dockSizeMin` max `dockSizeMax` step 1, onChange `setVideoDockWidth`; state `videoDockWidth` = 420 (140), min/max 320/560 (2196-2198), clamped as `dockSizeValue` (2198); the dock style is `width: dockSizeValue + 'px'` (3768). So the slider changes the dock CSS width, never the video element or a stage. Fullscreen button 3812 calls the prop `onToggleMixerFullscreen`; App's `toggleMixerFullscreen` (App.jsx:341-365) requests fullscreen on `appRef` (the whole app) and the CSS `.app.mixer-mode.mixer-fullscreen` rules (App.css:698-710) hide the app furniture and cap the dock at 1100px, hiding the size row (709). Remove video 3675-3677 calls `handleRemoveVideo`; Replace 3694-3701 calls `openVideoDockPicker` with the loop icon; Loop 3685-3693 toggles `videoLoop`; Duck 3678-3684 is `disabled`, `aria-pressed={false}`, title "Video duck is not available yet.", no onClick.

## V4 Icons

Loop svg path and Replace video svg path are the same four paths (V2 above). No refresh/circular-arrow icon exists: `grep -rn "rotate-cw\|refresh\|rotate" src/*.jsx src/*.js` only finds `refreshProjectList` in App.jsx and a comment in clipPlayer.js. The task's refresh path `M21 12a9 9 0 1 1-3-6.7L21 8` / `M21 3v5h-5` is not present.

## V5 Lane sizing and redraw

`.mixer-lane` height 140px (App.css:399), canvas 100% (427); the lane width is read live with getBoundingClientRect in the draw effects (MixerPanel.jsx:2407 voice, 2419 music, 2431 ruler, 2454 SFX). A ResizeObserver on `timelineRef` bumps `redraw` (1883-1890) and the main draw effect reruns on `redraw` (2400). The video-audio canvas in `src/MixerVideo.jsx:198-265` reads its own rect but its deps are [peaks, durationSec, offsetSec, viewStartSec, viewSpanSec, loop, mixSec] — no resize trigger, so it does not redraw when the lane width/height changes. Fixed heights that follow the lane: `.mixer-fade-strip` 22px (404), `.mixer-sfx-block` 66px (471), `.mixer-sfx-content` inline 140px (3461, CSS 411), SFX rows 70px x 2 (MixerPanel.jsx:57-59). Lane width is not cached; the SFX block width uses live `sfxLaneRef.current?.clientWidth` (3470) at render.

## V6 Folder panel

`MixerBrowser` is rendered at MixerPanel.jsx:3390 inside `mixer-timeline-column`, before `mixer-timeline-headers`; `.mixer-browser` is a 300px flex item (App.css:334) and the list scrolls (347). It is above the lanes because `mixer-timeline-column` is a wrapping flex row: the panel is its own 300px item and the headers block is `flex 1 1 auto`, so it wraps to the next line. The bottom-left folder icon (aria-label "Folder panel", line 3730) toggles `browserOpen`.

## V7 Video Duck

The only video Duck control is the disabled stub 3678-3684 (no onClick, disabled, title "Video duck is not available yet."). No code consumes a video duck: `params.duck` is the music duck (mixPlan.js:13,33,122; mixEngine.js duckNode; mixCore.js:40 `duckEnvelope(voice, rate)`; mixExport.js:32). The video audio never reaches the mix: `splitVideoAudio` decodes the file and keeps only `buildPeaks` for the lane (MixerPanel.jsx:1087-1165); the `<video>` plays its own audio through the browser (MixerVideo.jsx:151-167) and the engine has no video source. There is no retained PCM, only peaks. The video offset is already applied to the waveform lane (MixerVideo.jsx:192-265), but there is no envelope to offset.

## V8 Tests that pin the old state

`mixerFullscreenSource.test.mjs` pins app-root fullscreen, the button calling the App handler, the app-root CSS (lines 11-51). `mixerVideoPanelSource.test.mjs:113` and `mixerVideoDockSource.test.mjs:115` pin `style={{ width: dockSizeValue + 'px', ... }}`. `mixerVideoLayoutSource`, `mixerVideoHeaderSource`, `mixerVideoMuteSource`, `mixerVideoBoxSource`, `mixerVideoDockSource`, `mixerVideoLane` pin the dock/stage/size-row markup and order. `mixerBrowserErrorIconsSource.test.mjs:27` pins `.mixer-browser { flex: 0 0 300px;`. `mixerParitySource.test.mjs:30` pins `height: 140px`. `mixerSliderSizeSource.test.mjs` pins the 140px head row. `mixerVideoHeaderSource`/`mixerVideoMuteSource` pin the video header actions. Each will be retargeted only where the new state differs, keeping the assertion intent.

## Root causes (video Duck)

A toggle not wired to any param — PROVEN: MixerPanel.jsx:3678-3684 disabled, no onClick, title says not available.
C the video audio never reaches an envelope — PROVEN: MixerPanel.jsx:1087-1165 keeps only peaks; the element plays outside the engine; no PCM retained.
B param exists but plan/engine/export ignore it — NOT THE CAUSE: `params.duck` is the music duck and is wired (mixPlan.js:122, mixEngine.js:254-257, mixCore.js:40, mixExport.js:32).
D envelope built on the wrong timeline — NOT THE CAUSE: no video envelope exists; the offset is applied to the waveform only (MixerVideo.jsx:192-265).
E anything else the code proves — PROVEN: the control is a stub and the video PCM is discarded after `buildPeaks`.

## Choice

Tasks 2-3 edit `src/MixerPanel.jsx`, `src/App.css` and add `tests/mixerHeaderButtonsSource.test.mjs` / `tests/mixerFolderBesideSource.test.mjs`. The header cells are the four `.mixer-track-head` elements; their actions rows are the four `.mixer-head-actions` divs (Voice has none); rename the actions class to `mixer-lane-buttons` and style it with one CSS rule (display flex, wrap, gap 6, margin-top auto, align-items center). The folder panel moves inside a new `mixer-stage-row` before a new `mixer-lanes-block` that holds the chip, ruler, lanes, mix row and the dock; panel basis 280px, list scrolls.
Task 4 adds `src/mixLaneSize.js` (`BASE_LANE_PX`, `laneHeightPx`), sets `--mixer-lane-h` on the lanes block and reads it in `.mixer-lane` with a 140px fallback; the dock becomes a stretched video column (stage flex 1, frame fills it, video object-fit contain, max-width 45%); fullscreen moves to the stage element through a new panel stage ref, the old app-root pseudo rules are removed, Remove uses the X svg path, Replace uses the refresh path, and `mixerFullscreenSource.test.mjs` is retargeted to the stage.
Task 5: only `src/mixDuck.js` (combineDuck), `src/MixerPanel.jsx` (decode reuse, state, plan), `src/mixCore.js` (accept the envelope) and `src/mixExport.js` (pass it) are named; the fix is a new feature, not a one-link repair.
Conflicts: the real layout has the dock beside the lanes, not a column inside the lanes block; the fullscreen is currently app-root in App.jsx, which this batch does not name, so the stage ref and Escape guard live in MixerPanel; the folder panel is 300px in CSS but the task design says 280px; existing tests pin 300px, dock width 420 and app-root fullscreen and must be retargeted one by one.

## Stop conditions

Stop if a task anchor is absent exactly once, if a check fails, or if a named module/constant is missing. For task 5, if the fix exceeds 60 changed lines in one file or three code files, halt and list it for the owner. Layout, fullscreen, drawing and audio cannot be proven here; the owner's build and live run are the real check.