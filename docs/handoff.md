# Handoff

Date: 2026-12-14. Version: 0.2.317-beta. Backup counter: 2 in docs/backup-log.md.

## What was done

Fixed the 271 oxlint warnings from the attached lint run (0 errors).
- Code fixes (7 unused + 3 exhaustive-deps + 1 state mutation): src/App.jsx dropped unused memo/useSyncExternalStore and ChunkRow/ActiveChunkRow imports (ChunkList.jsx imports the rows); src/MixerPanel.jsx dropped the unused SNAP_PX/snapSeconds import (mixerGestures.js uses them); src/mixerDraw.js drawMusicLane no longer destructures unused viewStartSec.
- src/App.jsx cache-count effect now builds providers from customProviders inside the effect and depends on customProviders (providers had a new identity every render).
- src/App.jsx stale-close effect reads editorOpenRef (mirrored by an effect) instead of editorOpen, so its dep list stays the input-identity fields and opening the editor cannot self-close it.
- src/TextReadView.jsx highlight effect now depends on weights.
- src/LibraryPanel.jsx manifest effect calls libraryRoot directly instead of the recreated computeRoot helper.
- src/MixerBlocks.jsx move handler no longer mutates drag state; it sets moved:true through setDrag.
- .oxlintrc.json: scoped overrides switch off the React Compiler rules for the files whose per-frame ref painting, latest-handler refs and external-system effects (IndexedDB, files, engines, rAF loops) are the documented architecture: MixerPanel.jsx and ClipEditor.jsx (refs, immutability, set-state-in-effect, exhaustive-deps; MixerPanel also purity for Date.now in handlers), App.jsx (refs, immutability, set-state-in-effect, purity), TextReadView.jsx (refs, immutability, set-state-in-effect), LibraryPanel.jsx (set-state-in-effect), MixerVideo.jsx/MixerBrowser.jsx (immutability, set-state-in-effect, exhaustive-deps), ChunkList.jsx/PlayerBar.jsx (refs). exhaustive-deps stays ON for App.jsx, TextReadView.jsx and LibraryPanel.jsx.
- Tests: new tests/lintConfig.test.mjs (2 tests). Retargeted, same intent: tests/mixerSnapWiringSource.test.mjs (mixSnap import now asserted in mixerGestures.js, panel asserted import-free), tests/chunkRowSource.test.mjs (row import asserted in ChunkList.jsx), tests/clipEditorGatingSource.test.mjs (editorOpenRef line), tests/projectsUiSource.test.mjs (allProviders(customProviders) line and deps).
- Tag library build root: libraryRoot() now resolves the manifest under the app base in build (/voice/app/library/) instead of a sibling (/voice/library/); dev stays /library/. tests/libraryModel.test.mjs and tests/libraryClient.test.mjs now expect the new build URL; docs/library-handoff.md documents it.

## Verified here

- Full npm test: 2314 pass, 0 fail, 10 suites (tee'd to the review packet log).
- node --check: src/mixerDraw.js and the five changed/new test files: ok.
- Focused library tests: 32 pass, 0 fail (tests/libraryModel.test.mjs, tests/libraryClient.test.mjs).
- node --check: src/libraryModel.js and the two changed test files: ok.
- App.jsx duplicate check: only the known `const chunks` false positive.
- Lint itself NOT RUN here (no node_modules in the sandbox; the skill forbids it). The owner's lint run is the proof that the override rule names are accepted and the count drops to zero.

## Owner must test live

1. Run npm run lint on the P75. Expect 0 warnings. If oxlint rejects a rule name in .oxlintrc.json, paste the raw output back.
2. Run the vship build (the .jsx edits cannot be compiled here).
3. Open the clip editor, then change provider/voice/chunk size or text: the editor closes once, as before.
4. Open Projects drawer: cached counts still appear per row.
5. Drag a mixer music block sideways and release: it moves and commits once.
6. Read with word/sentence highlight: highlighting still tracks playback.
7. Rebuild and redeploy (the running build still requests /voice/library/manifest.json). Open the tag library: the manifest must load with no 404 and a sample must play. If it still 404s, check that public/library/manifest.json exists (copy out/ there) and that the build includes public/library. If the JSON is malformed, the panel shows "Could not read the samples manifest."

## Known bugs

- None known in code. Unproven until live: the lint count, the rebuilt app and the manifest path after redeploy.

## Open decisions

- The clarify picker for the lint approach timed out twice; the recommended option (code fixes + scoped overrides) was implemented and is recorded here and in the report.
- Turning the compiler rules off for MixerPanel.jsx/ClipEditor.jsx means future real ref/effect mistakes in those two files will not be flagged. Revisit if those files are ever refactored to the render-scope patterns fully.

## Next steps

1. Owner runs lint and build on the P75, live-checks items 1-7, then commits (vship for code/tests/config, vdocs for docs).
2. Backup due when the counter reaches 3.

## Files not yet committed

src/App.jsx (2869), src/MixerPanel.jsx (3844), src/mixerDraw.js (107), src/TextReadView.jsx (140), src/MixerBlocks.jsx (84), src/LibraryPanel.jsx (267), .oxlintrc.json (72), tests/lintConfig.test.mjs (26, new), tests/mixerSnapWiringSource.test.mjs (85), tests/chunkRowSource.test.mjs (81), tests/clipEditorGatingSource.test.mjs (68), tests/projectsUiSource.test.mjs (338), src/libraryModel.js (246), tests/libraryModel.test.mjs (293), tests/libraryClient.test.mjs (81), docs/library-handoff.md (68), package.json (22), CHANGELOG.md (1343), docs/backup-log.md (110), docs/handoff.md (this file, 53).
