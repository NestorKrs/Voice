# Mixer video layout and drag parity (read-only diagnosis)

Date: 2026-12-11. Version 0.2.270-beta (package.json:4, CHANGELOG.md:3). Read-only: no `src/**`, `tests/**`, `package.json`, `CHANGELOG.md` or other doc was changed; this file is the only one written.

## Step 0 (evidence)

- `package.json:4` `"version": "0.2.270-beta"`; `CHANGELOG.md:3` `## 0.2.270-beta - 2026-12-11`.
- `grep -n 'VIDEO AUDIO' src/MixerPanel.jsx` -> one UI hit at 3657; the other hits (3662, 3664, 3673) are `aria-label`/`title` on the same head, not separate anchors.
- `grep -n 'mixer-lane-video' src/MixerPanel.jsx src/MixerVideo.jsx src/App.css` -> `MixerVideo.jsx:143` (class), `App.css:474-476` (rules); no hit in `MixerPanel.jsx`. The lane is rendered as `<VideoAudioLane>` at MixerPanel.jsx:3766 and its class lives in `MixerVideo.jsx`.
- No lane array exists: greps for `lanes`/`laneOrder`/`LANE_ORDER` return nothing but a local `lanes` ref at MixerPanel.jsx:224. The order is the JSX order.

## a) Label and order

- Track-head label is "VIDEO AUDIO" (two words), not "video": `MixerPanel.jsx:3657` `<span className="mixer-track-head-name">VIDEO AUDIO</span>`, inside `{videoUrl ? (` at 3655. The lane itself has no text label: `MixerVideo.jsx:143` `className={'mixer-lane mixer-lane-video' + ...}`, and its text is the file name and offset (`MixerVideo.jsx:151-152`). The only literal "Video" label is the rail tab (`VideoRail.jsx:108` `<span>Video</span>`). So "video audio" is the track-head label, not the lane name; the lane is identified by class and by the file name.
- The lane is not last. JSX lane order is VOICE (`MixerPanel.jsx:3757`), video audio (`3764-3783`, rendered only when `videoUrl`), SFX (`3785`), MUSIC (`3849-3940`). The video lane is second and disappears when no video is loaded. Track-head order is VOICE (`3638`), VIDEO AUDIO (`3657`), SFX (`3679`), MUSIC (`3707`) - also second, not last.
- The task's premise "called video only and last lane" does not hold in this tree: the head says VIDEO AUDIO, the lane is class-only, and it is second and conditional.

## b) Full width and subtitle

- Rail width: `videoRailWidth(aspect)` is `round(240 * aspect)` clamped 200..420 (`mixVideo.js:42-45`); 280 when there is no video or no aspect (`VideoRail.jsx:31`); 32 for the collapsed tab (`App.css:453`); the rail uses `--video-rail-width` (`App.css:452`); at <=900px the rail is 100% (`App.css:690`).
- Picture: frame `max-height: 240px` and video `width: 100%; max-height: 240px; object-fit: contain` (`App.css:442-443`); in the rail both `max-height: none` (`App.css:465-466`), so the picture height follows the rail width and aspect.
- Caption: one line under the picture, `{caption ? <div className="mixer-video-caption">{caption}</div> : null}` (`MixerVideo.jsx:93`), 12px muted with `margin-top: 4px` (`App.css:449`). The text is `captionAt(position)` (`MixerPanel.jsx:1912`): the voice transcript segment containing the position, prefixed "~" when estimated.
- Full width needs a full-width block, not a width change: the rail is a flex child of `.mixer-timeline` (`App.css:331`) with a fixed width (`App.css:452`) and also holds the head (name/offset/duration/Replace/Export SRT) and the audio controls (`VideoRail.jsx:124-132`). Making the rail full width would make it a full-height panel, not a picture. A full-width picture above the lanes needs its own row (`grid-column: 1 / -1` or a block above `.mixer-lanes`) that reuses `MixerVideo`, with the caption under it.
- Recommendation (smallest honest interpretation): the picture and caption are already together and the caption is already under the picture; "full width" is a layout change, not a width tweak. Keep the rail as the reference; if full width is required, add one full-width row above the lanes that renders `MixerVideo` (frame + caption) and let the rail keep only the audio controls. Do not claim the side rail can be full width.

## c) Empty space

