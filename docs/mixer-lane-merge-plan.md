# Mixer Lane Merge Plan

**Goal:** Merge SFX and MUSIC lanes into one audio lane with 6 tracks. Any file can be dropped on any track and dragged in time and between tracks.

---

## 1. Effect clip model vs. music needs (file:line)

| Feature | SFX (`mixSfx.js`) | Music (`MixerPanel.jsx`, `mixLoad.js`) | Gap |
|---------|-------------------|----------------------------------------|-----|
| Trim | `trimStartSec`, `trimEndSec` normalized (L21-24, L44-45) | `musicTrim` ref with `startSec`/`endSec` (L688-720) | Same model; music lacks `normalize` call |
| Fades | `fadeInSec`, `fadeOutSec` clamped to length (L31-38, L47-48) | `params.fadeInSec`, `params.fadeOutSec` (L705-720) | Same model; music fades not clamped in `mixPlan.js` |
| Loop | `loop: Boolean` (L49) | `params.loop` (L705) | Same model |
| Gain | `gain` 0–2 (L46) | `params.musicGain` 0–1 (L705) | SFX wider range; merge needs unified clamp |
| Duck | `duck: Boolean` per clip (L50) | `params.duck` lane-wide (L705) | **Music needs per-clip duck** |

**Key finding:** The SFX model (`normalizeSfxClip`) already provides everything music needs. Music state in `MixerPanel.jsx` duplicates this with separate refs and params.

---

## 2. Size and length limits

| Limit | SFX | Music |
|-------|-----|-------|
| Max clips | 16 (`MAX_SFX_CLIPS`) | 1 (single file) |
| Max clip length | 60 s | 10 min (600 s) |
| Max total length | 120 s trimmed | N/A |
| File size | 10 MB | 50 MB |

**Merge implication:** Unified lane needs configurable limits. 6 tracks × 16 clips = 96 max clips.

---

## 3. Ducking: per lane → per clip

**Current (MixerPanel.jsx L1020):**
```js
const fxDuckEnv = sfxDuck ? duckEnvelope(voice.samples, voiceInfo.rate) : null;
```
- SFX: single boolean `sfxDuck` applies same envelope to all clips
- Music: `params.duck` lane-wide, same envelope

**Proposed (per clip):**
- Each clip carries `duck: boolean` (already in SFX model)
- At render time, build duck envelope once, then apply per clip where `duck === true`
- `mixCore.js` already supports `duckEnv` passed to `mixDown` (L56); extend to iterate clips

**Engine change:** `mixEngine.js` `scheduleSfx` (L159-174) finds one `duckClip` and applies its envelope to the bus. Change to: if any clip has `duck`, apply envelope to bus (same as now), but only duck those clips.

---

## 4. Saved data migration

**Current session shape (`MixerPanel.jsx` L721-756):**
```js
mixerPresent = () => ({
  ...musicClipState(),           // { musicStartSec, trimStartSec, trimEndSec, fadeInSec, fadeOutSec, gain, loop, duck }
  sfx: sfxToPresent(records),   // array of { id, name, fullSec, offsetSec, trimStartSec, trimEndSec, gain, fadeInSec, fadeOutSec, loop, duck }
  range: { inSec, outSec }
})
```

**Migration needed:**
- Music clip → unified clip record (add `id`, `name`, `fullSec`, `channels` ref)
- SFX clips → already compatible
- New unified array: `clips: []` where each has `kind: 'music' | 'sfx'`
- `musicFileRef` → move into clip's buffer reference
- `sfxBuffersRef` → merge into single `clipBuffers` Map keyed by clip id

**Project data:** Same shape, stored in localStorage under `voice.mixer.v1`.

---

## 5. Tests pinning two lanes (9 files)

