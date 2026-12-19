# UI redesign plan (batch 20261218-1)

Direction: "matte console". Flat matte surfaces, thin lines, one raised-edge highlight on controls, real pressed states, strong type hierarchy (small uppercase labels, big tabular timecodes). Teal = selected or on, coral = playhead and live. No gradients, no glow, no blur or glass, no purple, no drop shadows on panels.

## Tokens (task 3)

| Role | Value | Source |
| --- | --- | --- |
| --bg-app / --bg / --panel / --bg-panel | #0e1013 / var(--bg-app) / var(--bg-panel) / #15181c | changed in place; --bg and --panel are aliases |
| --bg-card | #202636 | unchanged |
| --bg-raised | #1c2025 | changed in place |
| --bg-hover | #252a31 | new |
| --line / --line-strong | #262b32 / #363c45 | --line changed, --line-strong new |
| --text / --text-dim / --text-faint | #e9e7e2 / #a0a5ac / #6a7078 | --text changed, two new |
| --muted / --accent-text / --danger / --disabled / --bg-card | unchanged | not in the role list |
| --accent / --accent-strong | #4fa9a2 / #6bd1c8 | --accent unchanged, --accent-strong new |
| --accent-fill | color-mix(in srgb, #4fa9a2 16%, transparent) | was rgba(79,169,162,0.16), same colour |
| --coral / --coral-fill / --warn | #ff6f6f / rgba(255,111,111,0.16) / #e9b25f | --coral unchanged, --warn new |
| --radius-sm / --radius / --radius-lg / --radius-pill | 6px / 8px / 12px / 999px | new |
| --raise / --press / --pop | inset highlight, inset press, pop shadow | new |
| --font / --font-mono | JetBrains Mono stack, --font-mono: var(--font) | unchanged / new alias |
| --font-ui | "Instrument Sans", ui-sans-serif, system-ui, sans-serif | new; face added from font/InstrumentSans.ttf |
| --dur-fast / --dur / --ease | 120ms / 200ms / cubic-bezier(0.2,0.8,0.2,1) | new / new / --ease value changed |

## What this batch did

Task 1 (read-only): docs/ui-inventory.md, the full style inventory. Task 2: two literals replaced with var(--danger) and var(--accent-text); no custom property value changed; the :root block is byte-identical to before.
Task 3: palette/radius/elevation/type tokens, the Instrument Sans @font-face, body on --font-ui, and 20 mono rules on the text areas, inputs, timecodes, counters, slider pills, clip name fields and the status bar/event log.
Task 4: panels, panel labels, shared buttons and icon buttons, on-state rules, primary actions, the mode switch and slash tabs, drawer inputs, the slider track, and the three popovers.
Task 5: motion tokens, transitions on the task 4 controls, the pop-in keyframes for the slash menu and shortcuts panel, and the reduced-motion block.
Task 6: this file and the handoff. Status: all six tasks DONE. 2384 pass, 0 fail.

## Chunk strip (batch 20261218-2, 0.2.339-beta)

Decision: a chunk strip replaces the per-chunk cards in the Reader column with one thin row of equal-width segments, not proportional to characters. Past 60 chunks, chunks are grouped with group size ceil(count/60), so the strip never exceeds 60 segments, never wraps and never scrolls; a group stands for several chunks and its title says "Chunks a to b". Each segment is coloured by state (queued, generating with a pulse, ready, playing with a coral progress fill, played, partial, failed) and clicking it calls the same handler as the old row click. The selected segment has a 2px outline; a detail line under the strip shows the chunk state and, for a failed chunk, its exact reason, with Play/Download/Retry reusing the old row handlers and their disabled conditions. The strip and its detail line hide in text fullscreen, the clip editor, the Mixer and the Tag library by extending the existing stats-row hide rules.

The Reader column stays the host of the modes and the cards: the Mixer, the clip editor, the Tag library, the Download card, the Editor card and the Reader note strip keep living there exactly as now. Only the chunk cards are removed; ChunkList.jsx/chunkRow.jsx stay in the tree as dead modules with their tests (batch rule), and their App.css rules stay because the 768px block is hash-pinned.

## Write view (batch 20261218-3, 0.2.340-beta)

Layout: the Text head carries the stats and the Tag library button at its right end (text-head-tags); the text follows; the note strip sits directly above the ChunkFailure in the footer; the footer holds the Part chip strip, a spacer, the Download menu (Current part / All parts / All joined) and the icon buttons. The primary button reads "Narrate" everywhere, including its disabled reasons; chips read "Part N" (Part N up to 10 segments, N up to 40, none beyond). The Reader column is hidden in the plain write view (app reader-idle, full-width text) and is used only by the Tag library drawer, the Mixer and the clip editor; the old collapse icons stay untouched.

Next batches, in this order: 1. Merge the Mixer and the clip editor into one editing view with one timeline (one ruler, one playhead, one colour language) and remove the Reader panel concept. 2. Canvas colours from CSS variables. 3. Palette tuning. 4. One signature motion piece.

## 20261218-4 (0.2.341-beta) - write view polish
- Flat layout: no card frames; chrome on --bg-app #0e1013 with one 1px line; reading surface on --bg-panel #15181c; app root/panels transparent; borders/radii/shadows removed; Mixer/clip full-width modes kept flat.
- Reading surface: Literata via --font-text and the @font-face (font/Literata.ttf exists), --text-reading #c5c2bc, caret --accent-strong, shared padding-block 28px / padding-inline max(40px, calc((100% - 1462px) / 2)) on textarea and .text-read, phone 16px, outline none on textarea only; Ctrl+wheel max 300%.
- One slider design: 3px track, --line-strong rest, --accent fill via --val, 14px round --text thumb, hover/active scale 1.15, 2px focus ring, label min-width 40px (seek 54px) right-aligned 12px --text-dim; --pill/--thumb and the absolute bubble offset removed; every slider uses .pill-slider.
- Find: head icon (aria-label/title "Find in text", disabled "Nothing to search."), .text-find group input flex 0 1 220px, no slash/tag/pause insertion from the find box, editor slash menu 280px/260px/28px rows, hidden in fullscreen/editor/Mixer/library, phone one line.
- Compact Tag library: name-only rows (no sentence/note/play icon/no-file message), click again stops, Insert is btn-secondary, 340px drawer (1fr/340px and swapped), .col-handle hidden, reader border-left kept, search by tag + category label only.

## 20261218-5 (halted at task 2; design recorded, not built)
No focus highlights: every :focus/:focus-visible/:focus-within ring declaration is removed from its rule in place, then one safety rule at the end of App.css (outline none !important, -webkit-tap-highlight-color transparent on html, ::-moz-focus-inner border 0 on button and input); the keyboard cue is a subtle background only on button:focus-visible; sliders, inputs, selects, the textarea and the read-only view get no focus change.
Quiet messages: a pure eventLevel(message) (error word list, else info, non-string info); the status bar collapsed line shows the latest event only when it is an error and stays empty otherwise at the same height, the expandable log keeps every event with errors in var(--fail), and the player bar notice renders only when error.
Script and switcher: the section is called Script (not Editor), identifiers, classes and log strings unchanged; the chevron renders only while the clip editor is open; the Text head right cluster is one div.text-head-right (margin-left auto, flex, gap 8) holding the find group (open only), the find icon and the Tag button so the find icon sits at the far right, and the arrow buttons use the same icon class, size and stroke as the search and Tag buttons; the switcher is Mixer, Clip editor, Script, Script selected when neither is open, never disabled, title "Back to the script", clicking closes whichever is open; the Mixer and clip editor head Close buttons are gone while the Tag library Close stays, and Escape behaviour is unchanged.
Tag library: tagsFor sorted case-insensitively with localeCompare(base) in every category and All (manifest untouched, tab order unchanged); rows are one flex line, name then Insert, gap 10, no margin-left auto, padding 6px 10px, whole row still the play target; the gender tabs and voice select share one row (select max-width 104px, ellipsis, margin-left auto) and the category tabs share one nowrap row (padding 3px, tabs 4px 7px at 11px, gap 2px, min-width 0) using only .slash-tabs.library-tabs; the drawer is 320px in both panel orders.
Generation: while generating the chip gets a 2px indeterminate top sweep (::before, linear-gradient of var(--accent-strong, #6bd1c8) over 40%, 1.2s linear infinite, chip position relative and overflow hidden) and the old border pulse is removed; a line above the footer, directly above the failure line, reads "Generating part N..." with a Stop button on the shared secondary class; Stop cancels the in-flight request and the rest of the job, the chunk returns to queued (never failed, no failure note), cached audio stays, the playhead stays, the status bar logs "Generation stopped", and Narrate resumes from the first chunk that is not ready; the bottom bar Stop still stops playback only, and a sent request still counts.
Next batches, in this order: (1) merge the Mixer and the clip editor into one editing view with direct switching and one timeline, and remove the Reader panel concept; (2) canvas colours from CSS variables; (3) palette tuning; (4) one signature motion piece.
## 20261219-1 (0.2.348-beta) - editor look and shell, pass 1
- Tasks 1-5 DONE (2490/0): one head, shared EDITOR_COLORS, edit-timecode/frames/edit-tool, flat clip rows, flat Mixer lane headers/preview; no custom audio popup (OS inputs only).
- Next pass 2 (structure): clip editor lane layout with a VOICE/duration header and ruler under the timecode, Mixer voice cut markers, clip list under the Mixer lanes, direct switching through one shared timeline, video preview in the same layout, audio popup anchored below its trigger, canvas colours from CSS variables for the rest of the app.