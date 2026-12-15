# Reader step 5 map (E4 extraction, fifth quick move)

Read-only, 2026-12-15, App.jsx 2811 lines (0.2.322-beta); no file changed and no code moved. Step 0 grep -rEn "TopBar|TextIconRow|ReaderHead|FindRow" src tests -> exit 1, no hits (no component of those names exists).

## Baseline
- package.json version: 0.2.322-beta (the batch expected 0.2.321-beta; the real version is 0.2.322-beta, bump from it).
- First CHANGELOG entry: "## 0.2.322-beta - 2026-12-15".
- npm test once, unfiltered: tests 2325, suites 10, pass 2325, fail 0, cancelled 0, skipped 0, todo 0. Failing names: none. Full log: /tmp/baseline-test.txt.

## M1 — the four candidates in the App return

### 1. Top bar — App.jsx 2398-2437 (40 lines)
1. First/last: `2398:      <header className="topbar">` / `2437:      </header>` (40 lines).
2. App-scope values (33): APP_VERSION, provider, handleProviderChange, switchLocked, providers, providerLabel, mixerOpen, editorOpen, libraryOpen, setLibraryOpen, playerState, handlePlayerStop, logEvent, shortcutsOpen, setShortcutsOpen, shortcutsOpenerRef, drawerOpen, setDrawerOpen, drawerOpenerRef, mixerTabRef, editorTabRef, editorScopes, zipRunning, joinedRunning, noReadyReason, closeClipEditor, openMixer, closeMixer, openClipEditor, setStudioTextOpen, usedToday, settings, services.
3. No block-level const/hook/function; the two `const opened` are inside inline click handlers.
4. ref={mixerTabRef} and ref={editorTabRef}: ref objects passed through to the buttons; no portal target.
5. Not inside a conditional; a direct child of the app div.
6. grep -rl "topbar\|studio-tabs\|req-pill" tests/ -> editorMixerSwitchSource, headerSwitchFrontPageSource, mixerFullscreenSource, mixerVideoDockSource, projectsUiSource, studioHeaderSource, studioTabsSource. No move planned; if it moved, each file's header slice would need retargeting.
7. FAILS b: 33 > 12.

### 2. Text panel icon row — App.jsx 2520-2535 (16 lines)
1. First/last: `2520:          <div className="row">` / `2535:          </div>` (16 lines).
2. App-scope values (8): handleStart, canStart, stats, plural, fileInputRef, handleClearText, setTextFullscreen, handleLoadFile.
3. No block-level const/hook/function; inline arrow handlers only.
4. `<input ref={fileInputRef}>`: a ref object passed through to the input, allowed by d's pass-through clause and counted as one value. No portal target.
5. Not inside a conditional; a direct child of the Text section.
6. grep -rl "start-text-btn\|Load file\|Clear text\|Toggle text fullscreen" tests/ -> auditLeftoversSource.test.mjs only. Assertions at lines 38-39 pin the Load/Clear strings on App.jsx; after a move they must point at the new file. The API key assertion on line 37 stays on ApiKeyCard.jsx.
7. QUALIFIES: 8 <= 12, 16 lines, no block-level declarations, pass-through ref object, not conditional.

### 3. Reader panel head — App.jsx 2545-2572 (28 lines)
1. First/last: `2545:                  <div className="panel-head studio-head">` / `2572:                  </div>` (28 lines).
2. App-scope values (17): editorOpen, libraryOpen, mixerOpen, schedState, editorScope, voiceLabel, provider, settings, closeMixer, closeClipEditor, editorOpenerRef, setLibraryOpen, setHeadSlot, onGripDragStart, onGripDragEnd, onGripKeyDown, focusIfConnected.
3. No block-level const/hook/function; inline arrow handlers only.
4. ref={setHeadSlot}: a ref callback wired into the span, not a pass-through object; fails d. No portal target.
5. Not inside a conditional.
6. grep -rl "studio-head\|reader-head-slot\|Move the Reader panel" tests/ -> clipEditorSource, editorMixerSwitchSource, libraryLayoutSource, mixerHeadGroupSource, mixerHeadSource, mixerLabelHeadSource, studioHeaderSource, studioTabsSource. No move planned.
7. FAILS d (setHeadSlot ref callback); also b (17 > 12).

### 4. Find row with slash menu — App.jsx 2456-2515 (60 lines)
1. First/last: `2456:          <div className="find-row">` / `2515:          </div>` (60 lines).
2. App-scope values (19): findInputRef, findQuery, reading, handleFindChange, handleFindKeyDown, matches, findIndex, handleFindPrev, handleFindNext, handleFindClear, slash, slashIndex, slashCategory, handleSlashEntry, slashFromText, slashFiltering, slashGroups, slashGridItems, slashEntriesList.
3. No block-level const/hook/function; inline arrow handlers only.
4. ref={findInputRef}: a ref object passed through to the input, allowed by d's pass-through clause. No portal target.
5. Not inside a conditional.
6. grep -rl "find-row\|find-input\|slash-menu" tests/ -> libraryLayoutSource, libraryReaderSource, mixerKeysSource, projectsUiSource, slashMenuSource. No move planned.
7. FAILS b: 19 > 12.

## M2 — verdicts
| # | Candidate | a | b | c | d | e | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Top bar | pass | FAIL 33>12 | pass | pass (pass-through refs) | pass | FAILS b |
| 2 | Text icon row | pass | pass 7 | pass | pass (pass-through ref object) | pass | QUALIFIES |
| 3 | Reader head | pass | FAIL 17>12 | pass | FAIL ref callback | pass | FAILS d (and b) |
| 4 | Find row | pass | FAIL 19>12 | pass | pass (pass-through ref object) | pass | FAILS b |

## Choice
A: Text panel icon row -> new file src/TextIconRow.jsx, one named export `TextIconRow`, props in first-appearance order: handleStart, canStart, stats, plural, fileInputRef, handleClearText, setTextFullscreen, handleLoadFile. App.jsx import line: `import { TextIconRow } from './TextIconRow.jsx';` next to the other component imports. Block: App.jsx 2520-2535 (16 lines), byte-identical plus the export keyword; replaced by one element passing the same eight names. Tests to retarget: auditLeftoversSource.test.mjs 3c, assertions at lines 38-39 (Load/Clear) pointed at the new file; the API key assertion on line 37 stays on ApiKeyCard.jsx. No other test pins the row's strings.
B: none. Candidates 1 (b, 33), 3 (d ref callback, also b) and 4 (b, 19) fail. Task 3 SKIPPED.

## Stop conditions
- Any anchor not found exactly once, the block not contiguous/hook-free, or the body diff not empty -> halt.
- Any test failure other than the named auditLeftovers 3c retarget -> halt.
- npm test any failure beyond the baseline 2325 pass / 0 fail -> halt.