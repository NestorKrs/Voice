# Handoff

Date: 2026-12-29 | Version: 0.2.392-beta | Backup counter: 1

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
- Push the Mixer mix to Blender (0.2.392): a Push to Blender icon sits next to Download in the Mixer head and sends the same rendered mix as a WAV named "mix", with no save dialog; the download and the push share one render helper, so voice, sound effects, music, fades, ducking, gains and the active range produce identical bytes, and the download keeps its own format (wav or mp3) and filename.
- 0.2.392 review cycle: a review FIX asked for the four test retargets to be reverted and for step 1 pre-edit evidence; the revert-compare gave 2701 pass / 4 fail with the old tests, the owner chose to keep the retargets, and the follow-up re-review returned PASS with no blocking items or scope violations.

## Change summary
- Version: 0.2.391-beta -> 0.2.392-beta (one PATCH bump, a Mixer head button and the shared export helper).
- Files: src/MixerPanel.jsx, tests/editorHeadSource.test.mjs, tests/mixerPerTrackDuckSource.test.mjs, tests/mixerRangeSource.test.mjs, tests/mixerSfxExportSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Verified here
- Build: vite build clean, 157 modules (0.2.392 build).
- Focused source test tests/mixerExportSource.test.mjs: 6 pass, 0 fail.
- Full npm test: 2705 pass, 0 fail, 11 suites (final run after bookkeeping and the four retargets, re-run before this wrap-up).
- Wiring proof: PushButton is imported and rendered in MixerPanel.jsx next to Download; getMixWav is defined and passed as getClip; renderMixAudio and mixVideoInput are each defined and used by both onDownloadMix and getMixWav; App.jsx passes onLog={logEvent} to MixerPanel, so the push writes to the status bar log.
- Review: t_977aac28 PASS (no blocking items, no scope violations); t_142cf73d done; t_9b46cea8 done with the FIX that the owner's choice resolved.

## What the owner must test live
- The owner's live app on the P75 at 1920x1080 and 390x844: click Push to Blender in the Mixer head with a local Blender listening on 127.0.0.1:5181 and check the status bar log "Sent to Blender" and the Blender side; check the disabled state and title with no voice loaded and while a download is running.
- The Download button must still produce the same file as before (same name, format and bytes) and the new button must produce the same WAV with the "mix" name.
- Real speech or audio: the browser run mocked the OpenRouter speech route with a generated WAV.

## Known bugs
- None new.

## Open decisions
- None. The four test retargets were kept after the owner chose "Keep the four retargets: suite green and step 2 met (recommended)"; that choice is recorded in the review packet.

## Next steps in order
- Owner commits the 0.2.392 code: vship "Push the Mixer mix to Blender" (src, the four test files, package.json, CHANGELOG.md, docs/backup-log.md) then vdocs "Mixer push handoff refresh" (docs/handoff.md).
- Owner tests the Mixer push live with Blender on 127.0.0.1:5181 and confirms Download still writes the same file.
- Then EOD: wrap-up and any final commit.

## Files not yet committed
- src/MixerPanel.jsx, tests/editorHeadSource.test.mjs, tests/mixerPerTrackDuckSource.test.mjs, tests/mixerRangeSource.test.mjs, tests/mixerSfxExportSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md. None committed by this session; the owner commits from the P75.