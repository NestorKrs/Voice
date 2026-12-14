# Tag library handoff

Goal: a top-bar "Tag library" button opens a panel to hear a pre-recorded sample of every delivery tag, per voice, and insert a tag into the text. Samples are static audio, so playing them makes NO speech request and never touches the Requests counter.

## Decisions

- Static inputs live in `public/library/` (not in git): `manifest.json` and `<voiceId>/<slug>.mp3`, served at the library root.
- The library root is computed by `libraryRoot({ baseUrl, origin, override })` in `libraryModel.js`: default `new URL("library/", origin + baseUrl)`; override is a path starting with "/" (resolved against origin) or an absolute http(s) URL; trailing slash added; rejects credentials, non-http(s) schemes, and http on an https origin. `libraryRoot()` is the single source of truth; `loadManifest(root)` and `sampleUrl(root, ...)` both take it.
- `manifest.json` category is a category ID from `TAG_CATEGORIES` (e.g. "emotion"), never the display label. The panel maps each id to a short tab label (Emotion, Delivery, Sounds, Scenes, Tone) and falls back to the `TAG_CATEGORIES` label for an id without a short name.
- `src/libraryModel.js` is pure (parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState, withLibraryRoot). `src/libraryClient.js` is the only network code: one fetch of `<root>manifest.json`, no key, no headers, no credentials, cached by full root URL.
- `withLibraryRoot(raw, root)` returns the JSON string for `voice.library`: voiceId, gender and category are kept (invalid values become defaults), the root is replaced, and a null/empty root removes it. It never throws on a corrupt raw value, so a Settings read-modify-write cannot lose the panel's prefs.
- `resolveVoiceId(manifest, prefs)` returns prefs.voiceId when visible under prefs.gender, else the first visible voice id, else "" only when no voices for that gender.
- `rowState({ tag, voiceId, root, playing, reading })` returns { playDisabled, playReason, insertDisabled, insertReason }. Play is disabled ONLY when voiceId is empty ("Choose a voice.") or the tag has no file for voiceId ("No sample for this voice."); Play is NEVER disabled by reading or another sample playing. Insert is disabled only while reading ("Stop playback to edit the text.").
- `normalizeLibraryPrefs` never throws and never drops a valid voiceId/gender/category because root is invalid.
- `src/LibraryPanel.jsx` owns ONE shared `Audio` element (no `crossOrigin`); Insert reuses the slash-menu path (`insertSlashItem`) at the caret with the teal flash. It receives `rootOverride` from App and persists voiceId/gender/category (with the root kept) in localStorage key `voice.library`.
- **Layout (2.94f, 2.94g):** the library renders inline inside the Reader while `library-open`; Text panel two thirds, Reader one third (desktop only, swapped-order variant mirrors it, phone block untouched). Head unchanged. Row A: the All/Male/Female filter on the left, then the voice select on the right (`justify-content: space-between`); the select does not grow (`flex: 0 1 45%`, `min-width: 0`, ellipsis), so it stays shorter and leaves a gap after the tabs; one `nowrap` line, gap 8. Row B: the category filter. Both rows are the same `TabRow` component and carry the slash menu's `slash-tabs` class; the slash tab rules are extended in place with `.slash-tabs.library-tabs` selectors, so there is one rule set and no new colours, paddings, borders or radii; each tab is a button with role="tab" and aria-selected. Row B wraps when narrow, no overflow scroll, no fixed height. Row C: the search input (`find-input library-search`, width 100%) directly above the list. The list is unchanged and is the only scroller. No footer.
- **Samples location (2.94f, trimmed in 2.94g):** a last Settings card, after Projects and before the sticky Save footer. It shows only the "Tag library" label row, one text input with placeholder `Default: <default root>` and Save/Reset in the drawer button family; Reset is disabled with the title "Already using the default location." while no override is stored. Save validates with `libraryRoot` and shows its reason. App owns `libraryRootOverride` (initialised from `normalizeLibraryPrefs` of `voice.library`) and passes it as `rootOverride`; the manifest effect reruns when it changes.
- Panel-level state (below the list): loading ("Loading samples..."), manifest failure (its reason), no voices after the gender filter ("No voices match this filter."), sample failures.
- Exact failure messages: manifest HTTP "Samples not found (HTTP <status>) at <root>manifest.json."; fetch "Could not reach <root>. If the library is on another domain, that server must allow this page (CORS)."; play "Sample failed to play (<MediaError message or code>) from <url>."

