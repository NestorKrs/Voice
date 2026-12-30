# Handoff

Date: 2026-12-30 | Version: 0.2.401-beta | Backup counter: 4

## What was done
- The Mixer head order is Download, SRT, push mix, push tracks. Download and SRT are the two text buttons, then Push to Blender (icon-only, Blender mark then the send icon), then Push tracks (icon-only, Blender mark then the list-lines icon).
- Every Blender push button is icon-only with the Blender mark first and its action icon second, and keeps its title and aria-label as hover hints: Mixer Push to Blender, Mixer Push tracks, Clip editor Push all and the Clip editor per-clip push. Clip editor Push all carries Blender plus the send icon; the per-clip push carries the same pair at 13px inside its 28px row column.
- Download keeps its text in both heads. The Clip editor head order stays Download, Push all, SRT.
- The 0.2.398/0.2.399 multi-file add paths, the four-track placement and the saved-mix lane 5-6 behavior are unchanged.
- 0.2.400 added the Blender pair and kept the Push tracks visible label; this task supersedes that review decision with icon-only plus aria-label/title, which the owner stated explicitly.

## Why
The owner asked for icons only on every Blender push button, Blender first, and the Mixer head in the order Download, SRT, push mix, push tracks. The 0.2.400 review had rejected removing the Push tracks label and adding an aria-label; this task replaces that decision with icon-only plus aria-label/title.

## Change summary
- Version: 0.2.400-beta -> 0.2.401-beta (one PATCH bump).
- Files: src/blender/PushButton.jsx (Blender mark now before the send icon), src/MixerPanel.jsx (head order, Push tracks icon-only with aria-label/title), src/ClipEditor.jsx (Push all icon-only with Blender plus send, per-clip push gets showBlenderIcon, BlenderIcon import), src/App.css (padding 0 on the icon head rule, 13px svg for the per-clip push), tests/mixerBlenderIconsSource.test.mjs and tests/editorHeadSource.test.mjs (retargeted to the new order and icon-only state), package.json, CHANGELOG.md (0.2.401 entry), docs/backup-log.md (counter 4, one row), docs/handoff.md.

## Verified here
- Build to /tmp passes (163 modules, about 450ms; the bundle holds the new rule and the new aria-labels).
- Full npm test after bookkeeping: 2720 pass, 0 fail, 11 suites.
- Browser (Chromium, mocked route, no provider call): the Mixer head at 1920x1080, 1366x768 and 390x844 gives four buttons in the order Download (text, 86.5px), SRT (text, 50.4px), Push to Blender (no text, aria "Push to Blender", 44px), Push tracks (no text, aria "Push tracks", 44px), all 32px tall; the group is 248.9px wide and scrollWidth equals innerWidth at every width, so nothing overflows at 390px. The Clip editor head at 1920 gives Download (86.5px), Push all to Blender (no text, 44px), SRT (50.4px).
- Not measured: the two icon buttons with real audio loaded. The fixture had no voice audio, so all four Mixer buttons were disabled with "No voice audio to mix."; the owner must click them live.

## Owner must test live
- Open the Mixer and check the order Download, SRT, Push to Blender, Push tracks; both push buttons show the Blender mark first and the action icon second with no text, and hovering shows the action.
- Click both with the Blender bridge running; the send behavior is unchanged.
- Open the Clip editor, select a clip, check Push all shows Blender plus send with no text and the per-clip push shows the pair at 13px in its 28px column.
- Check the 390px header: the group is 248.9px and nothing overflows.

## Known bugs
- None new. A clip left on a saved lane 5-6 still cannot be trimmed, offset-adjusted or dragged within that lane, because the four-track placement rule rejects any change that keeps a 5/6 track; it can be deleted or moved to 1-4.
- The music clip keeps sourceId 'music', so a file used as both music and an SFX is counted twice; replacing the music cannot retarget the SFX. The same SFX file reused any number of times counts once.

## Open decisions
- None.

## Next steps
1. Owner commits 0.2.401: vship "Mixer head: icon-only Blender pushes, Blender first, new head order" then vdocs "Mixer head icon-only handoff refresh".
2. Owner tests the live Mixer and Clip editor heads, the two push buttons with the bridge running, and the 390px header.

## Files not yet committed
- src/blender/PushButton.jsx, src/MixerPanel.jsx, src/ClipEditor.jsx, src/App.css, tests/mixerBlenderIconsSource.test.mjs, tests/editorHeadSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md. None committed by this session; the owner commits from the P75.