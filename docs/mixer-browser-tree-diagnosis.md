# Mixer folder panel tree diagnosis (batch 20261209-3 task 1)

Step 0: ls src/MixerBrowser.jsx src/mixBrowse.js -> both exist, exit 0. grep browserOpen src/MixerPanel.jsx -> hits at 57,1429,1471,2289,2555-2559. grep mixBrowseTree|mixBrowseStore src tests -> exit 1, nothing.

B1) State shape: rootName/nodes/query/selected/error useState (MixerBrowser.jsx:8-12), handlesRef Map and dragSeqRef (13-14). nodes is a nested tree of {id,name,kind,handle,children,expanded} built by readDirectory (34-49); a directory's entries are keyed by id = parentId + '/' + entry.name (37), root children keyed by handle.name + '/' + name (54). UNPROVEN: live rendering.
B2) Short card: .mixer-body{align-items:flex-start} (App.css:324) stops the aside stretching; .mixer-browser has no height (325) and .mixer-browser-list has max-height:420px (330); JSX aside is sibling of .mixer-timeline inside .mixer-body (MixerPanel.jsx:2288-2290). One change: align-items:stretch on .mixer-body (the named B2 rule) plus flex:1/min-height:0 on the list makes it as tall as the timeline column. UNPROVEN live height.
B3) Directory read: `for await (const entry of handle.values())` (36), stores each child handle in handlesRef by id (38) and in node.handle (43); kept for later getFile via handlesRef/node.handle. Errors: openFolder catch shows exact message, AbortError silent (60-65); toggleFolder catch shows exact message and logs name+message (86-90).
B4) Filter: filterEntries (mixBrowse.js:26-35) keeps every directory always, files only if audio and name matches query; applied per loaded level in renderLevel (MixerBrowser.jsx:160). Loaded folders only; unloaded folders are never searched. UNPROVEN live.
B5) dragstart (97-104): dragRef.current={handles,at:dragSeqRef.current}, setData('application/x-voice-browser',String(seq)), effectAllowed='copy'. No dragend handler exists, so dragRef.current is NOT cleared on dragend. No setDragImage call. UNPROVEN live drag.
B6) isFileDrag (MixerPanel.jsx:509) = Files type OR isBrowserDrag (508, checks application/x-voice-browser). Panel dragenter/dragover/drop (540,547,553,559) and SFX dragenter (882) all gate on isFileDrag. Yes: music lane and SFX lane both accept the custom type today; no MixerPanel change needed for task 3g.
B7) Keyboard/tree: no onKeyDown/keydown, no role="tree"/"treeitem", no aria-level in MixerBrowser.jsx. aria-expanded={node.expanded} exists on folder rows (130); aria-labels only on buttons/filter (152-153,184). UNPROVEN: keyboard absence is by grep only.
B8) createProjectStore (projectStore.js:67-92): top-level openDatabase/read/write helpers, store {list,get,put,remove,clear}; write resolves only on tx.oncomplete (44), rejects with exact tx/request error (45-46,26). Test fake in tests/projectStore.test.mjs:8 builds controller opens/transactions, tx callbacks, holdCompletion pending check (181-191). A handle store can copy the injected-factory, open/read/write and tx-complete shapes. UNPROVEN real IndexedDB.
B9) Empty state: head row renders "Open folder" button (173-178) and root span `rootName || 'No folder open'` (179). Disabled title exact: 'This browser cannot open folders. Use Brave or Chrome.' (176) when !canOpenFolders.
B10) Toolbar toggle (MixerPanel.jsx:2555-2559): folder icon button, aria-pressed={browserOpen}, titles Show/Hide the folder panel, onClick toggles browserOpen. It has nothing to do with the "No folder open" text (that is MixerBrowser.jsx:179, shown whenever rootName is empty, even with panel open).

## Baseline
npm test: 1799 pass, 0 fail. Failing names: none.

## Proposal
1. New pure src/mixBrowseTree.js: nodeId/parentOf/toggleExpanded/flattenRows/keyAction reusing mixBrowse helpers; loaded map keyed by '' root.
2. Rewrite MixerBrowser.jsx (under 320 lines): stateless rows from flattenRows, lazy reads storing handles by nodeId, roving tabindex keyboard, dragstart ghost + dragend clear, empty state with dim line and Open folder.
3. CSS: .mixer-body stretch (B2 rule), aside 300px flex column, tree flex:1 overflow-y auto, 28px rows, chevron rotation, ghost off-screen; only .mixer-browser- selectors.
4. No MixerPanel change (B6) except browserOpen already in both draw deps (1429,1471).
5. Later tasks: IndexedDB handle store copied from projectStore shape; preview play with one Audio ref and revoke on every exit path.

## Stop conditions
Halt if MixerBrowser.jsx would exceed 320 lines (task 3) or 400 (task 5); if a forbidden file needs editing; if any anchor is not found exactly once; if a new test failure appears beyond the baseline above; if IndexedDB/permission/drag behaviour cannot be proven without a live browser (report UNPROVEN, do not guess).
