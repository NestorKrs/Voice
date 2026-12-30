## 0.2.402-beta - 2026-12-30
- Clip editor per-clip push to Blender shows only the Blender icon (no send arrow), and the Clip editor top bar order is Download, SRT, Push all to Blender with the button looks unchanged

## 0.2.401-beta - 2026-12-30
- Mixer head order is Download, SRT, push mix, push tracks, and every Blender push button (Mixer push mix, Push tracks, Clip editor Push all and the per-clip push) shows the Blender mark first and its action icon second with no visible text, keeping title and aria-label as hover hints; Download keeps its text

## 0.2.400-beta - 2026-12-30
- Mixer head: Push to Blender shows the send icon then the Blender logo, and Push tracks shows the list-lines icon then the Blender logo before its visible label; Push tracks keeps its label and has no aria-label, and the Clip editor per-clip push stays one icon

## 0.2.399-beta - 2026-12-30
- Mixer batch adds: a repeated file in one multi-file add reuses the first decoded item's source id and audio instead of decoding it again, so the batch is decoded and counted once; the batch preparation is a pure module with a regression test for [sameFile, sameFile]
- Mixer head: Push to Blender shows the send icon then the Blender logo, and Push tracks shows the list-lines icon then the Blender logo before its label; the Clip editor per-clip push stays one icon, and the <=480px Mixer head gaps close so the four buttons fit the panel

## 0.2.398-beta - 2026-12-30
- Mixer adds: every audio-library or lane-drop file is placed with placeClip across tracks 1-4, one file at a time against the clips added just before it (a dropped lane is tried first, then the others), so a clip never blocks the next and all four full to the end shows "All 4 tracks are full to the end of the voice."; a file already decoded keeps its source id and buffer, so reusing it counts one audio and decodes once, and the 900 s message names the total and says to remove a file

## 0.2.397-beta - 2026-12-30
- Mixer tracks: the Mixer now has four tracks (1-4) for new clips, drag and drops and the audio library; a loaded mix keeps its saved tracks and clips, and lanes 5-6 show, play, export and push only while a clip is on them, with nothing new addable to them

## 0.2.396-beta - 2026-12-30
- Push tracks: sends one Blender clip per Mixer lane (voice plus lanes 1-6) instead of grouped voice/effects/music, so lane 4 music and every clip on a lane are included; muted and empty lanes are skipped and each file is that lane alone

## 0.2.395-beta - 2026-12-30
- Push tracks: the Mixer head gains a Push tracks button next to Push to Blender that sends voice-only, effects-only (tracks 2-3) and music-only (track 1) WAVs to the local Blender bridge as three separate clips, reusing the same render/export math as Download and the single Push, skipping a group with no clips and passing the first Blender frame to the rest

## 0.2.394-beta - 2026-12-29
- Sentence marks for Blender: a new src/blender/sentenceMarks.js splits the WAV into sentences, finds real pauses and returns each start time with a short label, and the Blender push sends them as a marks query parameter so Blender can place clips at sentence starts

## 0.2.393-beta - 2026-12-29
- Push all clips to Blender: a Push all button next to Download in the Clip editor head sends the selected clips in order to the local Blender bridge and stops at the first failure; the Blender bridge accepts extra query parameters

## 0.2.392-beta - 2026-12-29
- Push the Mixer mix to Blender: a Push to Blender icon next to Download in the Mixer head sends the same rendered mix (voice, sound effects, music, fades, ducking, gains, active range) as a WAV named "mix", with no save dialog; the download and its export path are shared so the bytes match the Download output

## 0.2.391-beta - 2026-12-29
- Push to Blender on every Clip editor clip: a push icon after each per-clip Download sends that clip's faded audio as WAV to the local Blender bridge, named from the clip name; the row grid gains its 28px column and the old source-scan grid assertions were retargeted

## 0.2.390-beta - 2026-12-29
- Review fix: the Push current part to Blender item now uses the exact Current part title/reason strings; docs/handoff.md reverted to its pre-review state

## 0.2.389-beta - 2026-12-29
- Push current part to Blender: the Download menu gained a "Push current part to Blender" item that sends the ready chunk's cached audio (pauses included) as WAV to the local Blender bridge, named from the chunk text

## 0.2.388-beta - 2026-12-29
- Settings panel: tabs are one 36px row of four equal columns, only the body scrolls, the footer stays pinned, controls are 36px tall, labels share one left edge, and Projects keeps a single divider

## 0.2.387-beta - 2026-12-28
- Settings panel: flat layout, no title, fits all views

## 0.2.386-beta - 2026-12-28
- Settings panel review fix: raise the settings drawer z-index from 30 to 80 so it covers the Mixer audio-library overlay (z-index 70) when both are open, while staying below the shortcuts panel (110) and fullscreen controls (102).

## 0.2.385-beta - 2026-12-28
- Settings panel: the drawer background now matches the app background, the mini-settings icon and close button are removed from the panel head, rows are more spaced out, the drawer fully covers the Mixer when both are open, and the Setup tab groups the API key and the Tag library / URL sections into cards with their buttons.
