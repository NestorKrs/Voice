# Mixer UI fix diagnosis (batch 20261213-5 Task 1)

Baseline: npm test 2196 pass, 0 fail (0.2.292-beta). Read-only greps below; line numbers are current.

## D1 Export SRT and the Mixer header
- Button markup: src/MixerPanel.jsx:4210-4218, inside `.mixer-video-dock-actions` (4208), class `video-rail-action`, label `Export SRT`.
- Handler: `onExportVideoSrt` src/MixerPanel.jsx:2111-2143; builds cues from `captionSegmentsRef` via buildMixerCues/buildMixerSrt (import :36) and saveFile; base name from videoName or 'mix'.
- Disabled: `disabled={srtReason !== ''}` (:4213), title is srtReason or 'Export the voice captions as an SRT file' (:4214). srtReason = srtUnavailableReason(Boolean(voiceInfo samples), captionSegments.length>0) (:2107-2110), so no voice audio / no spoken text disables it with that exact reason.
- Mixer header: headSlot portal src/MixerPanel.jsx:3757-3767 renders `.mixer-head-group` with the voice-source select and the Download button (:3764, no class, title from mixExportDisabledReason/range/format). Close is not in MixerPanel: App.jsx:2698 `.close-editor-btn` (onClick closeMixer when mixerOpen) sits right after the head slot span (:2693-2698) in `.studio-head-actions`. So between Download and Close = inside the portal group, after Download.

## D2 Size slider and its title
- src/MixerPanel.jsx:4202-4206: `.mixer-video-dock-size-row` contains `<span className="mixer-video-dock-size-label">Size</span>` (:4203) and the pill-slider range input (:4204-4205, min 320 max 560 step 1, value videoDockWidth, aria-label "Video size"). State declared :134 (default 420); --val computed from the same 320/560 bounds.
- CSS: src/App.css:463 `.mixer-video-dock-size-label { flex:none; font-size:11px; color:var(--muted) }`, :464 slider flex 1. The visible title is that span; the aria-label already exists on the input.

## D3 Subtitle (caption) box
- Markup: src/MixerVideo.jsx:134 `<div className="mixer-video-caption">{caption || ''}</div>`, below the frame inside `.mixer-video-block`; caption prop comes from captionCue in MixerPanel.jsx:2099, :4173.
- CSS: src/App.css:451: box-sizing border-box, -webkit-line-clamp 2, overflow hidden, padding 4px 10px, margin-top 4px, font-size clamp(9px, 3.4cqw, 22px), line-height 1.3. No height/min-height.
- Why height changes: height is content height (0, 1 or 2 clamped lines x 1.3 x font) + 8px padding, and the font itself is container-relative, so a cue appearing/disappearing reflows everything below the dock (size row, actions).

## D4 Video stage and panel sizing
- Panel width: src/MixerPanel.jsx:4156 dock inline `style={{width: videoDockWidth+'px'}}`, flex 0 0 auto (App.css:459), driven only by the 320-560 slider above.
- Picture box: src/MixerVideo.jsx:97 `.mixer-video-frame`, App.css:440 `width:100%; aspect-ratio:16/9; overflow:hidden; display:flex; align-items/justify-content:center`. The `<video>` (MixerVideo.jsx:99-113) is `width:auto; max-width:100%; height:auto; max-height:100%; object-fit:contain` (App.css:441), so portrait video is letterboxed inside a fixed 16:9 frame, never filling height-first.
- Own width/height: read on loadedmetadata (MixerVideo.jsx:111-114 passes duration, videoWidth, videoHeight to onMetadata) but MixerPanel's onMetadata (:4183-4190) accepts only `duration` and discards width/height. No videoWidth/videoHeight state exists anywhere (grep: only that pass-through). Aspect is therefore always assumed 16:9.

