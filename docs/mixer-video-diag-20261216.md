# Mixer video diagnosis — 20261216-1

## Step 0
- package.json version: 0.2.327-beta
- CHANGELOG.md first "## " line: `## 0.2.327-beta - 2026-12-15` (matches package.json)

## L) Layout

L1) Dock `mixer-video-dock` (App.css:470), stage `mixer-video-stage` (App.css:465), caption `mixer-video-caption` (MixerVideo.jsx:187), slider `pill-slider mixer-video-dock-size-slider` + `<input type=range>` (MixerPanel.jsx:3953-3954), handler `setVideoDockWidth` (3954), state `videoDockWidth` `useState(420)` (141). `--mixer-lane-h` set on `.mixer-lanes-block` via `laneHeightPx(dockSizeValue, dockSizeMin, dockSizeMax)` (3509), read by `.mixer-lane { height: var(--mixer-lane-h, 140px) }` (App.css:399). mixLaneSize.js exports `laneHeightPx`, `BASE_LANE_PX`.

L2) `.mixer-stage-row { display: flex; align-items: stretch; gap: 12px; min-width: 0; }` (App.css:332). `.mixer-lanes-block { display: flex; flex-direction: column; gap: 0; flex: 1 1 auto; min-width: 0; }` (App.css:365). `.mixer-video-dock { width: 360px; max-width: 45%; flex: 0 0 auto; ... }` (App.css:470). `.mixer-lane { height: var(--mixer-lane-h, 140px); }` (App.css:399). Scroller when lane height is 280: `.mixer-panel { overflow-y: auto; }` (App.css:328).

L3) `VideoAudioLane` sizes canvas from `getBoundingClientRect()` and draws on `resizeTick={redraw}` (MixerVideo.jsx:202-203, MixerPanel.jsx:3835). `redraw` state incremented only by a `ResizeObserver` on `timelineRef` (MixerPanel.jsx:102, 2016-2020). When only the lanes block changes width, `redraw` does NOT change, so voice/music/SFX/video lane canvases do NOT redraw. No ResizeObserver on the lanes block.

L4) `.mixer-panel { flex: 1; min-height: 0; overflow-y: auto; }` (328), `.mixer-body { display: block; min-width: 0; }` (331), `.mixer-stage-row { display: flex; align-items: stretch; }` (332), `.mixer-rows-area { flex: 1 1 auto; min-width: 0; }` (333), `.mixer-lanes-block { flex: 1 1 auto; min-width: 0; }` (365). `.mixer-panel` has `flex: 1` and `min-height: 0`; `.mixer-stage-row` has `align-items: stretch`; `.mixer-panel` scrolls via `overflow-y: auto`.

L5) `.mixer-track-head { padding: 6px; gap: 6px; }` (373), name font 11px (376), `.mixer-head-row { gap: 8px; }` (377), volume track 8px (238), `.mixer-lane-buttons { gap: 6px; margin-top: auto; }` (379). Approx header sum ~79px (browser-dependent).

L6) Folder panel width written once in CSS only: `.mixer-browser { flex: 0 0 280px; width: 280px; min-width: 280px; }` (App.css:334). No JSX width.

## D) Duck on video

D1) `params.videoDuck` → `normalizeParams` (mixPlan.js:35). Plan field `duck: (p.duck || p.videoDuck) && musicMode === 'play' ? duck : null` (mixPlan.js:124). `getCombinedDuckEnv()` builds envelope from `params.videoDuck ? getVideoDuckEnv() : null` combined with voice envelope (MixerPanel.jsx:814-834). Plan effect deps `[params, voiceInfo, musicInfo, videoOffset, videoAudioInfo]` (2145), calls `engine.setPlan(plan)` (2140). Engine applies `duckNode.gain.setValueCurveAtTime` (mixEngine.js:254-255). Duck node in music path `musicGain → fadeNode → duckNode → master` (mixEngine.js:56-62).

D2) Plan effect dependency array: `[params, voiceInfo, musicInfo, videoOffset, videoAudioInfo]` (MixerPanel.jsx:2145). Does not include `videoAudioVersionRef` (a ref) or the voice buffer separately.

D3) Duck lowers the MUSIC gain node via `duckNode` (music path), not the video element volume. Video element volume is set independently (MixerVideo.jsx:112-115). Answer: music only.

D4) Video audio reaches speakers through the HTML `<video src={url}>` element (MixerVideo.jsx:154), not the Web Audio engine. The combined duck envelope reaches only `duckNode` in the music graph and cannot reach the video element.

D5) Real-module measurement (node /tmp/duck-measure.mjs, deleted): rate 44100, voice 8s zeros, video audio mono 48000 Hz 440 Hz sine amp 0.5 during [2.0, 3.0), offset 0. `alignDuckToMix` → videoEnv frameSize 441 (0.01s/frame). `duckEnvelope(zeros)` → all 1.0. `combineDuck` → gain at 0s = 1.0000, 1s = 1.0000, 2.5s = 0.2512, 4s = 0.7789. Answer: YES, gain at 2.5s is lower than at 1s and 4s. The video duck envelope works through the real modules.

