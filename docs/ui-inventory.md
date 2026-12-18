# UI style inventory (batch 20261218-1, task 1, read-only)

## a) Custom properties (name: scope, value)
src/theme.css :root lines 4-22, 19: --bg-app #141824; --bg-panel #1a1f2c; --bg-card #202636; --bg-raised #283042; --line #313a4d; --text #e6e9f0; --muted #8d97ab; --accent #4fa9a2; --accent-hover #62bdb5; --accent-fill rgba(79, 169, 162, 0.16); --coral #ff6f6f; --coral-fill rgba(255, 111, 111, 0.16); --bg #141824; --panel #1a1f2c; --accent-text #79c7c0; --danger #c9605f; --disabled #1c2023; --ease 0.25s ease; --font 'JetBrains Mono', ui-monospace, 'Cascadia Mono', monospace
src/App.css scoped: .drawer (line 85) --danger #c9605f; .pill-slider (235) --thumb 16px, --pill 46px; .playerbar .slider-seek (237) --pill 54px; .clip-editor (309) --clip-dot-col 16px, --clip-list-pad 12px, --clip-scrollbar 8px, --clip-row-hl rgba(79, 169, 162, 0.32), --clip-delete-col 64px; .mixer-panel (328) --mixer-coral var(--coral), --mixer-readout-height 34px, --mixer-ruler-height 20px, --mixer-collapsed-height 96px; @media 768 .pill-slider (794) --thumb 20px

## b) Colour literals outside custom-property declarations
src/theme.css: 0 (every hex/rgb value there sits in a custom property). src/App.css: 23. 25 most frequent: #000 x4 | #fff x3 | #e27e7e x3 | #182322 x2 | #3f8f6a x1 | #c9ad5b x1 | #c9605f x1 | #2c3036 x1 | #1f3a2a x1 | #7ee2a8 x1 | #3a3320 x1 | #e2c97e x1 | #3a2020 x1 | #79c7c0 x1 | #171a1d x1. No rgb() and no hsl() literals outside declarations.

## c) Literals equal to a :root variable value (ignoring case and spaces)
#c9605f = --danger | 1 use | border-left-color (.chunk-row.failed, App.css:40)
#79c7c0 = --accent-text | 1 use | color (.grip, App.css:202)
Nothing else in either file equals a :root value, including #141824/#1a1f2c which appear only inside declarations.

## d) Fonts
font-family values: monospace x1 (shortcuts-panel kbd, App.css:656) | var(--font) x2 (clip-time App.css:531, clip-list App.css:537) | 'JetBrains Mono' x1 (theme.css:1 @font-face). body uses the font shorthand at theme.css:26 (13px/1.5 var(--font)).
@font-face: theme.css:1, src url('../font/variable/JetBrainsMono[wght].ttf') format('truetype'), font-weight 100 800, font-style normal, font-display swap.
font/ contains only variable/JetBrainsMono[wght].ttf (303144 bytes). font/InstrumentSans.ttf ABSENT (ls: No such file or directory).

## e) Distinct values
border-radius: 6px x23 | 4px x16 | 50% x13 | 8px x9 | 999px x5 | 10px x3 | 2px x3 | 3px x2 | 1px x1 | 0 x1 | 6px 0 0 6px x1 | 0 4px 4px 0 x1
font-size: 12px x45 | 11px x44 | 13px x11 | 10px x6 | 16px x4 | 15px x2 | 14px x2 | clamp(9px, 3.4cqw, 22px) x1 | 19px x1 | 16px !important x1
box-shadow: inset 0 0 0 2px var(--mixer-coral) x2 | none x1 | inset 4px 0 0 var(--accent) x1 | inset -4px 0 0 var(--accent) x1 | inset 0 0 0 1px var(--accent) x1 | 0 8px 24px rgba(0, 0, 0, 0.3) x1 | 0 0 0 2px var(--bg) x1 | 0 0 0 1px var(--accent) x1 | 0 0 0 1px var(--coral) x1

