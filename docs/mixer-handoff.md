# Mixer handoff

## Goal
Put music under one generated voice chunk locally, with zero extra speech requests, and preview the mix before export.

## What exists
- src/MixerPanel.jsx: the panel inside the Reader (mixer-open), voice source select, music file load, per-track wave, controls row, Duck/Loop/Fade/Offset, live preview transport and readout.
- src/mixPlan.js, src/mixEngine.js, src/mixLoad.js, src/mixDuck.js: pure plan, live graph, music decode guards, duck envelope.
- src/mixCore.js and src/mixExport.js: mixdown and export, not wired into the app yet.
- App.jsx: mixerOpen state, openMixer/closeMixer, loadMixerVoice with the 600 s cap, Mixer button in the Editor card, full-width layout and the player-bar lock.

## Decisions
- The Mixer replaces the Reader body; one Close in the Reader head.
- The Mixer spans the full width: the Text panel and the column handles are hidden by CSS, the saved widths are untouched.
- The bottom player bar, Space and Left/Right are locked while it is open.
- Ruler, waves and playhead share one positioned box and one percent conversion.
- The Mixer makes no speech request and never touches the counter.

## Not verified
- Build, lint, browser rendering, real audio, all geometry. The source-scan tests prove the markup and CSS text only.

## Next steps
1. Fix the two P2 findings in docs/mixer-bugs.md.
2. Wire src/mixExport.js to a Mixer export button.
3. Live-test the list in docs/handoff.md.

## Open decisions
- Voice cap 600 s versus the editor's 900 s.
- MP3 export for the Mixer.
- Saving mixer settings.
- The Mixer on phones.
- Keep or remove the tools/mixer-*.mjs dev scripts.