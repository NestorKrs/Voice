SUPERSEDED: this plan wraps the whole ClipEditor inside the Mixer, which the owner rejected (two separate editors, no clip list in the Mixer). See docs/mixer-handoff.md.
# Mixer Edit Port Plan

**Status**: Read-only design document. No code changes yet.

---

## 1. Exports from ClipEditor (minimal surface)

The Mixer will call these functions/refs on ClipEditor:

| Export | Type | Purpose |
|--------|------|---------|
| `getCuts()` | `() => CutsState \| null` | Return committed cuts (markers, past, future, total, rate) |
| `setCuts(next)` | `(CutsState) => void` | Replace cuts with new state (pushes to undo stack) |
| `setPreviewCuts(next)` | `(CutsState \| null) => void` | Set tentative cuts for live preview (no undo entry) |
| `commitPreview()` | `() => void` | Promote previewCuts → cuts (adds undo entry) |
| `discardPreview()` | `() => void` | Clear previewCuts, revert to committed cuts |
| `getFades()` | `() => Fade[]` | Return current fade array |
| `setFade(index, which, value, max)` | `(number, 'in'\|'out', number, number) => void` | Update a single fade |
| `getNames()` | `() => string[]` | Return clip names |
| `setName(index, name)` | `(number, string) => void` | Rename a clip |
| `getClipSegments()` | `() => Segment[]` | Derived segments from current cuts (committed or preview) |
| `getRowOrder()` | `() => number[]` | Return current row order |
| `setRowOrder(order)` | `(number[]) => void` | Reorder clips |
| `onCutsChange` | `(CutsState) => void` | Callback: fired when committed cuts change |
| `onFadesChange` | `(Fade[]) => void` | Callback: fired when fades change |
| `onNamesChange` | `(string[]) => void` | Callback: fired when names change |
| `onOrderChange` | `(number[]) => void` | Callback: fired when row order changes |

**Implementation**: Attach these to `editorActionsRef` (already passed as `transportRef` prop) in ClipEditor's `useImperativeHandle` or a new `editorRef`.

---

## 2. Cuts Store Shape

**Current ClipEditor shape** (`src/clipCuts.js`):

```js
{
  markers: number[],      // sample indices of cut points (ascending)
  past: CutsState[],      // undo stack
  future: CutsState[],    // redo stack
  total: number,          // total samples
  rate: number            // sample rate
}
```

**Mixer mapping**:
- **Voice track**: No cuts allowed. The editor is hidden/disabled for voice scope.
- **Music track**: Cuts allowed. Each music file gets its own cuts state.
- **Scope switching**: When scope changes (voice ↔ music), persist current track's cuts to project store, load new track's cuts.

**Project persistence** (per scope):
```js
{
  voice: { cuts: null, fades: [], names: [], order: [] },
  music: { cuts: CutsState, fades: Fade[], names: string[], order: number[] }
}
```

---

## 3. New Component: MixerEditorCard

**Location**: `src/MixerEditorCard.jsx` (new file)

**Mounting**: Renders inside MixerPanel, parallel to the track lanes. Only visible when a music scope is selected and the "Edit" button is pressed.

```
MixerPanel
├── MixerBar (scope selector, etc.)
├── MixerTimeline
│   ├── MixerRuler
│   ├── MixerLanesWrap
│   │   ├── MixerLanes
│   │   │   ├── MixerTrack (voice)
│   │   │   └── MixerTrack (music)
│   │   └── MixerEditorCard (NEW - conditional, full-width overlay or below lanes)
│   └── MixerMixRow (Duck)
├── MixerMessage
└── MixerTransport
```

**Props**:
```jsx
<MixerEditorCard
  audio={musicAudio}           // { samples, sampleRate, offsets, indexes }
  scopeValue={editorScope}     // current music file key
  scopeOptions={musicOptions}  // available music files
  onScopeChange={...}          // switch music file
  onClose={...}                // close editor
  initialCuts={musicCuts}      // persisted cuts for this scope
  initialFades={musicFades}
  initialNames={musicNames}
  initialOrder={musicOrder}
  onCutsChange={...}           // persist to project
  onFadesChange={...}
  onNamesChange={...}
  onOrderChange={...}
/>
```

**Sharing audio buffers**: Receives the same `musicAudio` object that MixerTrack uses (from `editorAudio` in App). No duplicate decoding.

**Scope switching**: When `onScopeChange` fires, parent persists current editor state, loads new scope's audio + persisted cuts, re-renders editor with new props.

---

## 4. Narrow API from Editor to Mixer

**MixerEditorCard wraps ClipEditor and exposes**:

```js
// ClipEditor ref (imperative handle)
const editorRef = useRef(null);

// Callbacks passed to ClipEditor
const handleCutsChange = (cuts) => { onCutsChange(cuts); };
const handleFadesChange = (fades) => { onFadesChange(fades); };
const handleNamesChange = (names) => { onNamesChange(names); };
const handleOrderChange = (order) => { onOrderChange(order); };

// Commit/discard from MixerEditorCard toolbar
const commit = () => editorRef.current.commitPreview();
const discard = () => editorRef.current.discardPreview();
```

