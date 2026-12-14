# Reader step 2 map (E4 extraction, second move)

Read-only, 2026-12-14, App.jsx 3030 lines (0.2.309-beta); no file changed, no tests run.

## 1. Grep hits (grep -nE "ShortcutsPanel|FontWeightControl|LeadingControl|TextToggle|ChunkRow|ActiveChunkRow|PlayerSeekBar" src/App.jsx)

```
37:import { ChunkRow } from './chunkRow.jsx';
108:const PlayerSeekBar = memo(function PlayerSeekBar({ store, panelActive, panelPosition, panelDuration, onSeek }) {
122:// itself and forwards the other (primitive, stable) props to ChunkRow.
123:const ActiveChunkRow = memo(function ActiveChunkRow({ store, status, isActive, ...rest }) {
130:  return <ChunkRow {...rest} status={status} isActive={isActive} progress={progress} />;
134:function FontWeightControl({ initial, onCommit }) {
151:function LeadingControl({ initial, onCommit }) {
168:function TextToggle({ children, onClick, selected, disabled, title, ariaLabel }) {
199:function ShortcutsPanel({ view, onClose }) {
2676:                            <ActiveChunkRow
2702:                            <ChunkRow
2760:        <PlayerSeekBar store={progressStoreRef.current} panelActive={mixerOpen || editorOpen} panelPosition={panelTransport.position} panelDuration={panelTransport.total} onSeek={handleSeekChange} />
2796:                <TextToggle
2804:                </TextToggle>
2805:                <TextToggle
2813:                </TextToggle>
2814:                <TextToggle
2822:                </TextToggle>
2858:                <TextToggle
2865:                </TextToggle>
2866:                <TextToggle
2873:                </TextToggle>
2881:              <FontWeightControl initial={settings.fontWeight} onCommit={handleFontWeightCommit} />
2885:              <LeadingControl initial={settings.leading} onCommit={handleLeadingCommit} />
2890:                <TextToggle
2897:                </TextToggle>
2898:                <TextToggle
2905:                </TextToggle>
2906:                <TextToggle
2913:                </TextToggle>
2930:                <TextToggle
2938:                </TextToggle>
2939:                <TextToggle
2947:                </TextToggle>
3027:      {shortcutsOpen ? <ShortcutsPanel view={editorOpen ? 'editor' : (mixerOpen ? 'mixer' : (textFullscreen ? 'text' : 'general'))} onClose={() => { setShortcutsOpen(false); focusIfConnected(shortcutsOpenerRef.current); }} /> : null}
```

ChunkRow is not declared in App.jsx: it is imported at 37 from ./chunkRow.jsx and only forwarded by ActiveChunkRow at 130. TextReadView is already in src/TextReadView.jsx (20261214-1); the other module-level helpers (formatClock 57, selectionTopRight 64, MAP_MAX_TRIES 183, mixToMono 186, downloadBlob 241) are not components and stay in App.jsx (mixToMono is used by two App handlers at 2006 and 2193, downloadBlob by five call sites).

## 2. Module-level components (line, size, props, outside reads, App() closure, hooks)

- 108-119 PlayerSeekBar - 12 lines; props store (progress store), panelActive, panelPosition, panelDuration, onSeek; reads useSyncExternalStore and formatClock (57, used only here); no App() closure; hook: useSyncExternalStore.
- 123-131 ActiveChunkRow - 9 lines; props store, status, isActive, ...rest (forwarded to ChunkRow); reads useSyncExternalStore and ChunkRow (./chunkRow.jsx); no App() closure; hook: useSyncExternalStore.
- 134-148 FontWeightControl - 15 lines; props initial, onCommit; reads document.body.style and its own state; no App() closure; hooks: useState, useEffect.
- 151-165 LeadingControl - 15 lines; same shape; no App() closure; hooks: useState, useEffect.
- 168-181 TextToggle - 14 lines; props children, onClick, selected, disabled, title, ariaLabel; pure DOM; no App() closure; no hooks.
- 199-239 ShortcutsPanel - 41 lines; props view, onClose; reads groupsFor (./shortcuts.js) only; no App() closure; no hooks. Body uses no App state, setter or ref.