- `mixerTimelineSource.test.mjs` L36-37, L57 — separate empty hints, lane order
- `mixerVideoWidthSource.test.mjs` L44-45 — `.mixer-lane` grid
- `mixerChromeLayoutSource.test.mjs` L13-22 — `mixer-lanes-wrap` + `mixer-lanes` structure
- `mixerBoxOnlySfxSource.test.mjs` L20, L35 — `.mixer-sfx-lane` selector; `.mixer-lane-music` gone
- `mixerDragKindGuardSource.test.mjs` L75 — `ref={musicLaneRef}`
- `mixerGestures.test.mjs` L289, L508 — trim/fade guards for "no music, no lane"
- `mixerRangeWrapperSource.test.mjs` L10-21 — range area vs `.mixer-lanes-wrap`
- `mixerMixRowLaneHeightSource.test.mjs` L12-15 — `.mixer-lanes-wrap` as containing block

---

## 6. Proposed steps (one batch each)

### Batch A: Unified clip model + store
- Create `src/mixClips.js` (pure): `normalizeClip`, `addClip`, `removeClip`, `updateClip`, `totalSeconds`, `packRows` (merged from `mixSfx.js` + `mixSfxLane.js`)
- Add `kind: 'music' | 'sfx'` field; keep all SFX fields
- Migrate `mixSfx.js` → `mixClips.js`; delete `mixSfx.js` when nothing imports it
- Update `mixSfxState.js` to use new model

### Batch B: Single lane UI (MixerPanel.jsx)
- Replace `musicInfo`, `musicTrim`, `sfxClips` with single `clips` state
- One `clipBuffersRef` Map for all clips
- Drop zone accepts any audio file on any track
- Drag between tracks updates `trackIndex` on clip
- `rowsNeeded` / `placeEffects` work on unified array
- **Tests:** Update 9 pinned test files; visual layout tests for 6 tracks

### Batch C: Render + engine per-clip duck
- `mixSfxRender.js` → `mixClipsRender.js`: iterate unified clips, apply duck per clip where `duck: true`
- `mixEngine.js` `setSfx` → `setClips`: accept unified clips, schedule per clip
- `mixCore.js` `mixDown`: extend to apply duck per clip (or keep bus-level if simpler)
- `renderMix` in `mixExport.js`: pass unified clips

### Batch D: Persistence + migration
- Update `mixerPresent` to serialize unified `clips` array
- Write migration in `loadSnapshot` for old sessions (music → clip, sfx → clips)
- Update project storage schema version

### Batch E: Limits + polish
- Configurable limits: per-track clip count, global total seconds, per-clip max (music 600s, SFX 60s)
- 6-track grid CSS (replace `.mixer-lane` equal-height with `.mixer-track` 6-row grid)
- Remove dead code: `musicClipState`, `musicTrimRef`, `musicLaneRef`, `sfxLaneRef`

---

## 7. Risks and questions

**Risks:**
1. **Ducking accuracy:** Bus-level duck (current) vs per-clip duck. Bus-level is simpler but ducks non-duck clips during voice. Per-clip needs multiple gain nodes or offline render change.
2. **Music loop + trim interaction:** `mixPlan.js` handles music loop fades specially (fade-out at mix end). SFX loop fades per repetition. Unified model must preserve both behaviors.
3. **Timeline height:** 6 tracks + voice + ruler in same space. Current `.mixer-lane` is flex 1 1 0; 6 tracks need explicit height or `grid-template-rows: repeat(6, 1fr)`.
4. **Session migration:** Old projects with music-only must load without data loss.

**Questions for owner:**
1. Should music and SFX share the same 16-clip limit, or keep separate pools (e.g., 8 music + 16 SFX)?
2. Per-clip duck: bus-level (current, simpler) or per-clip (accurate, more engine work)?
3. Track height: fixed 6 rows, or dynamic based on content (like SFX `packRows`)?
4. File size limit: keep 10 MB for SFX, 50 MB for music, or unify?
5. Should video audio stay separate (it has its own duck) or join the unified lane?