## f) Family first selector and file
.btn-primary App.css:120 .drawer .btn-primary | .btn-secondary App.css:121 | .btn-danger App.css:122 | .icon-btn App.css:47 | .start-btn App.css:29 (.start-btn.start-text-btn, display:none only) | .reader-card App.css:35 | .panel App.css:10 | panel head App.css:11 .panel-head, label class .panel-title App.css:12 and .reader-card .card-label App.css:36 | .slash-tabs App.css:617 (.slash-menu .slash-tabs, .slash-tabs.library-tabs) | Mixer/Clip editor switch App.css:224 .switch-view-btn (display/align only, no surface rule) | .pill-slider App.css:123 (.drawer .pill-slider) | .playerbar App.css:74 | Mixer Loop/Duck icon buttons: no Loop/Duck-named rule; shared on-state .mixer-lane-buttons .icon-btn.play-active App.css:76 (also .mixer-mix-row and .mixer-track-controls) | chunk row .chunk-row App.css:37, playing .chunk-row.playing App.css:41 | clip row .clip-row App.css:538, playing .clip-row.playing App.css:675 (shared with .library-row.playing) | slash menu popover .slash-menu App.css:616 | shortcuts panel popover .shortcuts-panel App.css:647 | status bar .statusbar App.css:81

## g) Transitions, animations, keyframes, reduced motion
Transitions: theme.css:27 button (border-color, background, color, var(--ease)); App.css:10 .panel (border-color, opacity); 37 .chunk-row (border-color); 43 .chunk-bar-fill (width .1s linear); 73 .bar (width); 74 .playerbar (max-height, opacity, padding, border-width, transform, visibility 0s 0s, 0.3s var(--ease)); 85 .drawer (transform .5s, visibility 0s .5s); 86 .drawer.open (transform .3s, visibility 0s 0s); 127 .drawer .slider (background); 128 .drawer .slider::before (transform); 169 .drawer .segmented-text-button (all); 202 .grip (opacity, color); 207 .col-handle::before (background); 215 .provider-select (border-color); 246 .job-toggle (border-color, color, box-shadow); 363 .mixer-browser-chevron (transform .1s ease); 548 .clip-delete (opacity); 557 .clip-select-all .slider (background); 558 .clip-select-all .slider::before (transform); 643 editor-mode chrome block (max-height, opacity, margin, padding, visibility); 673 .library-row (border-color, background, outline); 696 .columns (grid-template-columns .24s); 697 .columns > .panel (opacity .18s, transform .24s).
Animations/keyframes: App.css:44 .chunk-bar-fill.generating animation chunkbarslide 1.5s ease-in-out infinite; App.css:45 @keyframes chunkbarslide 0% width 0% to 100% width 100%.
transition:none / animation:none: App.css:288 .fullscreen-play (the required exemption).
Reduced motion: theme.css:59 one block `* { transition: none !important; animation: none !important; }`; App.css:710-712 one block `.columns, .columns > .panel { transition: none; }`.

## h) Colours hard-coded in JS/JSX (file: count)
src/MixerVideo.jsx 2 (lines 218-219 fallback '#4fa9a2' and '#888888') | src/clipDraw.js 8 (lines 85-86, 93-94, 114-115, 136-137, all '#ff6f6f').

