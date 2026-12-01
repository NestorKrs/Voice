# Projects handoff

Version when written: 0.2.159-beta (2026-12-01).

## Goal
Pure, local-only project history for Voice: stable id and title, at most 15 records with eviction, and a Settings drawer card that recalls a project without re-requesting cached audio.

## Decisions
- `projectId` is FNV-1a 32-bit over `cleanText(text)` (the same normalisation as chunking), padded to 8 lowercase hex chars, then `-` and `clean.length.toString(36)`.
- `projectTitle` splits clean text on whitespace, takes the first 8 words, joins with single spaces and caps at 60 characters (59 characters plus `…`).
- `makeRecord.chars` is `text.length` of the stored original text, matching `computeStats`; id and title use cleaned text. `now` is injected and `makeRecord` never calls `Date`.
- Provider and voice are stored as strings (empty for non-strings); a non-positive-integer `chunkSize` is stored as 0.
- `upsertRecord(list, record, forcedId)` has an optional third parameter used only by the collision test to force the same id with a different text. Collision ids get `-2`, then `-3`, and so on.
- A replacement keeps the old `savedAt` and takes the new provider, voice, chunkSize, lastUsedAt, title and chars. Eviction returns `{ id, title }` objects, oldest first.
- Sorting is `lastUsedAt` descending with stable ties; `touchRecord` returns the same array for an unknown id.
- `normalizeList` keeps only records with string id/title/text/provider/voice and finite numeric chars/savedAt/lastUsedAt/chunkSize, then truncates to 15.
- `formatDate` uses local `Date` getters with zero padding; non-finite, out-of-range or non-number input gives `-`.
- Row meta uses `providerLabel(getProvider(providers, record.provider))` and `record.voice || 'default voice'`, joined with middle dots after the local date and `record.chars` count.
- `audio cached n/N` counts derived-key hits, with the clean-text key as a fallback for chunks with pauses; unknown shows `checking...`, an error shows the caught message verbatim. The scheduler derives pauses locally and checks the raw key before speaking (scheduler.js:82-101).
- Recall's prompt used `total - hit`; an unknown count showed `Cached audio unknown.`, a zero count showed `All audio is cached.` (removed in 2.83a: Recall is one press, no prompt).
- `Forget all` with an empty list is disabled with the visible reason `No saved projects to forget.`; the card uses the drawer's `btn-primary` / `btn-secondary` / `btn-danger` family only.
- Recall and Forget are one press. Recall first saves the current text with `saveCurrentProject()` (skipped when the text is empty), then runs the existing recall with `resetForNewText()`; the audio cache is never cleared. There is no confirm except `Forget all`.
- `newProject()` saves the current text, calls the existing `resetForNewText()`, empties the text and saves the empty text, then notices `New project started. The previous one is in Settings > Projects.` and logs `New project`. It reuses `recallWorkBlocked` for its disabled reason, with new-project wording.
- Clear and Load now call resetForNewText and save the current text first when it is not empty; Load does this inside reader.onload before setting the new text. Both stop the voice, cancel the scheduler job, reset player state, and clear chunk notes. Neither clears the audio cache (Drop still does).
- The Cache card is gone: the size shows once as a dim line `Audio cache: <size>` in the Projects card footer, above a 50/50 `display:grid; grid-template-columns:1fr 1fr; gap:8px` row of exactly two `btn-danger` buttons, `Forget all` and `Clear cache`. `Forget all` keeps its `No saved projects to forget.` disabled reason; `Clear cache` keeps `handleClearCache` and its behaviour.
- `Forget all`'s confirm renders in the note line's slot below the button row, replacing the note while pending, so the buttons never move.
- The card's last line is exactly `Stored in this browser only.`
- Fullscreen Play is a sibling of the fullscreen exit button (`{textFullscreen ? <button/> : null}`), `position: fixed`, 48px, `transition: none; animation: none`, so the `.playerbar` transition cannot slide it.
- Left/Right seek 5 s, Shift 10 s, general layout only, same guards as Space plus "a focused range input keeps its native arrows"; the target comes from the pure `nudgeTarget(position, total, deltaSeconds)` in `src/seekNudge.js` and uses the seek bar's `playerEngineRef.current.seek()` path. A clamped nudge logs the reason.