- Under the picture: the caption line and the error line (`MixerVideo.jsx:92-93`), then blank scroll space in `.video-rail-scroll` (`App.css:464`, `flex: 1 1 auto; overflow-y: auto`); the rail head is above the scroll with name, offset, duration, Replace video and Export SRT (`VideoRail.jsx:124-132`).
- In the timeline lane there is no picture: the canvas fills the lane (`App.css:477`) and the file name and offset sit absolute at the bottom over the canvas (`App.css:478-480`). There is no "no audio" message. With audio removed, peaks are null, so the canvas is blank but the lane still shows name/offset; `removeVideoAudio` also sets `videoMuted`, which adds the lane's muted class (`App.css:476`) and updates the button, but `MixerVideo.jsx` passes neither `muted` nor `volume` to the `<video>` element (the element at 60-74 has no such prop), so the picture's actual silence/volume is a separate behavior question, not something this layout doc can claim.
- Empty video: the lane is not rendered at all (`MixerPanel.jsx:3764` conditional) and the head is not rendered (`3655`). The rail shows the collapsed 32px "Video" tab when not expanded (`VideoRail.jsx:94-110`) or the dashed drop zone "Drop video here" + "Load video" when expanded (`157-167`), with the audio offer (`161-165`) and the error line (`169`). "No video loaded." (`MixerVideo.jsx:76`) exists, but the rail only renders `MixerVideo` when `hasVideo`, so it is unreachable through the rail.
- Controls: audio (mute, volume, remove video audio) is already in the 208px track head (`MixerPanel.jsx:3655-3677`) - keep it there; the lane is waveform-only. Subtitle export is already in the rail (`VideoRail.jsx:131`, disabled with "Load a video first." when no video); there is no subtitle editor. If a full-width picture row is added, put the caption directly under the picture and keep the audio controls in the track head or the row footer; do not put playback controls under the picture. When no video: the rail collapses to the 32px tab (or shows the drop zone if expanded), the VIDEO AUDIO head and lane disappear, and VOICE/SFX/MUSIC remain, with the SFX lane now second.

## d) Drag parity

- Target: the SFX lane has `onDragEnter`/`onDragOver`/`onDragLeave`/`onDrop` and `onClick` (`MixerPanel.jsx:3785`; handlers 1489-1518; `openSfxPicker` 1178-1188). The video lane has no drag handlers and no `onClick`; only pointer drag for the offset (`MixerVideo.jsx:142-148` -> `MixerPanel.jsx:982-1005`) and double-click reset.
- Feedback: the SFX lane adds `mixer-drop-active` (`MixerPanel.jsx:3785`) -> 3px accent outline plus accent tint (`App.css:426`). The video lane has no drop class; the global `dropActive` (`1051-1068`) is applied to the MUSIC lane (`3851`), so hovering the video lane highlights MUSIC instead. The video lane's only drag feedback is grab/grabbing and `mixer-lane-dragging` while the offset is dragged (`App.css:474-475`).
- Hint: the SFX lane has the static "CLICK OR DROP FILES HERE TO ADD SOUND EFFECTS" (`3843`) and the empty-state `sfxHint` with extensions/limits (`3268`, `3841`). The video lane has no hint; the rail's empty state says "Drop video here" (`VideoRail.jsx:158`).
- Drop behavior: the SFX lane accepts multiple files, loads each as an effect, shows per-file rejections and makes one history push (`1504-1518` -> `applyEffectFiles` 1109-1145). The video lane has no handler; the drop bubbles to the panel (`3567`), which takes exactly one file: video -> `applyVideoFile` (1101), anything else -> `applyMusicFile` (1102); multi-file shows "Drop one music file at a time." (1093-1098). So audio dropped on the video lane becomes music, not an effect; a video replaces the rail picture.
- Accepts drops / same hint: the lane itself accepts no drops and shows no hint. Via the panel it accepts one file and routes it to the rail or music, with no lane feedback and no hint. Today it does not match the SFX lane.

Root cause: the video lane was built as a waveform-only readout with pointer offset dragging, while the SFX lane was built as the file-drop target with its own handlers, highlight and hint; the panel-level drop was written later for the rail/music and catches the video lane's bubbled drops.

Failure layer: (a) wiring - the lane-specific drop handlers and hint are not attached to the video lane; the only drop path is the panel's.

Smallest fix: add the same four drop handlers and `onClick` to the video lane, the `mixer-drop-active` class and a hint, and make the drop route one video to the rail (replace) and one audio to the music offer, stopping the panel handler. That gives parity in mechanism and feedback with the video lane's own destination, not the SFX lane's effect list.

## e) Toggle

- No full-width toggle exists. The only toggle is `railExpanded`, which collapses/expands the rail for loading (`MixerPanel.jsx:131`, `3966-3967` -> `VideoRail.jsx:94/113`). `showFullView` (`3067-3068`) is timeline zoom-to-fit, wired to the ruler and voice lane double-click (`3748`, `3757`). There is no button, class or CSS for a full-width video layout; the rail width is derived from the video aspect (`mixVideo.js:42-45`), not user-toggleable.

## Owner must check live

The rail width and the caption on a real loaded video; full-width behavior if the owner tries it; drop/highlight on the video lane vs the SFX lane; whether a full-width toggle exists in the current build. These are not provable in the sandbox (no browser, no DOM, no compiled .jsx/.css).