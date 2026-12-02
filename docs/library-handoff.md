# Tag library handoff

Goal: a top-bar "Tag library" button opens a panel to hear a pre-recorded sample of every delivery tag, per voice, and insert a tag into the text. Samples are static audio, so playing them makes NO speech request and never touches the Requests counter.

## Decisions

- Static inputs live in `public/library/` (not in git): `manifest.json` and `<voiceId>/<slug>.mp3`, served at the library root.
- The library root is computed by `libraryRoot({ baseUrl, origin, override })` in `libraryModel.js`:
  - Default (no override): `new URL("../library/", origin + baseUrl)` → `http://localhost:5180/library/` in dev (baseUrl "/"), `https://example.com/voice/library/` in build (baseUrl "/voice/app/").
  - Override: a path starting with "/" (resolved against origin) or an absolute http(s) URL; trailing slash added; rejects credentials, non-http(s) schemes, and http on https origin ("Mixed content: use https.").
- `libraryRoot()` is the single source of truth; both `loadManifest(root)` and `sampleUrl(root, ...)` take this root. No other string "library/" concatenation exists in src.
- `manifest.json` category is a category ID from `TAG_CATEGORIES` (e.g. "emotion"), never the display label.
- `src/libraryModel.js` is pure (parseManifest, voicesFor, tagsFor, sampleUrl, formatInsert, normalizeLibraryPrefs, libraryRoot, resolveVoiceId, rowState). `src/libraryClient.js` is the only network code: one fetch of `<root>manifest.json`, no key, no headers, no credentials, cached per page load.
- `resolveVoiceId(manifest, prefs)` returns prefs.voiceId when it is a voice in the manifest visible under prefs.gender; otherwise the first visible voice's id; otherwise "" only when no voices for that gender. The panel stores the resolved id in state on load and whenever the gender filter changes.
- `rowState({ tag, voiceId, root, playing, reading })` returns { playDisabled, playReason, insertDisabled, insertReason }. Play is disabled ONLY when voiceId is empty ("Choose a voice.") or tag has no file for voiceId ("No sample for this voice."). Play is NEVER disabled by reading, another sample playing, or Requests counter. Insert is disabled while reading ("Stop playback to edit the text."). Insert does NOT depend on files.
- `normalizeLibraryPrefs` never throws and never discards valid voiceId/gender/category because root is invalid; invalid root is dropped alone.
- `src/LibraryPanel.jsx` owns ONE shared `Audio` element (no `crossOrigin`); Insert reuses the slash-menu insert path (`insertSlashItem`) at the last caret and the same teal flash. Prefs persist in localStorage key `voice.library` including optional `root`.
- Footer shows "Samples: <root>" with Change button; Change reveals text input + Save + Reset (clears override). Invalid input shows exact reason in footer.
- Panel shows one-line state under toolbar when something blocks playback at panel level: manifest loading ("Loading samples..."), manifest failed (its reason), no voices after gender filter ("No voices match this filter.").
- Exact failure messages (panel and status bar):
  - Manifest HTTP error: "Samples not found (HTTP <status>) at <root>manifest.json."
  - Fetch failure: "Could not reach <root>. If the library is on another domain, that server must allow this page (CORS)."
  - Play failure: "Sample failed to play (<MediaError message or code>) from <url>."
- Success path: when `audio.play()` resolves, nothing is logged beyond the existing "Library sample: <slug> / <voice id>" line.
- The panel follows the shortcuts-panel pattern; the Library button stays visible on phones (samples work there).

## Manifest shape

`{ version: 1, provider, generated, voices: [{ id, label, gender, clips }], tags: [{ id, category, tag, sentence, note?, files: { [voiceId]: "<voiceId>/<slug>.mp3" }, durationMs: { [voiceId]: n } }] }`. Tags are in sample order.

## How the owner builds the library

```
node tools/library/build-manifest.mjs --src ~/Work/Voice-library/zips --samples ~/Work/Voice-library/samples.txt --voices ~/Work/Voice-library/voices.json --notes ~/Work/Voice-library/notes.json --out ~/Work/Voice-library/out
```
Then copy `out/` into `public/library/` (manifest.json plus the per-voice folders).

## Task log

- 2.94a DONE 0.2.162-beta: new libraryModel, libraryClient, LibraryPanel; top-bar button; App.jsx/App.css wiring; tests.
- 2.94b DONE 0.2.163-beta: fixed library root (was missing "library/" in sample URLs); added configurable override in footer; exact failure messages; libraryRoot single source of truth; updated tests.
- 2.94d DONE 0.2.164-beta: fixed Play buttons grayed out (empty voiceId default); added resolveVoiceId, rowState; panel-level blocking messages; reading never disables Play; tests cover all cases.

## Known gaps

- Samples are untested live in Brave until the owner copies the library into public/library (2.94a).
- The manifest is fetched once per page load; a rebuild needs a reload.
- Cross-origin library override requires CORS headers on the remote server.

## Verified

- All 1094 tests pass (npm test).
- node --check passes on all changed .js and .mjs files.
- Duplicate check passes.
- Handler length proof: handleReadSelection (58), insertSlashAt (43), handleStart (96) unchanged.
- Wiring proof: resolveVoiceId and rowState defined in libraryModel.js, used by LibraryPanel.jsx.

## Version when written

0.2.164-beta (2026-12-02)

## Owner must test live

- Open the Library: the voice select shows a voice and every Play is enabled.
- Switch voice and gender: Play stays enabled where a sample exists.
- A tag without a file for the chosen voice is disabled with its reason as the tooltip.
- Play plays, a second Play switches samples, Requests does not change.
- While the app is reading, Play works and Insert is disabled with its reason.
- With the voice.library key cleared, reload: everything still works.