# Mixer bug audit (batch 20261206-13, task 5)

Read-only. Line numbers from the current tree. Verdict OK or FINDING.

a) Engine closed on unmount, scope change and Close; no second engine per render.
- MixerPanel.jsx:150-196 effect cleanup closes engineRef and nulls it; Close unmounts the panel (App.jsx:2491), so unmount runs the cleanup. Re-render reuses engineRef (MixerPanel.jsx:160-161). OK

b) Buffers released or replaced when the scope changes or the Mixer closes.
- MixerPanel.jsx:125-136 clears voiceRef/voiceInfo when the scope disappears; :150-159 clears the engine when voiceInfo goes null; musicRef replaced on load (:95) and cleared on Remove (:398). OK

c) Remove music stops the preview sound and rebuilds the plan.
- MixerPanel.jsx:398 sets musicInfo null, which triggers the engine effect (:196) and the plan effect (:215). OK

d) Every disabled control has an exact reason.
- FINDING MixerPanel.jsx:393 the scope select is disabled={busy || reading} with no title.

e) Every error shows an exact reason in the panel and the status log.
- showStatus + logEvent on every catch (MixerPanel.jsx:49-57, 100-109, 166-170, 184-187, 211-214, 345-348, 362-365, 376-379). OK

f) No speak, fetch, requestSpeech or counter call in the Mixer files.
- `grep -n "fetch(\|\bspeak\b\|requestSpeech\|counter" src/MixerPanel.jsx` exit 1. OK

g) Every effect dependency array names only values declared above it.
- deps [scopeOptions] :122, [scope, scopeOptions] :136, [] :147, [voiceInfo, musicInfo] :196, [params, voiceInfo, musicInfo] :215, [playing] :234, [voiceInfo, musicInfo, redraw] :307. All declared above. OK
- FINDING (P3) MixerPanel.jsx:279 reads durationSec, declared below the effect at :309.

h) Escape and Close restore focus.
- Close: App.jsx:2031-2034 closeMixer calls focusIfConnected(mixerOpenerRef.current). Escape: the app root onKeyDown (App.jsx:2352) has no mixer branch. FINDING

i) The Reader's saved panel widths are not written while the Mixer is open.
- commitWidths (App.jsx:1432) is only called from the handle pointer/key handlers (:1464, :1473), and the handles are display:none while the Mixer is open. OK

j) Leftover dead code, unused props or CSS classes no JSX uses.
- `reading` is still used (MixerPanel.jsx:393). No unused CSS class found. OK

k) Every global key handler that could start the main player is guarded.
- Space App.jsx:890 guarded; Left/Right App.jsx:928 guarded; '?' App.jsx:966 and Ctrl+Shift+Space App.jsx:396 are not player starts. OK

## Findings

| id | severity | file:line | proposed fix |
|----|----------|-----------|--------------|
| 1 | P2 | src/MixerPanel.jsx:393 | add title={busy ? 'Loading voice...' : 'Wait for the voice to load.'} |
| 2 | P2 | src/App.jsx:2352 | add an Escape branch that calls closeMixer |
| 3 | P3 | src/MixerPanel.jsx:279 | move durationSec above the draw effect |