## Task log
- 2.80b — new pure `src/projectHistory.js`, `tests/projectHistory.test.mjs` and this handoff — DONE — 0.2.140-beta. Not imported by the app; the test import is the wiring proof.
- 2.80c — new `src/projectStore.js` and `tests/projectStore.test.mjs` — DONE — 0.2.141-beta. Separate IndexedDB store; App.jsx untouched, not wired until 2.80d.
- 2.80d — `src/App.jsx` saves on Start Reading, lazy store ref, `projectList`/`refreshProjectList`, plus `tests/projectsWiringSource.test.mjs` — DONE — 0.2.142-beta. No UI, cache, scheduler or settings changes.
- 2.80e — Projects card in the Settings drawer, lazy cached counts, inline confirm for Recall/Forget/Forget all, `resetForNewText`, plus `tests/projectsUiSource.test.mjs` — DONE — 0.2.144-beta. One old import assertion in `tests/projectsWiringSource.test.mjs` updated for the wider import. No cache clear, marker-store change or clip-editor change.
- 2.80f — `newProject()`, a Text panel + icon and a Projects card button, Clear saves the current text first, six appended source tests — DONE — 0.2.145-beta. `resetForNewText` and the shortcuts panel untouched; no CSS rule needed (existing `.icon-btn` and `.project-btn` styles reused).
- 2.83a — Projects card cleanup: one New project button (the Text panel icon-row copy removed), one-press Recall (saves the current text first) and Forget, no confirm except Forget all, the saved-projects note moved inside the card, drawer button states for every card button, and no transition on the fullscreen Play button — DONE — 0.2.152-beta.
- 2.83b — Fullscreen Play moved out of `.playerbar` to a sibling of the exit button (the real slide cause), Cache merged into the Projects card footer as a 50/50 `Forget all` / `Clear cache` row with the note `Stored in this browser only.`, and Left/Right seek 5 s (Shift 10 s) via the new pure `src/seekNudge.js` — DONE — 0.2.153-beta.
- 2.89c — Load file and Clear text now call resetForNewText: handleLoadFile saves current text first (in reader.onload), then resetForNewText(), then sets new text; handleClearText saves first, then resetForNewText(), then empties text; resetForNewText adds lastRunChunksRef.current = null. Both stop the voice, cancel the scheduler job, reset player state, and clear chunk notes; neither clears the audio cache. Tests in tests/resetPathsSource.test.mjs and updated tests/projectsWiringSource.test.mjs — DONE — 0.2.159-beta.

## Known gaps
- `chars` uses raw text length while the id uses cleaned length; no rule said which, so both are recorded here.
- The `-2` collision suffix is reached only through the test hook, not a found FNV collision.
- `saveCurrentProject` puts the `makeRecord` result; the collision id from `upsertRecord` is not persisted to the store.
- The store caps rows on `put` by `lastUsedAt`; on mount the list is empty until the first save opens the store.
- Real IndexedDB, DOM and audio are still untested here; the card is proved by source scans, not by a running browser.
- `resetForNewText` adds `setChunkNotes({})`: no existing handler reset that state, so this is new behavior.
- `getProvider` falls back to the first provider for an unknown id; the row detects that by id comparison and shows the first provider's label alongside `provider not available`.
- The 2.80f task text said the + icon is 18px while the neighbouring icon-row buttons are 16px; 2.83a removed that icon-row button, so the mismatch is gone with it.

## Verified
- `npm test`: 1001 pass, 0 fail (2026-12-01, 0.2.159-beta). Full raw run in the task report.
- `node --check` on `tests/projectsUiSource.test.mjs`, `tests/projectsWiringSource.test.mjs`, `tests/resetPathsSource.test.mjs`, `tests/seekNudge.test.mjs` and `src/seekNudge.js`: no output, exit 0.
- Dup check prints only the two known false positives (`const chunks`, `const commit`).
- 30 source-scan tests in `tests/projectsUiSource.test.mjs` plus 7 new tests in `tests/resetPathsSource.test.mjs` and 1 updated assertion in `tests/projectsWiringSource.test.mjs`; `tests/seekNudge.test.mjs` adds 6 pure tests; `tests/shortcuts.test.mjs` still passes with the two new items.
- Wiring proof: `resetForNewText` defined at src/App.jsx:1951; called at 982 (handleClearText), 1042 (handleLoadFile), 2006 (recallProject), 2063 (newProject); `nudgeTarget` defined in `src/seekNudge.js` and imported/used once in `src/App.jsx`; fullscreen Play button renders next to exit button above `<footer className="playerbar">`; `grep -n "Saved projects keep"` exits 1 and `grep -n 'row-label">Cache ('` exits 1.
- `docs/handoff.md` is stale (names 0.2.140-beta while package.json is 0.2.159-beta); reported, not edited.

## Owner must test live
1. The card lists projects after a Start Reading, newest first, with local date, characters, provider label and voice.
2. `audio cached n/N` matches reality and drops to 0 after the card's Clear cache button.
3. Recall with an intact cache starts with zero requests (the Requests counter stays unchanged) and Start Reading plays from the cache; recall after a cache clear warns about the request count.
4. Recall is blocked while playing and while the clip editor is open, with the visible reason under the row; one press recalls with no confirm, and the current text is saved first (Esc and an outside click still cancel the Forget all confirm).
5. The lookahead and daily limit stay as they were; Forget keeps audio; markers reappear in the clip editor for a fully cached recalled project.
6. Phone layout: rows wrap, buttons keep the 44px tap target, nothing overflows at 360px; the drawer does not lag with 15 projects.
7. Press Start Reading with a text, then check in DevTools Application that `voice-projects` holds one record. Press Start Reading again with the same text; the count stays 1. Empty text or no key saves nothing. The status bar shows `Saved project: n characters`.
8. The New project button (top-right of the card head, one only) saves the current text and leaves the editor empty; the old text is in Projects and recallable with zero requests. Clear also saves. The button is disabled with the exact reason in its title while playing and while the editor is open, and it never moves. The fullscreen Play button appears and disappears with no slide, exactly like the fullscreen exit button. The Requests counter never changes during recall or New project.
9. Left/Right seek 5 s while a chunk is playing or paused, Shift+Arrow seeks 10 s, and a range input focused keeps its native arrow; no request is made and the Requests counter stays unchanged. The status bar logs `Seek +5 s` (or the clamp reason).
