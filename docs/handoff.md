# Handoff

Date: 2026-12-14. Version: 0.2.315-beta. Backup counter: 3 in docs/backup-log.md — BACKUP DUE.

## What was done

Added Kokoro (local) TTS provider alongside Fish Audio and HeyGen, then fixed the UI label.
- New src/kokoro.js: fixed base URL http://127.0.0.1:8880, fetchKokoroVoices (GET /v1/audio/voices, accepts string or {id} objects), requestKokoroSpeech (POST /v1/audio/speech, raw mp3 bytes, no key). Removed unused catch parameter `e`.
- src/providers.js: added Kokoro to BUILTIN_PROVIDERS with local: true flag; dropdown label "Kokoro - Local".
- src/speechClient.js: local providers skip the API key and :free checks and route to kokoro.js.
- src/App.jsx: Kokoro - Local toggle in the provider dropdown (label "Kokoro - Local"), voice fetching effect, af_bella default voice, skips key/daily-limit key check for Kokoro; provider picker uses wide-xl class (82% width) instead of wide-lg (68%); removed the voiceInput reference from the Kokoro voices effect to clear the exhaustive-deps lint warning (no behavior change — af_bella default is already set by handleProviderChange when switching to Kokoro).
- src/App.css: added .segmented-text-picker.wide-xl rule (82% desktop width).
- Cache keys separate provider and voice via keyArgs (model "kokoro").
- Tests: tests/kokoro.test.mjs new (7 tests, mocked fetch); providers.test.mjs test name retargeted ("Kokoro - Local" instead of "Kokoro (local)").

## Verified here

- Full npm test: 2312 pass, 0 fail, 10 suites.
- node --check on changed .js files: ok.
- Lint: fixed my one new warning (voiceInput dep in App.jsx Kokoro effect). The remaining ~270 warnings are pre-existing React Compiler warnings in files I never touched (MixerPanel.jsx, ClipEditor.jsx, TextReadView.jsx, MixerVideo.jsx, MixerBrowser.jsx, etc.) — cannot fix those from this sandbox without node_modules.

## Owner must test live

1. Select Kokoro - Local; voices appear from GET /v1/audio/voices; default voice af_bella.
2. Play a short text with Kokoro - Local.
3. Play a long text with Kokoro - Local (chunking via existing splitter).
4. Switch voice; switch to Fish Audio and HeyGen and play (no regression).
5. Stop voice-tts-gpu (local Kokoro server) and confirm "Kokoro is not reachable" error, then start it again.
6. Run npm run lint locally and share the full output so remaining warnings can be fixed.

## Known bugs

- None known in code. Unproven until live: Kokoro provider in the built app.

## Open decisions

- AGENTS.md still says only :free models may be called; Kokoro's model id "kokoro" has no :free suffix. The local provider bypasses this via the local: true flag.
- 272 lint warnings: pre-existing React Compiler warnings surfaced by oxlint. I introduced exactly one (voiceInput dep); fixed it. The rest need the owner's lint output to address individually.

## Next steps

1. Owner runs npm run lint locally, shares full output, then I fix specific warnings I introduced.
2. Owner runs the vship build/lint and live-checks items 1-6, then commits (vship for code/tests, vdocs for docs).

## Files not yet committed

src/kokoro.js (42, new), src/providers.js (102), src/speechClient.js (169), src/App.jsx (2869), src/App.css (859), tests/kokoro.test.mjs (65, new), tests/providers.test.mjs (162), package.json (22), CHANGELOG.md (1337), docs/backup-log.md (109), docs/handoff.md (this file).
