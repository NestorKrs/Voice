# Handoff — Mixer audio library (fix + bottom sheet)

Status: 0.2.358-beta, 2574/0 after final npm test (10 suites). Counter 1. No scheduler, wiring, speech, player, mix engine, clip-play, cut/trim/fade/loop/duck/export or pointer/zoom logic touched.

## What was done
- Root cause fixed in AudioLibrary.jsx: `onDuration` spread dropped the FileSystemFileHandle, so the live entry had no file/handle and play/add silently did nothing. Added a module-level `withDuration` that preserves `handle`, a `previewIdRef` for synchronous toggle state, and a `lookupEntry` that reads the latest entries, so play/stop/add work without a re-render. Row double-click previews; add buttons no longer hide until hover.
- F shortcut: a capture-phase document keydown in MixerPanel toggles the library, stops propagation, skips modified keys and other text inputs, but still toggles when the library filter has focus (so F can close it). The catalog entry `mixer-audio-library` (F) and the README line were added; plain F was free (Ctrl+F stays search-focus).
- Drawer redesigned as a centered bottom sheet: `mixer-panel-shell` wrapper, `mixer-library-layer` inset 0 with pointer-events none, `.audio-library` bottom 0 / left 50% / width min(420px,92%) / max-height min(320px,60%) / 6px radius / app colors / shadow, transform translate(-50%,100%) closed and translate(-50%,0) open, visibility hidden when closed. The parent holds it mounted 240ms after close so it slides out, then unmounts (no background scan while closed). Focus returns to the filter on open and the toggle on close.
- App.css: removed the old right/bottom 12px, radius-lg, pop-shadow and the dead `.mixer-panel.lib-dragging` rule; `.lib-actions` always visible (no opacity 0 / hover reveal); duration no longer hides on hover.

## Verified
- npm test: 2574 pass, 0 fail, 10 suites (~24 s), including the new tests/audioLibraryDrawerInteraction.test.mjs (5) and retargeted placement assertions in audioLibraryDrawerSource, audioLibraryDockSource, mixerFolderBesideSource.
- Browser (playwright + installed Chromium, built /tmp/dist-check, mocked showDirectoryPicker and /speech*, generated WAVs): at 1600x900 F opens the drawer, focuses audio-library-filter, drawer 420x156 with bottom 809 == panel bottom 809; play single click increments plays and shows is-previewing/Stop preview, second click stops (plays stays 1); double-click a second row plays (plays 2, is-previewing); Add as sound effect runs and shows status "Load a voice first." plus log "Mixer effect rejected: Load a voice first."; F close moves the drawer below the panel (transform y ~120, bottom 930 > panelBottom 809) and unmounts after 240ms; reopen via F or the folder icon shows is-open and bottom == panel bottom. At 1366x768 the drawer is 420 wide, bottom 677 == panel bottom 677, above the player bar (top 689). No page errors. The raw both-viewport measurement is /root/outbox/review/voice-0.2.358-audio-library/measure.out (1054 lines) from measure.cjs, which measures 1600x900 and 1366x768 with element heights, scrollHeight vs clientHeight vs innerHeight, and the drawer ancestor chain; key numbers: 1600 drawer 420x123 bottom 809 == panel 809, scrollHeight 121 == clientHeight 121; 1366 drawer 420x123 bottom 677 == panel 677, panel scrollHeight 576 vs clientHeight 564. CLOSED mounted false and PAGEERRORS [] at both.

## Not verified — owner must test live
- Add as SFX/Music with a voice actually loaded (the probe had no voice, so the app correctly rejected with "Load a voice first."); the add handler runs and reports that reason, but the successful add path was not exercised with a voice.
- Real OS folder pick / real file handles and real audio output (the probe injects showDirectoryPicker and generated WAVs); real drag/drop untouched.
- Build/live via the owner's vship (the sandbox build to /tmp/dist-check succeeded; the owner's build and live browser are the final gate).

## Known gaps
- Real audio output and real OS drag are UNPROVEN by design (browser harness uses generated WAV bytes and an injected picker).
- F no longer types the letter "f" while the library filter has focus (deliberate, so F can close the drawer); F still types in other text inputs.

## Open decisions
- None.

## Batch 20261221-3 (audio library fix + shortcut)
- Single task: DONE (this task). No sub-tasks.

## Previous batches
- 20261221-2 (0.2.357-beta, drawer redesign) and 20261221-1 (0.2.355-beta) remain as recorded.

- No git in the sandbox (.git is not synced); the owner commits from his machine. Nothing outside /workspace/voice was written except the /tmp probes and the review packet under /root/outbox/review/.