## D5 Every full screen button/icon in the Mixer
- Normal mode, on the video: src/MixerPanel.jsx:4197-4199 `.mixer-video-fullscreen-btn icon-btn`, aria-label/title Full screen or Exit full screen by mixerFullscreen, onClick onToggleMixerFullscreen; CSS App.css:456 absolute right 8px bottom 8px of `.mixer-video-stage` (which wraps frame+caption, so bottom-right lands over the caption corner, not the picture corner). Icon path is the expand-corners glyph.
- Full screen also renders a second one: src/MixerPanel.jsx:4224-4228 `.mixer-fullscreen-exit`, fixed by App.css:708 `top:12px; right:12px; width/height:40px; border-radius:50%`, same handler, shrink-corners icon. That is the one overlapping Close: Close (App.jsx:2698) is in the reader head at top right, and in mixer-fullscreen the topbar is hidden (App.css:695) but the reader panel/head stays (701), so the fixed 40px circle sits on the Close corner.
- Text panel's button (for the required same icon): src/App.jsx:2668, `icon-btn`, title "Fullscreen text (Ctrl+Shift+Space)", svg path `M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5` — identical glyph to the mixer video button's enter icon.
- Toggle plumbing: App.jsx:490-491 state, toggleMixerFullscreen :514-540 (requestFullscreen on appRef, refusal message), fullscreenchange effect :542-552, Esc exit effect :554-563.

## D6 Range elements and vertical positions
- Time label: src/MixerPanel.jsx:3779 `<span className="mixer-range-times">` inside `.clip-time-row` (3778) in `.mixer-chip-row` (3777), i.e. the big-timer readout row. CSS App.css:501 chip-row height var(--mixer-readout-height)=34px (:327) plus margin-bottom 20px, so the label sits ~54px above the ruler, left cell, vertically centred with the timer (App.css:389 justify-self start, 10px).
- Ruler: markup MixerPanel.jsx:3784-3792 (`.mixer-ruler-row` grid 208px 1fr; `.mixer-ruler` height var(--mixer-ruler-height)=20px, App.css:369-381). Canvas numbers: ticks bottom 6px, labels baseline deviceHeight-8 (MixerPanel.jsx:2388-2393).
- Band: `.mixer-range-band` MixerPanel.jsx:3788 inside the ruler, CSS App.css:383 top 0 bottom 0, dashed left/right borders only.
- Handles: `.mixer-range-handle-in/out` MixerPanel.jsx:3789-3790 inside the ruler; CSS App.css:390 `top:14px; bottom:0; width:8px` — a 6px tab at the ruler's bottom edge, over the tick marks but below the number baseline.
- Dashed lane lines: `.mixer-range-tint` MixerPanel.jsx:4110 in `.mixer-range-area`, App.css:382; its top/bottom inline come from measured rangeArea (:238-251: top = lanes top rel. lanes-wrap, bottom = wrap bottom to last lane bottom). So dashed lines run ruler-bottom... lanes, while label is ~54px above the ruler and handles are pinned to the ruler bottom 6px.

## D7 The thin VIDEO strip
- It is the empty-state strip: VideoStrip component src/VideoRail.jsx:13, button :82 (`button.video-strip`, vertical VIDEO), rendered MixerPanel.jsx:4148-4150 only when no videoUrl, as a flex sibling of `.mixer-rows-area` inside `.mixer-timeline-column` (align-items:stretch, App.css:331).
- Today: App.css:472 `.video-strip { flex:0 0 auto; width:32px; margin-left:6px; align-self:stretch; ... }` — stretch makes its top the column top (chip/readout row top) and its bottom the column bottom (the `.mixer-mix-row` icon row bottom, MixerPanel.jsx:4115+). Nothing measures lanes for it.
- Lane edges for comparison: voice lane is the first `.mixer-track-row` in `.mixer-lanes` (MixerPanel.jsx:3794-3815, canvas :3813); music lane element is musicLaneRef (declared :189, attached :3948) in the MUSIC track row; `.mixer-lanes` is flex column gap 16px (App.css:392). So the span voice-lane-top..music-lane-bottom = lanes top (after the 20px ruler row, :3784) to music lane bottom, excluding readout row, ruler and icon row.
