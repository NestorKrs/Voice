# Handoff

Date: 2026-12-29 | Version: 0.2.391-beta | Backup counter: 3

## What was done
- Settings panel redesign: flat layout with no row boxes or nested boxes around a setting; the "SETTINGS" title removed so the tab row is first; the four tabs share the content width equally.
- Reading: Font weight and Font leading show label left + value right on one line, with a full-width slider below; Highlight has its label above one joined full-width segmented control (None, Words, Sentences); Spell check has its label left and switch right.
- Audio: Chunk size and Lookahead each have the label left and a small number field (~96px) right; Download format has its label above a joined full-width control.
- Projects: one full-width "New project" button; flat project list with a 1px divider between rows; title on one line with ellipsis and full title in a tooltip; characters line; date and time line with n/N cached; disabled reason on its own line; Recall and trash icon below; cache size, Forget all, Clear cache and browser note follow a divider.
- Setup: three groups separated by 1px dividers; API key label + field + Save and Clear side by side; Daily limit label + joined full-width control + small dim help text below; Tag library label + field + Save and Reset side by side.
- Save settings stays the only solid teal button, shown on Audio and Setup only, with the same side padding as the content.
- Layout fits all views (Reader, Clip editor, Mixer); the drawer ends above the bottom player bar and above the Mixer audio-library bar; Tag library and Models unchanged; works at 1920x1080 and 390x844 with the gear reachable.
- Faults fixed: nothing in Settings passes the panel content width; the panel no longer covers the right end of the bottom bar.
- Push current part to Blender: the Download menu gained a fourth item that sends the ready chunk's cached audio (pauses included) as WAV to the local Blender bridge, named from the chunk text, with the exact Current part disabled title/reason strings (0.2.389/0.2.390).
- Push to Blender on each Clip editor clip (0.2.391): a push icon after each per-clip Download sends that clip's faded audio as WAV to the local Blender bridge, named from the clip name, with the same disabled rule and title as Download; the clip row grid gains its 28px column and four source-scan grid assertions were retargeted.

## Change summary
- Version: 0.2.390-beta -> 0.2.391-beta (one PATCH bump, a new row control and grid column).
- Files: src/blender/PushButton.jsx (new), src/ClipEditor.jsx, src/App.jsx, src/App.css, tests/clipEditorSource.test.mjs, tests/clipListSlideSource.test.mjs, tests/clipRowLookSource.test.mjs, tests/narrowClipListSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/clip-editor-handoff.md.

## Verified here
- Build: vite build clean, 157 modules, 532ms.
- Full npm test: 2705 pass, 0 fail, 11 suites (exit 0).
- Browser: Chromium at 1920x1080, 1600x900 and 1366x768; the clip row is 44px high, the new Push to Blender button is enabled, sits after Download and before the Mixer push, 40px from each, with the title Push to Blender; the row grid has 11 tracks.
- Wiring proof: PushButton is imported and rendered in ClipEditor.jsx; getClipWav is defined and used by the button; App.jsx passes onLog={logEvent}.

## Not verified here
- The owner's live app on the P75 at 1920x1080 and 390x844: click Push with a local Blender listening on 127.0.0.1:5181 and check the status bar log "Sent to Blender" and the Blender side.
- Real speech or audio: the browser run mocked the OpenRouter speech route with a generated WAV.

## Known bugs
- None new.

## Open decisions
- None.

## Next steps in order
- Owner reviews the live app, tests the per-clip push with Blender running, then commits with vship "Push to Blender on each clip editor clip".

## Files not yet committed
- src/blender/PushButton.jsx, src/ClipEditor.jsx, src/App.jsx, src/App.css, tests/clipEditorSource.test.mjs, tests/clipListSlideSource.test.mjs, tests/clipRowLookSource.test.mjs, tests/narrowClipListSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/clip-editor-handoff.md