# Voice

Personal, single-user, browser-only text-to-speech reader. The owner pastes or loads very long text and it reads it aloud, chunk by chunk, using free OpenRouter text-to-speech models.

Models: Fish Audio S2.1 Pro Free (fish-audio/s2.1-pro-free:free), Fish Audio S3 Pro Free (fish-audio/s3-pro:free) and HeyGen Voice Turbo Free (heygen/heygen-voice-1-turbo:free), switchable in Settings. Only models whose ID ends in :free can be called (enforced in src/providers.js).

Status: Beta. The current version is in package.json and the history in CHANGELOG.md.

Features:
- Chunked reading with the next chunks made ahead.
- Audio cache in the browser (IndexedDB), so a chunk is never requested twice.
- Player with play, pause, stop, previous, next, seek, speed and volume.
- The playing chunk is highlighted (word or sentence, switchable in Settings); the highlight follows the real pauses in the audio, found by decoding the chunk and aligning its punctuation breaks to those pauses, and falls back to the old estimate when that fails.
- Select any text and a speaker icon reads just that selection aloud (cached like a chunk).
- A daily request limit setting (50 or 1000).
- A font weight slider (100-800) using the variable font.
- Draggable and resizable panels.
- A phone layout under 768px: stacked panels, wrapping bars, larger tap targets.
- A status bar with an event log.
- Loads .txt and .md files (drag and drop, or the Load button) as plain text.
- Download: each ready chunk, all ready chunks as one ZIP, or the whole text as one joined audio file (MP3 or WAV, chosen in Settings).
- Find in text with Previous/Next.
- Font leading slider and spell check toggle.
- Highlight mode (words, sentences or none).
- Provider switch between Fish Audio and HeyGen.
- Phone layout (the selection speaker icon is hidden on phones).
- Clip editor (desktop only): cut one generated audio (a chunk or the whole text) into separate clips at exact sample positions, with a zoomable waveform, a moving playhead, an M-key and scissors cut tool, snap to the quietest nearby spot (hold Shift), undo/redo, saved cut markers per audio, editable clip names, per-clip and ZIP download, and a cut list CSV. No extra speech requests are used.
- Delivery tags and pauses: type / in the Text box or the find box to insert a delivery tag such as [slowly] (the tested list is in src/deliveryTags.js) or a pause marker <break time="1.2s"/>. Tags are sent to the voice model; a pause marker is removed from the request and the app adds the silence itself, so a pause costs no extra request.
- Pause audio is stored as WAV, so the audio cache is bigger for texts with pauses.
- Tag library: hear a recorded sample of a delivery tag and insert it at the caret; samples are static files, so playing them makes no speech request.
- Projects: save the current text and settings, then Recall or Forget a stored project; New project saves the text and resets the session.
- Shortcuts panel in the top bar (keyboard button or ?) lists the shortcuts verified against the code.
- Per-clip fades in the clip editor, with a live ms label, and the same fades in every download.
- Fish voice dropdown with a Random option and a Custom ID box; the reader header shows the chosen voice name.
- Arrow Left/Right nudge the selected cut 1 ms (Shift 10 ms) in the clip editor.
- Three built-in provider buttons in Settings: Fish 2.1, Fish 3 and HeyGen.

Run: npm install, then npm run dev, then open http://127.0.0.1:5180/. Tests: npm test.
Web build: npm run build makes dist/, built for the path /voice/app/ (set in vite.config.js).

Key: The OpenRouter API key is typed into Settings and stays in this browser's localStorage. It is never written to a file.

Privacy: The pasted text is sent to OpenRouter and to the selected provider (Fish Audio or HeyGen) to make the speech.

Limits: OpenRouter free models allow 50 requests per UTC day (1000 if the account has bought $10 of credits in total) and 20 per minute, shared with all free models. Every attempt counts, including failed ones.
About 100,000 characters (50 pages) fit in one free 50-request day at the default 2000-character chunk size; the chunk size maximum is 5000 and the app enforces no per-request character limit.
The clip editor decodes audio in memory: editing the whole text at once is limited to 15 minutes; choose a single chunk for longer texts.

Plan: docs/plan.md (original, partly outdated). Rules for coding agents: AGENTS.md.