## i) Test files that read src/App.css or src/theme.css (83)
tests/clipEditorSource.test.mjs tests/clipRowPlaySource.test.mjs tests/clipShortMarkSource.test.mjs tests/editorMixerSwitchSource.test.mjs tests/editorModeSource.test.mjs tests/fishVoiceRowSource.test.mjs tests/headerSwitchFrontPageSource.test.mjs tests/libraryLayoutSource.test.mjs tests/libraryReaderSource.test.mjs
tests/mixerBarHiddenSource.test.mjs tests/mixerBatch20261213_5Source.test.mjs tests/mixerBoxSelectSource.test.mjs tests/mixerBrowserErrorIconsSource.test.mjs tests/mixerBrowserFiveIdeasSource.test.mjs tests/mixerBrowserPreviewSource.test.mjs tests/mixerBrowserSource.test.mjs tests/mixerBrowserTreeSource.test.mjs tests/mixerChromeLayoutSource.test.mjs
tests/mixerDragKindGuardSource.test.mjs tests/mixerDragOffsetSource.test.mjs tests/mixerExportSource.test.mjs tests/mixerFadeDragSource.test.mjs tests/mixerFadeHandlesSource.test.mjs tests/mixerFadeStripSource.test.mjs tests/mixerFolderBesideSource.test.mjs tests/mixerFullWidthSource.test.mjs tests/mixerFullscreenSource.test.mjs tests/mixerFxButtonsSource.test.mjs
tests/mixerHeadGroupSource.test.mjs tests/mixerHeadSource.test.mjs tests/mixerHeaderButtonsSource.test.mjs tests/mixerLabelHeadSource.test.mjs tests/mixerLaneHeightSource.test.mjs tests/mixerLayoutFixSource.test.mjs tests/mixerLayoutLikeEditorSource.test.mjs tests/mixerLayoutSource.test.mjs tests/mixerLayoutWiringSource.test.mjs tests/mixerLoopHighlightSource.test.mjs
tests/mixerMiddlePanSource.test.mjs tests/mixerMixRowLaneHeightSource.test.mjs tests/mixerMusicButtonSource.test.mjs tests/mixerMusicDropSource.test.mjs tests/mixerMuteButtonSource.test.mjs tests/mixerMuteHighlightSource.test.mjs tests/mixerParitySource.test.mjs tests/mixerPreviewSource.test.mjs tests/mixerRangeSnapZoomSource.test.mjs tests/mixerRangeSource.test.mjs
tests/mixerRangeTintLoopShortcuts.test.mjs tests/mixerRangeUndoSource.test.mjs tests/mixerRangeWrapperSource.test.mjs tests/mixerReadabilitySource.test.mjs tests/mixerSfxEditSource.test.mjs tests/mixerSfxHintSource.test.mjs tests/mixerSfxLaneSource.test.mjs tests/mixerShellSource.test.mjs tests/mixerSliderMarkupSource.test.mjs tests/mixerSliderSizeSource.test.mjs
tests/mixerSnapWiringSource.test.mjs tests/mixerTimelineSource.test.mjs tests/mixerTrackHeadersSource.test.mjs tests/mixerTrackLayoutSource.test.mjs tests/mixerTrackRowsSource.test.mjs tests/mixerTrimHandlesSource.test.mjs tests/mixerVideoBoxSource.test.mjs tests/mixerVideoDockSource.test.mjs tests/mixerVideoLane.test.mjs tests/mixerVideoLayoutSource.test.mjs
tests/mixerVideoPanelSource.test.mjs tests/mixerVideoRailSource.test.mjs tests/mixerVideoSource.test.mjs tests/mixerVideoSplitSource.test.mjs tests/mixerVideoUiSource.test.mjs tests/mixerVideoWidthSource.test.mjs tests/mixerVisualSource.test.mjs tests/projectsUiSource.test.mjs tests/selectStyleSource.test.mjs
tests/shortcutsPanelSource.test.mjs tests/slashMenuSource.test.mjs tests/studioHeaderSource.test.mjs tests/studioTabsSource.test.mjs tests/studioTextDrawerSource.test.mjs tests/themeTokens.test.mjs

## Risks
- Task 2's rule is narrow: only whole-colour literals equal to a :root value swap to var(--). 23 literals in App.css exist, but 2 of them are the only hits in (c), so 2 replacements at most; anything with alpha (#182322, rgba stops, #000, #fff) must stay or the look changes and the batch's "no visual change" fails.
- Task 3 changes --bg-app, --bg-panel, --bg-raised, --line and --text, which tests/themeTokens.test.mjs pins exactly (lines 9-20); that test must be retargeted or the suite fails on a value the task deliberately changes.
- task 3 step 4 will find font/InstrumentSans.ttf absent, so --font-ui falls back to ui-sans-serif and the "chrome text is the sans font" live check cannot pass on this machine.
- 83 test files read App.css/theme.css, so a rule that moves, renames or removes a selector breaks several at once; retargeting must be done per test and named, and a new failure outside a CSS-pinning test halts the batch.
- The fullscreen and playerbar transitions are mandated to stay none/absent; any broad `transition: all` edit or a new universal transition would break that contract.
- .drawer declares --danger locally and .clip-editor/.mixer-panel declare local custom properties; Task 2 must never rewrite a declaration line or touch those scopes.
- Task 5 must not add a transition to .playerbar, .fullscreen-play or the fixed exit button; the App.css:74 and :288 lines are the anchors and must survive verbatim apart from the additions the task allows elsewhere.