D6) No video duck when: `params.videoDuck === false` (830); `!audio || !voice || !voice.samples || !voiceInfo || videoAudioRemoved` (784); `!videoAudioInfo || videoAudioRemoved` (button disabled, 3805-3808); empty/invalid video channels (mixDuck.js:132); `!(voiceRate > 0) || !(mixLength > 0)` (133); `mono.length === 0` after resample (135); `!(p.duck || p.videoDuck) || musicMode !== 'play'` (mixPlan.js:124).

## S) Video stutter

S1) Source: `URL.createObjectURL(File)` in `videoUrl` (MixerPanel.jsx:130). File not read into memory for the picture; audio split via `decodeAudio` (3973-3985). URL revoked on unmount/remove (159-168). Element NOT re-created on re-render: `videoRef` persists (MixerVideo.jsx:100-103).

S2) `MixerVideo` reads `livePosition()` from `engineRef.current.getPosition()` every RAF frame (33-37, 121-133). `needsResync` threshold 0.15s (mixVideo.js:51-53). `currentTime` written only when drift > 0.15s (75-77). No `playbackRate` nudging. No `requestVideoFrameCallback`.

S3) `applyPosition` sets `video.currentTime` only when `needsResync` (75-77). Holds at `durationSec` past end (68-71). Does NOT set `currentTime` while already playing in sync.

S4) RAF tick mutates the video element directly, no setState. `syncCaption` calls `setCaptionText` only when cue text changes (44-46). setState calls in the video frame loop: 0. Canvas drawing is in `VideoAudioLane` driven by `resizeTick`, not per frame.

S5) `decodeAudio` uses `ctx.decodeAudioData(bytes.slice(0))` — whole file in memory, once per load (3973-3985). Limits: `MAX_VIDEO_SPLIT_BYTES = 200 MB`, `MAX_VIDEO_SPLIT_SECONDS = 660` (mixVideo.js:10-11).

S6) `React.StrictMode` IS used (main.jsx:8-9). RAF loop has cleanup `cancelAnimationFrame` (MixerVideo.jsx:132). ResizeObserver has cleanup `observer.disconnect` (MixerPanel.jsx:2020).

S7) Likeliest causes: (1) `video.currentTime` correction each RAF frame when drift > 0.15s can cause micro-seeking — UNPROVEN. (2) RAF reading `engine.getPosition()` every frame — low cost, UNPROVEN. (3) `setCaptionText` at cue boundaries triggers re-render — low frequency, UNPROVEN. Root cause: UNPROVEN, layer (e) browser.

## P) Loop buttons

P1) Music lane (MixerPanel.jsx:3672-3679): title "Loop the music until the end of the voice", state `params.loop`, aria-pressed `Boolean(params.loop)`, class `icon-btn` + `play-active` when on. Video lane (3812-3819): title "Loop the video until the end of the mix", state `videoLoop`, aria-pressed `videoLoop`, class `icon-btn` + `play-active` when on. Bottom row (3869-3876): title "Loop playback"/"Loop the range", state `loopPlay`, aria-pressed `loopPlay`, class `icon-btn` + `play-active` when on. All three buttons are inside `mixer-lane-buttons` (music/video) or `mixer-mix-row` (bottom).

P2) Music loop: NO highlight — inside `mixer-lane-buttons`, not covered by App.css:76 rule (`.playerbar button.play-active, .mixer-track-controls .icon-btn.play-active, .mixer-mix-row .icon-btn.play-active`). Video loop: NO highlight — same reason. Bottom row loop: DOES highlight — inside `.mixer-mix-row`, covered by `.mixer-mix-row .icon-btn.play-active` (App.css:76). Reusable rule: `.mixer-mix-row .icon-btn.play-active { background: var(--accent); color: var(--bg); border-color: var(--accent); }` (App.css:76).

## Root causes
- Duck on video: UNPROVEN — code sends `duck` to `duckNode` in the music path only; browser audibility cannot be tested without a browser/DOM.
- Video stutter: UNPROVEN — likely `video.currentTime` correction each RAF frame when drift > 0.15s; cannot be confirmed without a browser. Layer (e).

## Proposal
- Layout: slider under the video sets video column WIDTH via `--mixer-video-w` on `.mixer-stage-row`, dock reads `flex: 0 0 var(--mixer-video-w)`; lanes take `flex: 1 1 0; min-width: 0`; lane height min 112px, no scrolling above that. Replace `laneHeightPx` on `--mixer-lane-h` with `videoWidthPx` from src/mixVideoWidth.js; set `.mixer-lanes` to `flex: 1 1 0` and each lane to `flex: 1 1 0; min-height: 112px`.
- Duck on video: diagnosis only, no code change this batch.
- Video stutter: diagnosis only, no code change this batch.
- Loop buttons: add `.mixer-lane-buttons .icon-btn.play-active` to the selector list at App.css:76 (one rule, one selector added); lane Loop buttons already carry `aria-pressed` and `play-active`.
