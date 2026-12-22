# Parts and lanes diagnosis — voice 0.2.362-beta

Read-only. Raw grep and code; UNPROVEN where the code does not prove it.

## a) Where the Part buttons are, and what their state means

Script: `ChunkStrip` in segments mode, `App.jsx:2689`, fed by `buildStrip`
(`src/chunkStrip.js:19-36`) from `stripStatuses` (`App.jsx:2394-2400`, chunk
status from `schedState.chunks`), active from `activeRowIndex(playerState)`
(`App.jsx:2399`, `src/playerCore.js:117-121`). Labels come from `labelFor` /
`labelMode` (`src/chunkStrip.js:38-48`): "Part N" for 1-10, the bare number for
11-40, empty above 40. Group state (`chunkStrip.js:9-17`): failed if any failed,
playing if the player is in the group, generating if any generating, queued ->
partial, all played -> played, else ready. The Script strip has no disabled
state and no per-part button: one button can stand for up to 60 chunks.

Clip editor: `ChunkStrip` options mode, `ClipEditor.jsx:1581`, options from
`scopeButtonParts` (`src/scopeParts.js:4-18`) passed by `App.jsx:2339` and
`App.jsx:2741`. States: ready = chunk status `ready` (`src/followPlayback.js:1-3`),
disabled otherwise, active = `scopeValue`. A "Whole text (joined)" option is
prepended when every chunk is ready (`src/editorScopes.js:9-20`).

Mixer: `ChunkStrip` options mode, `MixerPanel.jsx:3562`, options `mixerVoiceOptions`
(`App.jsx:2340-2344`) = the same `scopeParts` plus "Clips (n)" and pushed voices,
so pushed voices/clips are always enabled and have no ready flag.

Why they look enabled or dim without matching what is generated: the Script strip
never disables and its state is per group of up to 60 chunks with "playing" taken
from the playhead, not from generation, so a generating or failed chunk can sit
inside a button labelled "Part 3"; the label is blank for >40 chunks. The Clip
editor and Mixer do disable a part when it is not `ready`, but their row is a
different component with different classes and no generating/failed/active states,
so the same part looks clickable in one view and dead in another. "Ready" in the
options means only `status === 'ready'`; that is the cache being present for the
current text/provider/voice, which the app proves by generating that key.

Smallest fix: one component (`src/PartStrip.jsx`) fed by a pure state function in
`src/scopeParts.js`, used by the Script (`App.jsx:2689`), Clip editor
(`ClipEditor.jsx:1581`) and Mixer (`MixerPanel.jsx:3562`), with CSS states in
`src/App.css`; Script keeps the stop/resume control on its busy part.

## b) Clip editor info line "Part 6 of 1"

`ClipEditor.jsx:1593` prints `audio.indexes[nowIndex] + 1` over
`audio.offsets.length`. The numerator is the global chunk number (6), the
denominator is the number of parts actually loaded (1 when one part is selected),
not the total. `concatMono` sets `offsets[i]` per part (`src/clipEditorAudio.js:11-21`),
so `offsets.length` equals the loaded parts, not the text's parts.

Smallest fix: pass the total part count from `App.jsx` (ready run for a joined
scope, `chunks.length` for a single-part scope) into `ClipEditor` and print that
instead of `audio.offsets.length` (2 lines in `ClipEditor.jsx`, 1 prop in
`App.jsx`).

## c) Sentence cut "Cut 0 of 1 sentences" on a part with many sentences

`ClipEditor.jsx:1173-1221` loops over `audio.offsets`, takes
`spokenTexts[indexes[position]]` (the full chunk text, not truncated),
`sentenceRanges(text)` and `cutsAtSentences`; `matchedTotal` counts only sentence
ends that landed in a real pause (`src/sentenceCuts.js:26-29`). The message at
`ClipEditor.jsx:1212` is `Cut 0 of <matchedTotal> sentences`, so "1" is one
boundary with a pause that produced no added cut (already a marker, too close, or
outside), not one sentence. The full text is already received; the count is the
lie, and boundaries without a pause are invisible.

Smallest fix: count every sentence end (`sentenceEnds.length` per part, sum into
`totalSentences`) and report cuts against that total, with no-pause boundaries in
the skipped count; `ClipEditor.jsx:1212-1220` (3 lines).

## d) Mixer SFX rows cut off, music clip short

SFX: `.mixer-sfx-block` height 66 (`src/App.css:509`) but the row step is
`SFX_ROW_HEIGHT = 70` (`src/MixerPanel.jsx:61`) with rows at 0 and 70
(`getSfxRowTop`, `:63`), so two rows need 140px; `.mixer-lanes` rows are
`minmax(123.2px, 1fr)` with 16px gaps (`App.css:463`), so a lane can be 123.2px
and the second row is clipped by `.mixer-lane` overflow (`App.css:469`).
`.mixer-sfx-content` is 100% of the lane (`App.css:508`).

Music: `.mixer-lane-music` is a flex column with a 22px `.mixer-fade-strip`
(`App.css:474`), a flex-1 `.mixer-wave-box` (`App.css:475`) and a caption after
the wave (`MixerPanel.jsx:3841-3844`), so the canvas never fills the lane; the
file name and length are in that bottom caption, not on the clip.

Smallest fix: one lane height variable in `App.css`, SFX rows at half the lane
(`SFX_ROW_HEIGHT` from the variable, `MixerPanel.jsx:61-63`), and music drawn as
one clip filling the lane with name/length/handles inside, no strips
(`App.css:473-475`, `MixerPanel.jsx:3713-3845`).

UNPROVEN: the exact rendered heights in the owner's browser (no browser run here);
the 123.2px floor is a CSS value, not a measurement.