// Shortcuts shown in the shortcuts panel (task 2.75b). Data only: no UI here.
// Every item names the repo-relative file and an exact token that must exist in
// that file; tests/shortcuts.test.mjs fails if a listed shortcut disappears.

export const SHORTCUT_GROUPS = [
  {
    id: 'general',
    title: 'General',
    items: [
      {
        id: 'general-play-pause',
        keys: ['Space'],
        text: 'Play or pause the reading',
        file: 'src/App.jsx',
        token: 'Space: play',
      },
      {
        id: 'general-text-fullscreen',
        keys: ['Ctrl', 'Shift', 'Space'],
        text: 'Toggle the text fullscreen view',
        file: 'src/App.jsx',
        token: 'handleTextFullscreen',
      },
      {
        id: 'general-move-panel',
        keys: ['Alt', 'Left'],
        or: ['Alt', 'Right'],
        text: 'Move the focused panel left or right',
        file: 'src/App.jsx',
        token: 'onGripKeyDown',
      },
      {
        id: 'general-seek-back',
        keys: ['Left'],
        text: 'Seek back 5 s; Shift seeks 10 s',
        file: 'src/App.jsx',
        token: 'seekNudgeRef',
      },
      {
        id: 'general-seek-forward',
        keys: ['Right'],
        text: 'Seek forward 5 s; Shift seeks 10 s',
        file: 'src/App.jsx',
        token: 'seekNudgeRef',
      },
      {
        id: 'shortcuts-panel',
        keys: ['?'],
        text: 'Open or close this shortcuts list',
        file: 'src/App.jsx',
        token: "e.key === '?'",
      },
    ],
  },
  {
    id: 'text',
    title: 'Text box',
    items: [
      {
        id: 'text-slash-menu',
        keys: ['/'],
        text: 'Insert a tag or pause at the line start or in Find',
        file: 'src/App.jsx',
        token: 'slashContext',
      },
      {
        id: 'text-zoom-wheel',
        keys: ['Ctrl', 'Wheel'],
        text: 'Zoom the text with the mouse wheel',
        file: 'src/App.jsx',
        token: 'e.deltaY < 0 ? 10 : -10',
      },
      {
        id: 'text-zoom-keys',
        keys: ['Ctrl', '+'],
        or: ['Ctrl', '-'],
        text: 'Zoom the text in or out; Ctrl+0 resets',
        file: 'src/App.jsx',
        token: 'Math.min(200, z + 10)',
      },
      {
        id: 'text-find-nav',
        keys: ['Enter'],
        or: ['Shift', 'Enter'],
        text: 'Next or previous match; Esc clears the find box',
        file: 'src/App.jsx',
        token: 'handleFindKeyDown',
      },
      {
        id: 'text-drop-file',
        keys: ['Drop .txt/.md'],
        text: 'Load a dropped .txt or .md file into the Text panel',
        file: 'src/App.jsx',
        token: 'handleDropFile',
      },
      {
        id: 'text-read-selection',
        keys: ['Select text', 'Speaker icon'],
        text: 'Read just the selected text',
        file: 'src/App.jsx',
        token: 'handleReadSelection',
      },
    ],
  },
  {
    id: 'editor',
    title: 'Clip editor',
    items: [
      {
        id: 'editor-play-pause',
        keys: ['Space'],
        text: 'Play or pause the editor audio',
        file: 'src/ClipEditor.jsx',
        token: 'togglePlay()',
      },
      {
        id: 'editor-cut',
        keys: ['M'],
        text: 'Cut at the playhead, about 180 ms earlier while playing',
        file: 'src/ClipEditor.jsx',
        token: 'compensateKeyPress',
      },
      {
        id: 'editor-snap',
        keys: ['Shift'],
        text: 'Snap a cut or drag to the quietest spot while held',
        file: 'src/ClipEditor.jsx',
        token: 'snapIf(',
      },
      {
        id: 'editor-go-start',
        keys: ['Home'],
        text: 'Go to the start',
        file: 'src/ClipEditor.jsx',
        token: 'goToStart()',
      },
      {
        id: 'editor-delete-cut',
        keys: ['Delete'],
        or: ['Backspace'],
        text: 'Delete the selected cut, or the one nearest the playhead',
        file: 'src/ClipEditor.jsx',
        token: 'deleteNearestMarker()',
      },
      {
        id: 'editor-nudge-cut',
        keys: ['Left'],
        or: ['Right'],
        text: 'Nudge the selected cut 1 ms; Shift nudges 10 ms',
        file: 'src/ClipEditor.jsx',
        token: 'nudgeMarker(',
      },
      {
        id: 'editor-prev-cut',
        keys: ['['],
        text: 'Move the playhead to the previous cut, or the start',
        file: 'src/ClipEditor.jsx',
        token: "event.key === '['",
      },
      {
        id: 'editor-next-cut',
        keys: [']'],
        text: 'Move the playhead to the next cut',
        file: 'src/ClipEditor.jsx',
        token: "event.key === ']'",
      },
      {
        id: 'editor-undo-redo',
        keys: ['Ctrl', 'Z'],
        or: ['Ctrl', 'Shift', 'Z'],
        text: 'Undo; Ctrl+Y or Ctrl+Shift+Z redoes',
        file: 'src/ClipEditor.jsx',
        token: "event.code === 'KeyZ' && event.ctrlKey",
      },
      {
        id: 'mixer-undo-redo',
        keys: ['Ctrl', 'Z'],
        or: ['Ctrl', 'Shift', 'Z'],
        text: 'Undo; Ctrl+Y or Ctrl+Shift+Z redoes',
        file: 'src/App.jsx',
        token: "event.code !== 'KeyZ' && event.code !== 'KeyY'",
      },
      {
        id: 'editor-deselect',
        keys: ['Esc'],
        text: 'Deselect the selected clips',
        file: 'src/ClipEditor.jsx',
        token: 'setSelectedClips([])',
      },
      {
        id: 'editor-zoom-wheel',
        keys: ['Wheel'],
        text: 'Zoom the waveform with the mouse wheel',
        file: 'src/ClipEditor.jsx',
        token: 'wheelFactor(event.deltaY)',
      },
      {
        id: 'editor-scroll-drag',
        keys: ['Drag'],
        text: 'Scroll the waveform by dragging it',
        file: 'src/ClipEditor.jsx',
        token: 'panByPixels',
      },
      {
        id: 'editor-show-all',
        keys: ['Double-click'],
        text: 'Show the whole waveform',
        file: 'src/ClipEditor.jsx',
        token: 'onDoubleClick={showAll}',
      },
      {
        id: 'editor-scrub',
        keys: ['Click the ruler'],
        text: 'Move the playhead from the ruler strip or playhead line',
        file: 'src/ClipEditor.jsx',
        token: 'onRulerDown',
      },
      {
        id: 'editor-blade-cut',
        keys: ['B'],
        text: 'Toggle the blade tool; click the waveform to cut there',
        file: 'src/ClipEditor.jsx',
        token: 'sliceMode',
      },
      {
        id: 'editor-drag-cut',
        keys: ['Drag a cut line'],
        text: 'Move a cut line to a new position',
        file: 'src/ClipEditor.jsx',
        token: 'markerDragRef',
      },
    ],
  },
];

export function groupsFor(view) {
  const wanted = view === 'text' || view === 'editor' ? view : 'general';
  const ordered = SHORTCUT_GROUPS
    .map((group) => (group.id === wanted ? 0 : 1))
    .map((rank, index) => ({ group: SHORTCUT_GROUPS[index], rank }))
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.group);
  return ordered.map((group, index) => ({
    id: group.id,
    title: group.title,
    items: group.items,
    current: index === 0,
  }));
}

export function allShortcuts() {
  return SHORTCUT_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ ...item, group: group.id })),
  );
}