## Manifest shape

`{ version: 1, provider, generated, voices: [{ id, label, gender, clips }], tags: [{ id, category, tag, sentence, note?, files: { [voiceId]: "<voiceId>/<slug>.mp3" }, durationMs: { [voiceId]: n } }] }`. Tags are in sample order.

## How the owner builds the library

```
node tools/library/build-manifest.mjs --src ~/Work/Voice-library/zips --samples ~/Work/Voice-library/samples.txt --voices ~/Work/Voice-library/voices.json --notes ~/Work/Voice-library/notes.json --out ~/Work/Voice-library/out
```
Then copy `out/` into `public/library/` (manifest.json plus the per-voice folders). Dev serves it at `/library/manifest.json`; a build serves it under the app base at `/voice/app/library/manifest.json`.

## Task log

- 2.94a DONE 0.2.162-beta: new libraryModel, libraryClient, LibraryPanel; top-bar button; App.jsx/App.css wiring; tests.
- 2.94b DONE 0.2.163-beta: fixed library root; configurable override; exact failure messages; libraryRoot single source of truth; tests.
- 2.94d DONE 0.2.164-beta: fixed Play buttons grayed out (resolveVoiceId, rowState); panel-level blocking messages; tests.
- 2.94c DONE 0.2.165-beta: moved library into the Reader section (inline, library-open width override, no fixed positioning/click-away).
- 2.94e DONE 0.2.166-beta: layout polish — two-thirds width, right-aligned Close, two-row text-tab toolbar, whole-row play target, folder-icon footer; tests/libraryLayoutSource.test.mjs.
- 2.94f DONE 0.2.167-beta: shared TabRow (gender + category) reusing the slash tab rules; select + gender on one line, wrapped category row, full-width search, no footer; samples location moved to a last Settings card with withLibraryRoot read-modify-write; tests.
- 2.94g DONE 0.2.168-beta: Row A swapped (gender tabs left, shorter non-growing select right); Settings Tag library card trimmed to the label, the input and Save/Reset; tests.
- 2.94h DONE 0.2.317-beta: fixed the built library root to be under the app base (/voice/app/library/) instead of the sibling /voice/library/; dev stays /library/.

## Known gaps

- Samples are untested live in Brave until the owner copies the library into public/library.
- The manifest cache is per root URL for one page load; a rebuilt manifest at the same root still needs a reload.
- The build path fix needs a new build and deploy; the running build still requests /voice/library/ until redeployed.
- Cross-origin library override requires CORS headers on the remote server.
- Save with an empty input stores the default root as an explicit override instead of removing it; use Reset to return to the default.

## Verified

- All 1122 tests pass (npm test); the new withLibraryRoot, two-root cache and layout/source tests included.
- node --check passes on the changed .js and .mjs files; .jsx/.css cannot be compiled here, so the owner's vship build is the real check.
- Duplicate const check: only the known false positives (chunks, commit).
- Handler length proof: handleReadSelection, insertSlashAt, handleStart, handleClearText and handleSaveSettings keep the same start-relative length (58, 43, 96, 17, 29) before and after.
- Wiring proof: withLibraryRoot defined in libraryModel.js and used by App's Save/Reset and the panel's persist effect; libraryRootOverride defined in App, passed as rootOverride, read by the panel's root effect.

## Version when written

0.2.317-beta (2026-12-14)

## Owner must test live

1. Library open: All/Male/Female on the left and the voice select on the right; the select is shorter with a gap after the tabs; categories look exactly like the slash menu tabs; Search tags full width right above the list; nothing clipped or overlapping; no footer.
2. Settings, last card "Tag library": only the label, the input and Save/Reset; Save a bad value shows the exact reason; Save a valid value reloads the samples; Reset is disabled with its title while on the default; Reset restores it.
3. After changing the location, the voice, gender and category the panel remembers are still there.
4. Rows, Insert, sample playback, Close and the Text panel width unchanged. Slash menu, clip editor, shortcuts panel unchanged. vship prints Found 0 warnings.
