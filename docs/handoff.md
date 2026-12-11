# Handoff

Version: 0.2.276-beta (2026-12-11). Backup counter: 12 in docs/backup-log.md — BACKUP DUE (threshold 3). Owner makes the tar.zst backup on the P75.

## State

- 0.2.276-beta: The Mixer/Clip editor switcher is rendered once in the top bar, centered on the Voice title/model/settings row. It keeps the existing tab handlers and disabled reasons. The Reader panel head now keeps only its title, Text toggle, source/download portal and Close actions.
- 0.2.275-beta: Mixer layout repair; video rail, timer placement and shared lane/head heights are in docs/mixer-handoff.md.
- 0.2.274-beta: Clip editor bottom player bar matches Mixer.

## Verified here

- `npm test`: pending final run after bookkeeping.
- Focused source checks: 22 pass, 0 fail for studioTabsSource and editorMixerSwitchSource.
- Not tested here: no .jsx/.css compile or browser run in the sandbox. The owner's vship build is the real check.

## Owner live check (Brave)

1. Open Mixer or Clip editor: the switcher is centered in the top bar on the same row as Voice, the model selector and Settings.
2. Switch between Mixer and Clip editor and confirm the existing disabled reasons, panel actions and Close button still work.
3. At phone width, confirm the switcher remains hidden as before and the top bar layout still wraps correctly.

## Files not yet committed

src/App.jsx, src/App.css, tests/studioTabsSource.test.mjs, tests/editorMixerSwitchSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md.

## Next steps

Owner: run vship build, perform the three live checks above, then commit. Backup due (counter 12).

## Task log (latest)

- 20261211 Mixer/Clip editor switcher moved to centered top bar DONE 0.2.276-beta
- 20261211 Mixer layout repair DONE 0.2.275-beta 2099/0
- 20261211 Clip editor bottom player bar identical to Mixer DONE 0.2.274-beta 2099/0
