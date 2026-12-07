# Mixer Head Row and Music Strip Diagnosis

## H1) Reader head in Mixer mode — element tree and CSS

**Element tree (App.jsx → MixerPanel.jsx portal):**
App.jsx:2559 span.mixer-head-wrap[grid:1fr auto 1fr] → span.reader-head-slot[ref=setHeadSlot] → [Portal: MixerPanel.jsx:1002 div.mixer-head-wrap[grid:1fr auto 1fr] → div.mixer-head-left[col1], span.mixer-head-name[col2,justify-self:center] (mixer-music-title, mixer-music-duration), span.mixer-head-group[col3,justify-self:end,inline-flex,gap:12px,flex:none] → select.editor-scope-select[flex:0 1 auto,App.css:323] + button.btn-secondary["Choose File",theme.css:19,no white-space:nowrap]] + button.close-editor-btn["Close",outer grid col2]

**CSS rules (file:line):**
App.css:436 .mixer-head-wrap{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;min-width:0} | :437 .mixer-head-left{grid-column:1} | :438 .mixer-head-name{grid-column:2;justify-self:center;min-width:0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} | :439 .mixer-head-group{grid-column:3;justify-self:end;display:inline-flex;align-items:center;gap:12px;flex:none} | :440 .mixer-head-group select{color:var(--muted)} | :323 .mixer-panel .editor-scope-select{flex:0 1 auto} | theme.css:19 button{padding:6px 12px;no white-space:nowrap} | :11 .panel-head{display:flex;align-items:center;gap:8px;min-height:20px}

**Answers:**
- **display:grid:** Two — outer span.mixer-head-wrap (App.jsx:2559) and inner div.mixer-head-wrap (MixerPanel.jsx:1002), both App.css:436.
- **Width:** Outer grid flex child of .panel-head; col1(1fr) holds reader-head-slot(inline,no width), col2(auto) Close, col3(1fr) empty. Inner grid inside slot — width collapses unless outer col1 gives space.
- **Wrap causes:** (1) Inner grid col3(1fr) gets only leftover after col1(1fr)+col2(auto). (2) Select flex:0 1 auto (App.css:323) no min-width:0. (3) Button no white-space:nowrap (theme.css:19). (4) Nested grids: Close in outer col2, music name in inner col2 — different alignment contexts.

## H2) Clip editor head — difference

**ClipEditor.jsx:1214-1222** portal: div.clip-head-actions(inline-flex,gap:12px,App.css:442) with select+button. **App.jsx:2563-2566** host: reader-head-slot + close-editor-btn as **siblings** in .panel-head(flex,align-items:center). **Difference:** Clip Editor — portal target and Close are flex siblings in one alignment context. Mixer — wrapped in outer grid (App.jsx:2559) creating two grids; Close in outer col2, music name in inner col2 → misaligned, no shared space distribution.

## H3) Strip drawing — waveform vs trim

**Function:** draw() MixerPanel.jsx:561-593, called :597 draw(musicCanvasRef.current,musicInfo,0,musicInfo.total). **Peak range:** Full buffer — viewStart=0, viewSpan=musicInfo.total (full decoded length, :290). **Reads trimStartSec/trimEndSec?** No — musicInfo has full-buffer peaks/samples. **Draws Loop repeats?** No — static waveform of full buffer. **Why waveform past right handle:** Canvas draws full buffer (0..total). Dim block (.mixer-music-block, :1062-1065) uses musicBlock() (:637-652) from trimPreview||musicTrim (trimmed only). Trim handles at block edges. No canvas masking.

## H4) getMixMusic and Loop behavior

**getMixMusic** (MixerPanel.jsx:156-168): Returns **trimmed** slice (sliceTrim from trim.startSec to trim.endSec). **Call sites (2):** 1) :436 engine.load({...,music:getMixMusic(),...}) → engine gets **trimmed** buffer. 2) :460 buildMixPlan({...,musicLength:musicInfo.total,...}) → plan gets **full** length. **loop grep (4 lines context):** mixPlan.js:9 loop:false, :31 const loop=Boolean(src.loop), :91 (!p.loop&&offsetIntoMusicSec>=musicSec), :110 loop:p.loop, :144 loop:plan.loop, :149 if(plan.loop), :154 return{...,loop:plan.loop} | mixEngine.js:15 a.loop===b.loop, :166 source.loop=sched.music.loop, :167 source.loopStart=0, :168 source.loopEnd=musicSec (trimmed from load) | mixCore.js:15 const loop=Boolean(opts.loop), :46 m=loop?m%musicLength:-1 (musicLength=trimmed buffer). **Answer:** When trimEnd<full length and Loop ON, **the sliced (trimmed) clip loops again**. Engine loads trimmed buffer (:436), sets source.loopEnd=trimmedLength (:168). Native Web Audio loops trimmed slice. Plan uses full length (:460) but only schedules initial source.start(offset); thereafter native loop runs inside trimmed buffer. Export (mixCore.js via mixExport.js→getMixMusic) also uses trimmed buffer → same behavior.

## H5) Duck and Loop defaults, state, last-batch changes

**Defaults (mixPlan.js:5-13):** loop:false, duck:false. **State toggles write (MixerPanel.jsx):** Loop :1181 params.loop; Duck :1177 params.duck (disabled when ON, :1175). **Music load path:** applyMusicFile (:251) → resetMusicTrim (:285) → musicClipState() (:176) returns {musicStartSec,trimStartSec,trimEndSec,fadeInSec,fadeOutSec} — **no duck/loop**. params unchanged. **History undo/redo:** onMixerUndo (:142) / onMixerRedo (:149) → applyMusicClip (:132) → setMusicClip (:109) updates only musicStartSec,fadeInSec,fadeOutSec — **no duck/loop**. commitMusicClip (:125) pushes musicClipState() — no duck/loop. **Conclusion:** duck/loop live only in params state. Not in history, not reset on music load, not affected by undo/redo. Persist until user toggles or remount. Last batch (music load, history) changes **nothing** for duck/loop.

---

## Root Causes

1. **Head wrap:** Nested grids (App.jsx:2559 outer + MixerPanel.jsx:1002 inner) inside inline reader-head-slot. Inner grid col3 starved. Select no min-width:0 (App.css:323). Button no white-space:nowrap (theme.css:19).
2. **Head centring:** Music name centered in inner grid col2 (App.css:438) but inner grid in outer grid col1. Visual center ≠ inner grid center.
3. **Strip drawing:** draw() at :597 uses full buffer (musicInfo.total); musicBlock() at :640 uses trimmed range only. No canvas clipping.
4. **Loop behaviour:** Plan gets full length (:460 musicInfo.total), engine gets trimmed (getMixMusic() :436). plan.musicSec ≠ engine musicSec. Native loop uses engine's trimmed musicSec → trimmed clip loops.

## Proposal

1. **Head wrap/centring (one fix):** Remove outer mixer-head-wrap in App.jsx:2559. Make reader-head-slot and Close direct children of .panel-head (flex) like Clip Editor. Move music name into portal (MixerPanel.jsx) so single grid aligns all head content; Close as flex sibling.
2. **Strip drawing:** In draw effect, pass trimmed range to draw(): viewStart=trim.startSec*rate, viewSpan=(trim.endSec-trim.startSec)*rate instead of 0,total.
3. **Loop sync:** At :460 replace musicLength:musicInfo.total with musicLength:getMixMusic()?.channels[0].length??0 so plan and engine agree on trimmed length.
4. **Duck/Loop:** Document persistence (no code change needed).