## 3. Tests that read App.jsx per component

- ShortcutsPanel: tests/shortcutsPanelSource.test.mjs (1 file). Its first test pins the App.jsx import `import { groupsFor } from './shortcuts.js'` (line 10) and `app.includes('ShortcutsPanel')` (line 11). The move removes the App.jsx import, so that one assertion breaks; the 'ShortcutsPanel' assertion still holds through the JSX render at 3027. No test slices the panel body.
- FontWeightControl / LeadingControl / TextToggle: tests/clipEditorSource.test.mjs:507-508 (1 file) slices each block between the three declarations. The move needs both slices retargeted.
- PlayerSeekBar / ActiveChunkRow: tests/progressStore.test.mjs:100-117 (1 file, 1 test) slices PlayerSeekBar->ActiveChunkRow and ActiveChunkRow->FontWeightControl, and pins two App-wide absences (`!app.includes('playerState.position')`, `!app.includes('playerState.duration')`).
- 51 test files read src/App.jsx by name (grep -rl).

## 4. Extraction risk, next move

1. ShortcutsPanel (41 lines): App.jsx + src/ShortcutsPanel.jsx; props view, onClose; 1 test file, 1 assertion to retarget, no slice across the body, no closure, no hooks, self-contained (its only outside import is groupsFor, which it takes with it).
2. FontWeightControl/LeadingControl/TextToggle (14-15 lines each): App.jsx + a new file; no closure and 44 lines total, but clipEditorSource.test.mjs:507-508 slices between the three declarations, so the move needs 2 slice retargets and the three stay coupled; the map's first step says slice anchors make it riskier than it looks.
3. PlayerSeekBar/ActiveChunkRow (12 + 9 lines): App.jsx + a new file; no closure, but progressStore.test.mjs:100-117 slices the pair and pins two App-wide absences, and PlayerSeekBar's only helper, formatClock (57), is used nowhere else, so it must move with the group and the group is not self-contained.
4. Chunk list rows: ChunkRow is already src/chunkRow.jsx; ActiveChunkRow would move too, and progressStore.test.mjs:100-117 slices the pair, so they move together or not at all.
5. find (state + 6 handlers): not a component; moving it moves state out of App and changes App's hooks order, and the / menu still reads findQuery, so it is not a pure move. Highest risk.
6. Reader panel JSX (3027 etc.): not a component; moving JSX changes the render tree and many source scans. Last.

## Move list for the second step

Move ShortcutsPanel to src/ShortcutsPanel.jsx. It is module-level (App.jsx:199), closes over nothing declared inside App(), uses no hooks, and 1 test file names it with 1 assertion the move must retarget (the groupsFor import), so it is the group with no closure over App(), the fewest tests at risk and a size under 150 lines.

File: src/ShortcutsPanel.jsx, one named export `ShortcutsPanel` (not memo; no hooks).
Exact imports: `import { groupsFor } from './shortcuts.js';`
Exact exports: `export function ShortcutsPanel({ view, onClose }) {`
Exact props: view (string: 'general' | 'editor' | 'mixer' | 'text'), onClose (function).
Moved block: App.jsx:198-239 (the comment through the closing brace) byte for byte; the only addition is the export keyword on the function line. The new file's import line goes above it, then a blank line.
Constants or helpers in App.jsx that only this group uses and must move with it: none. groupsFor is an import, not a local, and it moves with the file.
App.jsx keeps: the JSX at 3027, the shortcutsOpen state and the keydown/top-bar wiring, and the App.css rules. The App.jsx import at line 34 (`import { groupsFor } from './shortcuts.js';`) is removed as unused.

## Unsafe

- Any change to the moved body: strings, classes, keys, prop order, SVG or the leading comment. The diff must be the export keyword only.
- Leaving `groupsFor` imported in App.jsx: it would be an unused import (lint) and the source test's import assertion would point at nothing.
- Adding a hook, memo wrapper, display name or module-level state: the component is pure and hook-free; a memo or hook would change identity or order for no reason.
- Rendering it with different props or at a different position in the tree, or splitting its JSX across App.jsx.
- A future test slicing App.jsx across the ShortcutsPanel block (none exists today; the block is 198-239).