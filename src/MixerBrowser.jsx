import { useRef, useState } from 'react';
import { sortEntries, filterEntries, capEntries, toggleSelection } from './mixBrowse.js';

// Read-only folder browser for the Mixer. Folders are read lazily on expand;
// a file is only read (getFile) at button or drag-drop time. This panel
// never writes and never makes a network request.
export default function MixerBrowser({ logEvent, dragRef, onUseAsMusic, onAddEffect, onError }) {
  const [rootName, setRootName] = useState('');
  const [nodes, setNodes] = useState([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState('');
  const handlesRef = useRef(new Map());
  const dragSeqRef = useRef(0);

  const canOpenFolders = typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';

  const fail = (message) => {
    setError(message);
    if (onError) onError(message);
  };

  const getFileSafe = async (handle, name) => {
    try {
      return await handle.getFile();
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser file failed: ' + name + ' ' + message);
      return null;
    }
  };

  const readDirectory = async (handle, parentId) => {
    const list = [];
    for await (const entry of handle.values()) {
      const id = parentId + '/' + entry.name;
      handlesRef.current.set(id, entry);
      list.push({
        id,
        name: entry.name,
        kind: entry.kind === 'directory' ? 'directory' : 'file',
        handle: entry,
        children: null,
        expanded: false,
      });
    }
    return list;
  };

  const openFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'read' });
      const list = await readDirectory(handle, handle.name);
      setRootName(handle.name);
      setNodes(list);
      setSelected([]);
      setQuery('');
      setError('');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser open failed: ' + message);
    }
  };

  const updateNode = (list, target, updater) => list.map((node) => {
    if (node.handle === target) return updater(node);
    if (node.children) return { ...node, children: updateNode(node.children, target, updater) };
    return node;
  });

  const toggleFolder = async (node) => {
    if (node.expanded) {
      setNodes((prev) => updateNode(prev, node.handle, (n) => ({ ...n, expanded: false })));
      return;
    }
    if (node.children) {
      setNodes((prev) => updateNode(prev, node.handle, (n) => ({ ...n, expanded: true })));
      return;
    }
    try {
      const children = await readDirectory(node.handle, node.id);
      setNodes((prev) => updateNode(prev, node.handle, (n) => ({ ...n, expanded: true, children })));
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      fail(message);
      logEvent('Mixer browser folder failed: ' + node.name + ' ' + message);
    }
  };

  const selectedHandles = () => selected
    .map((id) => handlesRef.current.get(id))
    .filter(Boolean);

  const onFileDragStart = (node) => (event) => {
    const handles = selected.includes(node.id) ? selectedHandles() : [node.handle];
    if (handles.length === 0) return;
    dragSeqRef.current += 1;
    dragRef.current = { handles, at: dragSeqRef.current };
    event.dataTransfer.setData('application/x-voice-browser', String(dragSeqRef.current));
    event.dataTransfer.effectAllowed = 'copy';
  };

  const useAsMusic = (node) => async (event) => {
    event.stopPropagation();
    const file = await getFileSafe(node.handle, node.name);
    if (file) onUseAsMusic(file);
  };

  const addAsEffect = (node) => async (event) => {
    event.stopPropagation();
    const handles = selected.includes(node.id) && selectedHandles().length > 0 ? selectedHandles() : [node.handle];
    const files = [];
    for (const handle of handles) {
      const file = await getFileSafe(handle, handle.name);
      if (file) files.push(file);
    }
    if (files.length > 0) onAddEffect(files);
  };

  const renderNode = (node, depth) => {
    if (node.kind === 'directory') {
      return (
        <div key={node.id}>
          <div
            className="mixer-browser-row mixer-browser-folder"
            style={{ paddingLeft: (depth * 14 + 6) + 'px' }}
            aria-expanded={node.expanded}
            onClick={() => toggleFolder(node)}
          >
            <span className="mixer-browser-caret">{node.expanded ? '▾' : '▸'}</span>
            <span className="mixer-browser-name" title={node.name}>{node.name}</span>
          </div>
          {node.expanded && node.children ? renderLevel(node.children, depth + 1) : null}
        </div>
      );
    }
    const isSelected = selected.includes(node.id);
    return (
      <div
        key={node.id}
        className={'mixer-browser-row' + (isSelected ? ' mixer-browser-row-selected' : '')}
        style={{ paddingLeft: (depth * 14 + 20) + 'px' }}
        draggable="true"
        onClick={(event) => setSelected((prev) => toggleSelection(prev, node.id, event.ctrlKey || event.metaKey || event.shiftKey))}
        onDragStart={onFileDragStart(node)}
      >
        <span className="mixer-browser-name" title={node.name}>{node.name}</span>
        <span className="mixer-browser-actions">
          <button type="button" className="icon-btn mixer-browser-action" title="Use as music" aria-label="Use as music" onClick={useAsMusic(node)}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg></button>
          <button type="button" className="icon-btn mixer-browser-action" title="Add as sound effect" aria-label="Add as sound effect" onClick={addAsEffect(node)}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></button>
        </span>
      </div>
    );
  };

  const renderLevel = (list, depth) => {
    const visible = sortEntries(filterEntries(list, query));
    const { entries: shown, hidden } = capEntries(visible);
    return (
      <>
        {shown.map((node) => renderNode(node, depth))}
        {hidden > 0 ? <div className="mixer-browser-more">{hidden + ' more not shown. Use the filter.'}</div> : null}
      </>
    );
  };

  return (
    <div className="mixer-browser">
      <div className="mixer-browser-head">
        <button
          type="button"
          disabled={!canOpenFolders}
          title={canOpenFolders ? undefined : 'This browser cannot open folders. Use Brave or Chrome.'}
          onClick={openFolder}
        >Open folder</button>
        <span className="mixer-browser-root" title={rootName}>{rootName || 'No folder open'}</span>
      </div>
      <input
        className="mixer-browser-filter"
        type="text"
        aria-label="Filter files"
        placeholder="Filter files"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {error ? <div className="mixer-browser-error" role="alert">{error}</div> : null}
      <div className="mixer-browser-list">
        {renderLevel(nodes, 0)}
      </div>
    </div>
  );
}
