# Hygiene audit (batch 20261213-13 Task 3)

Read-only audit at 0.2.306-beta (after Task 2), 2026-12-14; section G re-checked at 0.2.307-beta (current) the same day. No code changed by this task.

## Baseline
Full unfiltered `npm test` after Task 2 (this audit changed no code): 2299 pass, 0 fail, 10 suites.

## A) src modules imported by no other src file
Raw (node script, exact `from './x.js'` match): `studioTabs.js testsOnly=true`; `main.jsx testsOnly=false`.
- src/studioTabs.js — P3, deliberate leftover: imported only by tests/studioTabs.test.mjs; two source tests forbid the app import (tests/editorMixerSwitchSource.test.mjs:87-88 `panel.includes("from './studioTabs.js'")` must be false; tests/studioTabsSource.test.mjs:61-62 same for App). Smallest fix: none unless the owner retires the module and its tests together. Test that catches a regression: those two source tests.
- src/main.jsx — not a finding: app entry point, loaded by index.html, never imported.
- Expected leftovers timeMap, phoneView, clipTime: files do not exist (ls: No such file). mixSfxRender.js is live: src/mixExport.js:4 `import { renderSfxBus } from './mixSfxRender.js'`.

## B) Exports never imported (src or tests), modules changed since 0.2.293
Raw script output: empty — every export of mixerDraw, clipDraw, mixerGestures, progressStore, videoSizing, mixSfx, mixSfxPlan, mixRange, mixArrange is imported somewhere in src or tests (mixerGestures now also exports createFadeDrag, imported at src/MixerPanel.jsx:39 and called at :2500). No finding.

## C) Lint warnings
UNPROVEN: docs/handoff.md names no lint-warning count (`grep -n lint docs/handoff.md` has no count line). Lint not run here (owner's vship run is the proof).

## D) Duplicate blocks >=8 lines at >=3 sites (App/MixerPanel/ClipEditor)
Raw script output (node script in /tmp, since deleted):
```
DUP-BLOCKS >=8 lines at >=3 sites:
--- 4 sites starting at src/App.jsx:2414 src/App.jsx:2432 src/App.jsx:2452 src/App.jsx:2471
    } catch (e) {
      const m = e && e.message ? e.message : 'error';
      setNotice(m);
```
- src/App.jsx:2414,2432,2452,2471 — P3: the same 8-line catch block (setNotice/setJobError/logEvent) ends four download handlers. Smallest fix: one `reportDownloadError(e)` helper next to the handlers, four call sites. Test that would catch it: a source scan asserting the helper is defined once and called 4 times (shape of tests/resetPathsSource.test.mjs).

## E) Largest functions/components (brace-count from declaration lines; nested-decl spans are upper bounds)
```
108 src/App.jsx:1943-2050 handleDownloadJoined      70 src/MixerPanel.jsx:1540-1609 onSfxBlockUp
2784 src/App.jsx:389-3172 App (whole component)     64 src/MixerPanel.jsx:247-310 measure
102 src/App.jsx:232-333 TextReadView                59 src/MixerPanel.jsx:1787-1845 onMixerKeyDown
96 src/App.jsx:836-931 handleStart                  58 src/MixerPanel.jsx:771-828 onDownloadMix
68 src/App.jsx:1874-1941 handleDownloadZip          81 src/MixerPanel.jsx:851-931 loadVoiceInto
64 src/App.jsx:2058-2121 handleReadSelection        78 src/MixerPanel.jsx:3365-3442 applySavedMix
1599 src/ClipEditor.jsx:26-1624 ClipEditor (whole)  45 src/ClipEditor.jsx:1174-1220 applySentenceCuts
3910 src/MixerPanel.jsx:62-3971 MixerPanel (whole)  64 src/ClipEditor.jsx:943-1006 onPointerMove
```
Component totals are file-minus-imports. ClipEditor goToStart/isTyping/onKey spans overlap (nested declarations) — UNPROVEN as separate sizes. P3 planning info only; no fix proposed here.

## F) Assertions that cannot fail, tests changed in the last three batches
Checked tests/progressStore.test.mjs, tests/resetPathsSource.test.mjs, tests/mixerGestures.test.mjs, tests/chunkRowSource.test.mjs, tests/mixerBarControlSource.test.mjs, tests/projectsUiSource.test.mjs: `grep "|| true"` — no hits; no `assert.ok(true)` or placeholder tests. Hits for `, true)` are real equality assertions (e.g. mixerGestures.test.mjs:323 moved flag). No finding.

## G) CHANGELOG range 0.2.280..0.2.307 (current)
Raw (node check): `entries 280..306: 27 missing: none dups: none strictly newest-first: true` at 0.2.306-beta; re-check at 0.2.307-beta: `entries 280..307: 28 missing: none dups: none strictly newest-first: true`. Total ## entries 407, oldest 0.1.0-alpha; line 1 is the single `# Changelog`. PASS, no finding.

## H) Docs naming a version older than package.json by more than 5 patches (<0.2.301-beta)
Dated records (history by name/date, no action): audit-20261201.md (0.2.158), audit-20261213.md (0.2.293), batch-20261213.md (0.2.280), mixer-*-diagnosis.md (0.2.206-0.2.289), studio-ui-diagnosis.md (0.2.264), switch-video-local-diagnosis.md (0.2.254), text-editor-diagnosis.md (0.2.270).
Live-looking stale docs — P2 docs/codebase-map.md (max 0.2.218): still the code map, but its App.jsx line numbers drift (handoff says re-grep). Fix: refresh or stamp historical. Test: none (docs).

P3 docs/mixer-plan.md (0.2.290), docs/refactor-plan.md (0.2.293, known stale names drawSfx/waveformDraw.js), docs/chunk-rows-plan.md (0.2.184, historical), docs/clip-editor-handoff.md (max 0.2.292), docs/directives-handoff.md (0.2.161), docs/library-handoff.md (0.2.168), docs/projects-handoff.md (0.2.159), docs/mixer-sfx-plan.md (0.2.227), docs/mixer-handoff.md (0.2.293): superseded by code reading; only the two handoffs carry a "Version when written" that its own task rule maintains.

## Proposal
1. Extract the App download catch block (section D) into one helper — one reason: four copies drift independently. Files: src/App.jsx + one source test.
2. Stamp or refresh docs/codebase-map.md — one reason: it is still cited as the map while naming 0.2.218. File: docs/codebase-map.md only.
3. Simplify the redundant ternary preserved in Task 1 (`value === (snap.edge === 'in' ? snap.fadeSec0 : snap.fadeSec0)`, src/mixerGestures.js onFadeHandleMove) to `value === snap.fadeSec0` — one reason: the dead branch reads as a bug. Files: src/mixerGestures.js + tests/mixerGestures.test.mjs.
Speed measurement (SFX redraws): add a temporary counter increment at the top of drawSfxLane in src/mixerDraw.js, expose it on window, owner plays 30s with several SFX clips and reads the count per second (and again while dragging a clip); that count, before any fix, is the measurement. Remove the counter with the fix it justifies.
