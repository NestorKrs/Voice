# Handoff

Date: 2026-12-30 | Version: 0.2.402-beta | Backup counter: 1

## What was done
- The Clip editor per-clip "Push to Blender" button now shows only the Blender mark. The send arrow is gone from that button; it keeps its title, aria-label and 28px column, and its row stays 44px.
- src/blender/PushButton.jsx gained a showSendIcon prop (default true); the per-clip ClipEditor push passes showSendIcon={false}. The Mixer "Push to Blender" and the Clip editor "Push all" still show the Blender mark plus the send arrow, because they did not ask for the change.
- The Clip editor top bar order is now Download, SRT, Push all to Blender. The three buttons keep their exact markup, icons, titles, aria-labels, sizes and CSS; only their DOM order changed.
- The Mixer top bar was already Download, SRT, push mix, push tracks and is untouched.
- The two source-scan tests that pinned the old per-clip two-icon state and the old head order were retargeted to the new state; no other test changed.

## Verified here
- Final full npm test after bookkeeping: 2720 pass, 0 fail, 11 suites.
- Build to /tmp/dist-check passes (163 modules; the bundle holds the new order and the showSendIcon prop).
- Browser (Chromium, mocked OpenRouter route with a generated MP3, 1920x1080): the Clip editor head measures Download 86.47x32, SRT 50.42x32, Push all to Blender 44x32 icon-only (aria "Push all to Blender", no text), in that order. The per-clip push measures 28x28 with exactly one svg, viewBox "0 0 1800 1500" (the Blender mark), 13x13, in a 44px row, enabled, title and aria "Push to Blender". No page errors.
- Not measured: the buttons with clips selected and the Blender bridge running. The fixture had no selection, so Download/SRT/Push all were disabled with "No clips selected"; the owner must click them live.

## Owner must test live
- Open the Clip editor with clips selected: the top bar must read Download, SRT, Push all to Blender in that order, with the same look as before (no size, color or icon change).
- Click Download, SRT and Push all with the Blender bridge running; the send behavior is unchanged.
- In the clip list, each row's push-to-Blender button must show only the Blender mark, no arrow, and still push that clip.
- Check the 390px header if the phone layout matters; the head order is the same DOM order.

## Known bugs
- None new. A clip left on a saved lane 5-6 still cannot be trimmed, offset-adjusted or dragged within that lane, because the four-track placement rule rejects any change that keeps a 5/6 track; it can be deleted or moved to 1-4.
- The music clip keeps sourceId 'music', so a file used as both music and an SFX is counted twice; replacing the music cannot retarget the SFX. The same SFX file reused any number of times counts once.

## Open decisions
- None.

## Next steps
1. Owner commits 0.2.402: vship "Clip editor per-clip push single Blender icon; top bar Download, SRT, Push all" then vdocs "Clip editor per-clip icon and head order handoff refresh".
2. Owner tests the live Clip editor top bar and per-clip buttons, with and without clips selected, and the 390px header.

## Files not yet committed
- Inferred from the files this session edited (no git in the sandbox): src/blender/PushButton.jsx, src/ClipEditor.jsx, tests/mixerBlenderIconsSource.test.mjs, tests/editorHeadSource.test.mjs, package.json, CHANGELOG.md, docs/backup-log.md, docs/handoff.md, docs/clip-editor-handoff.md. None committed by this session; the owner commits from the P75. Check with `git -C ~/Work/Voice status --short`.