**ClipEditor additions** (in `useImperativeHandle` or new ref):
```js
useImperativeHandle(editorRef, () => ({
  getCuts: () => cutsRef.current,
  setCuts: (next) => applyCuts(next),
  setPreviewCuts: (next) => setPreviewCuts(next),
  commitPreview: () => { if (previewCuts) { applyCuts(previewCuts); setPreviewCuts(null); } },
  discardPreview: () => setPreviewCuts(null),
  getFades: () => fadesRef.current,
  setFade: (i, which, val, max) => { /* ... */ },
  getNames: () => namesRef.current,
  setName: (i, name) => { /* ... */ },
  getClipSegments: () => clipSegments,
  getRowOrder: () => rowOrder,
  setRowOrder: (order) => setRowOrder(order),
}));
```

---

## 5. Props Flow (Wiring Sketch)

```
App.jsx
├── State (per project, per scope)
│   ├── editorAudio: { voice, music: { [scopeKey]: AudioData } }
│   ├── editorCuts: { voice: null, music: { [scopeKey]: CutsState } }
│   ├── editorFades: { voice: [], music: { [scopeKey]: Fade[] } }
│   ├── editorNames: { voice: [], music: { [scopeKey]: string[] } }
│   └── editorOrder: { voice: [], music: { [scopeKey]: number[] } }
│
├── Handlers
│   ├── loadEditor(scopeKey) → loads audio + cuts/fades/names/order into editor ref
│   ├── persistEditor(scopeKey) → reads from editor ref, saves to state
│   ├── onEditorCutsChange(scopeKey, cuts)
│   ├── onEditorFadesChange(scopeKey, fades)
│   ├── onEditorNamesChange(scopeKey, names)
│   └── onEditorOrderChange(scopeKey, order)
│
└── Render
    └── MixerPanel
        └── MixerEditorCard (when editorOpen && scope is music)
            └── ClipEditor
                audio={editorAudio.music[scopeKey]}
                clipExportDeps={clipExportDeps}
                // ... other props
                // ref=editorActionsRef (for commit/discard/getCuts/etc.)
```

**Persistence cycle**:
1. User clicks "Edit clips" → `openClipEditor()` → loads current scope's audio + persisted cuts into ClipEditor
2. User makes edits → callbacks fire → App updates `editorCuts.music[scopeKey]` etc.
3. User switches scope in editor → `onScopeChange` → persist old, load new
4. User closes editor → final persist (already done via callbacks)

---

## 6. Tests Needed (source-level only)

| Test File | Coverage |
|-----------|----------|
| `tests/mixerEditorExportsSource.test.mjs` | ClipEditor ref exposes all 14 exports listed in §1 |
| `tests/mixerCutsStoreSource.test.mjs` | CutsState shape matches clipCuts.js; voice=null, music=object |
| `tests/mixerEditorCardSource.test.mjs` | MixerEditorCard renders, passes props, wires callbacks |
| `tests/mixerEditorWiringSource.test.mjs` | App → MixerEditorCard → ClipEditor prop flow; no duplicate state |
| `tests/mixerEditorNoDuplicateStateSource.test.mjs` | Single source of truth for cuts/fades/names/order (App state only) |

**Constraints for tests**:
- Mock ClipEditor imports
- Check exports via `Object.keys(ref.current)` or prop inspection
- No browser/DOM tests; source-only

---

## 7. Constraints

- **No new CSS colours** — reuse existing `--danger`, `--muted`, `--accent`, `--line`, `--card`
- **Keep existing ruler** — MixerRuler unchanged; ClipEditor uses its own clip-ruler
- **Keep existing clip list** — row reordering, names, play buttons preserved
- **Keep existing transport** — MixerTransport unchanged; editor has its own clip-transport
- **No new dependencies** — only existing: react, react-dom, react-flow (not used here), no new npm packages
- **No backend** — all client-side
- **No paid models** — not applicable
- **No audio logging** — no pasted text or chunk text in diagnostics
- **Free models only** — not applicable
- **Scope**: voice track never editable; music tracks editable per file

---

## 8. Open Decisions

1. **Editor placement**: Overlay on lanes (full-width, z-index) vs. below lanes (pushes transport down)? → Overlay avoids layout shift.
2. **Preview vs committed**: ClipEditor already has `previewCuts` for drag-preview. Use that for tentative edits; `commitPreview`/`discardPreview` for explicit confirm.
3. **Undo/redo across scopes**: Separate stacks per scope (already in CutsState.past/future).
4. **Keyboard shortcuts in editor**: ClipEditor already has B for blade, Delete for cut, Ctrl+Z/Y for undo/redo. Ensure they don't conflict with Mixer keys (Task 4).
5. **Export from Mixer**: Reuse ClipEditor's `downloadClip`/`exportZip` via editor ref.

---

## 9. Next Steps (for implementation tasks)

1. Add `useImperativeHandle` exports to ClipEditor (ref surface)
2. Create `MixerEditorCard.jsx` with prop types and ClipEditor wrapper
3. Wire `MixerEditorCard` into `MixerPanel` (conditional render)
4. Add editor state to App (per-scope cuts/fades/names/order)
5. Wire callbacks in App for persistence
6. Add "Edit" button to MixerBar for music scope
7. Source tests for all new exports and wiring
8. Update CHANGELOG.md and version bump