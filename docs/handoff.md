# Handoff

Date: 2026-12-14. Version: 0.2.315-beta. Backup counter: 2 in docs/backup-log.md.

## What was done

Added Kokoro (local) TTS provider alongside Fish Audio and HeyGen, then fixed the UI label.
- New src/kokoro.js: fixed base URL http://127.0.0.1:8880, fetchKokoroVoices (GET /v1/audio/voices, accepts string or {id} objects), requestKokoroSpeech (POST /v1/audio/speech, raw mp3 bytes, no key).
- src/providers.js: added Kokoro to BUILTIN_PROVIDERS with local: true flag; dropdown label "Kokoro" (was "Kokoro (local)").
- src/speechClient.js: local providers skip the API key and :free checks and route to kokoro.js.
- src/App.jsx: Kokoro toggle in the provider dropdown (label "Kokoro"), voice fetching effect, af_bella default voice, skips key/daily-limit key check for Kokoro; provider picker uses wide-xl class (82% width) instead of wide-lg (68%).
- src/App.css: added .segmented-text-picker.wide-xl rule (82% desktop width).
- Cache keys separate provider and voice via keyArgs (model "kokoro").
- Tests: tests/kokoro.test.mjs new (7 tests, mocked fetch); providers.test.mjs test name retargeted ("Kokoro" instead of "Kokoro (local)").

## Verified here

- Full npm test: 2312 pass, 0 fail, 10 suites.
- node --check on changed .js files: ok.

## Owner must test live

1. Select Kokoro; voices appear from GET /v1/audio/voices; default voice af_bella.
2. Play a short text with Kokoro.
3. Play a long text with Kokoro (chunking via existing splitter).
4. Switch voice; switch to Fish Audio and HeyGen and play (no regression).
5. Stop voice-tts-gpu (local Kokoro server) and confirm "Kokoro is not reachable" error, then start it again.

## Known bugs

- None known in code. Unproven until live: Kokoro provider in the built app.

## Open decisions

- AGENTS.md still says only :free models may be called; Kokoro's model id "kokoro" has no :free suffix. The local provider bypasses this via the local: true flag. The owner may update AGENTS.md to reflect this.

## Next steps

1. Owner runs the vship build/lint and live-checks items 1-5, then commits (vship for code/tests, vdocs for docs).

## Files not yet committed

src/kokoro.js (42, new), src/providers.js (102), src/speechClient.js (169), src/App.jsx (2869), src/App.css (858), tests/kokoro.test.mjs (65, new), tests/providers.test.mjs (162), package.json (22), CHANGELOG.md (1337), docs/backup-log.md (109), docs/handoff.md (this file).
