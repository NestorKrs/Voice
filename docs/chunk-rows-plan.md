# Chunk row memoization plan (batch 20261206-4, task 4, read-only)

Nothing changed. Line numbers are from src/App.jsx at 0.2.184-beta and drift.

## a) The row JSX

`{chunks.map((c, i) => { ... })}` at src/App.jsx:2441-2473, inside `<div className="chunk-list">` (2440).
Row root at 2445: `className={`chunk-row ${st} ${i === activeRowIndex(playerState) ? "playing" : ""}`}`.

Variables the row reads:

- `c` (chunk text, preview at 2467), `i` (index) - stable per row.
- `st` = `schedState.chunks[i]?.status` (2442) and `err` = `schedState.chunks[i]?.error` (2443).
- `playerState` via `activeRowIndex(playerState)` (2445, 2446, 2452) and `playerState.position` / `playerState.duration` (2446, progress bar only).
- `reading` (2452), `schedState.state` (2452).
- `canPause`, `canResume`, `canCancel`, `resumeReason`, `pauseReason`, `cancelReason` (2454-2457).
- `chunkNotes[i]` (2468), `pauseNotes[i]` (2469).
- Handlers: `jumpToChunk`, `handleRetry`, `handleResume`, `handlePause`, `handleCancel`, `handleDownloadChunk`.

## b) Tick frequency

- Changes on every player tick (~4/s, or ~20/s with the rAF highlight loop): `playerState.position` only, and only for the active row's bar width.
- Changes on a chunk boundary: `activeRowIndex(playerState)`, `playerState.duration`, `st`, `err`, `schedState.state`.
- Changes rarely: `reading`, `canPause`/`canResume`/`canCancel` and their reason strings, `chunkNotes[i]`, `pauseNotes[i]`, `c`, `i`, the handlers (if kept stable with useCallback/useRef).

## c) Smallest memoized ChunkRow

Module-level `const ChunkRow = memo(function ChunkRow(props) { ... })` next to FontWeightControl.

Props: `index`, `text`, `status`, `error`, `isActive` (boolean), `progress` (number 0-100, only the active row gets a changing value), `showTransport` (boolean), `canPause`, `canResume`, `canCancel`, `pauseReason`, `resumeReason`, `cancelReason`, `note`, `pauseNote`, and the handlers.
All must be primitives or stable (`useCallback`/`useRef`-backed) handlers; `error` must be passed as `errorStatus`/`errorMessage` primitives, not the object.

Live progress without re-rendering the others: App keeps `playerState.position` in state, computes `progress` only for `i === activeRowIndex(playerState)` and passes `progress` = 0 (or a constant) to every other row, so `memo`'s shallow compare skips them. `isActive` and `showTransport` are booleans, so they flip only at chunk boundaries.

## d) Source-scan tests to retarget

`grep -rln "chunk-row|chunk-bar|chunk-preview|chunk-head|chunk-num|chunk-actions|chunk-download" tests` -> no matches (exit 1).
`grep -rln "chunk-list" tests` -> tests/libraryReaderSource.test.mjs only, and it asserts the conditional render (`libraryOpen && !editorOpen`), not the row internals.
No test greps the row markup, so no source-scan test needs retargeting. A new source-scan test should assert the memoized component and the props it receives.

## e) Risks and split

Risks: a non-stable handler prop defeats `memo`; passing the whole `playerState` or `schedState.chunks[i]` object defeats it; the row's `key={i}` stays fine; the `title`/`aria-label` strings must be built inside the row from primitives.

1. Pure: extract the row into a module-level `ChunkRow` component with the same markup, no memo yet (2 files: src/App.jsx, new test).
2. Wiring: wrap it in `memo`, pass primitives, keep the handlers stable, prove the other rows do not re-render (2 files: src/App.jsx, test).
3. Wiring: add a source-scan test for the memo and the primitive props, then check the live tick rate in the browser (2 files: test, docs).