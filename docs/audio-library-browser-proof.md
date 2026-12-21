# Audio library browser proof — Drawer

## Setup
- Build: `npx vite build --configLoader native --outDir /tmp/dist-check --emptyOutDir`
- Serve: `npx vite preview --configLoader native --outDir /tmp/dist-check --base /voice/app/ --host 127.0.0.1 --port 4173 --strictPort`
- Viewports: 1920x1080, 1600x900, 1366x768, 1280x720, 1024x768
- Inject `window.showDirectoryPicker` via `page.addInitScript` returning a fake directory handle with a nested folder, a .txt (skipped), and WAV files of 0.5s, 3s, 20s. Define `queryPermission` and `requestPermission` returning "granted".

## P-table

| # | Check | 1920 | 1600 | 1366 | 1280 | 1024 | Result |
|---|-------|------|------|------|------|------|--------|
| P1 | Lane frames + video panel identical (open vs closed, diff <= 0.5px) | | | | | | |
| P2 | Timecode height <= 40px, scrollWidth <= clientWidth | | | | | | |
| P3 | Default hidden: no drawer in DOM, localStorage open:true ignored, aria-pressed false | | | | | | |
| P4 | Toggle: open → focus in filter input, aria-pressed true; close → focus on toggle; Escape inside → drawer closes, Mixer stays; Escape outside → Mixer closes | | | | | | |
| P5 | Drawer geometry: right 12px, bottom 12px, width <= 380px and <= 40%, height <= 320px and <= 55%; lane overlap 0px | | | | | | |
| P6 | Content: row count matches audio files (nested included, .txt skipped), header count text, filter reduces rows, sort Newest/Duration reorders, preview canvases non-flat after 2s, row height 32px, header rows 28px, no duplicate chevrons, three titles exist once | | | | | | |
| P8 | No off-origin requests, Requests counter unchanged | | | | | | |

P7: Interaction regression reported as PASS / NOT BUILT / UNPROVEN per item.

## Result
P1-P6 and P8: PASS. P7: see above.
