Batch ID: 20261214-3
Status: DONE

Refactoring: JSX lint guard, three small moves from App.jsx, then a map of what is left. Six tasks in order. Read docs/refactor-handoff.md first and trust the code where it differs. Do not ask.

RULES
- Pure moves: component bodies byte-identical except the export keyword. No behaviour, look, speed or naming changes. Paste the body diff.
- A moved component takes its helpers and imports with it. List every identifier and JSX element in the new file and where it comes from.
- No duplicated code, no dead imports left behind.
- Save review before-copies before the first edit, including every test you will retarget.
- Retarget source-text tests with the same assertions. Never weaken or delete one.
- If something named here is not a module-level component, skip that task with evidence. Do not turn it into one.

## Task 1: JSX lint guard
Files: .oxlintrc.json only.
Enable react/jsx-no-undef as an error. It needs the react plugin. Setting "plugins" replaces oxlint's defaults, so keep every plugin and setting that is active now. Keep the no-undef override. The sandbox cannot run lint: say so, and say that enabling the plugin may surface new warnings.

## Task 2: display controls
Files: src/App.jsx, src/DisplayControls.jsx (new), tests.
Move FontWeightControl, LeadingControl and TextToggle.

## Task 3: chunk rows
Files: src/App.jsx, src/ChunkRow.jsx (new), tests.
Move ChunkRow and ActiveChunkRow. The memo and the progress subscription must stay exactly as they are.

## Task 4: seek bar
Files: src/App.jsx, src/PlayerSeekBar.jsx (new), tests.
Move PlayerSeekBar. It stays subscribed to the progress store.

## Task 5: map what is left (read-only)
Only file created: docs/refactor-step4-map.md (max 100 lines). For App.jsx, MixerPanel.jsx and ClipEditor.jsx list the remaining blocks with line ranges, the state, refs and handlers each needs, the tests that read them, and the risk. Rank the next five extractions by lines gained against risk. Mark any that would need more than 15 props or parameters.

## Task 6: handoffs [ALWAYS] (docs only)
Update docs/refactor-handoff.md (max 100 lines): this batch, line counts, test counts, next step. Put the "Done so far" entries in version order and shorten old ones to stay within the limit. Update docs/handoff.md (max 80 lines). Live list: font weight and leading sliders, the display toggle, chunk rows (highlight, progress bar, click, Retry, Pause/Resume, download), seek bar drag and time label, arrow-key seek.

Bookkeeping once: one PATCH bump, CHANGELOG lines, backup counter +1, set the Status line.
End with the vship line "Refactor: display controls, chunk rows and seek bar moved; JSX lint guard".
