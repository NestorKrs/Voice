// Pure tree model for the Mixer folder panel. No DOM, no Date.
// loaded is { [dirId]: [{ name, kind }] } with '' as the root folder.
import { isAudioName, sortEntries, filterEntries, capEntries } from './mixBrowse.js';

export function nodeId(parentId, name) {
  return parentId ? parentId + '/' + name : name;
}

export function parentOf(id) {
  const text = String(id == null ? '' : id);
  const at = text.lastIndexOf('/');
  return at === -1 ? '' : text.slice(0, at);
}

export function toggleExpanded(expanded, id) {
  const list = Array.isArray(expanded) ? expanded : [];
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

const hasLoaded = (loaded, id) => Object.prototype.hasOwnProperty.call(loaded, id);

function walkNoQuery(loaded, expanded, dirId, depth, rows) {
  const raw = Array.isArray(loaded[dirId]) ? loaded[dirId] : [];
  const { entries, hidden } = capEntries(sortEntries(filterEntries(raw, '')));
  for (const entry of entries) {
    const id = nodeId(dirId, entry.name);
    if (entry.kind === 'directory') {
      const isExpanded = expanded.includes(id);
      const isLoaded = hasLoaded(loaded, id);
      rows.push({ id, name: entry.name, kind: 'directory', depth, expanded: isExpanded, loaded: isLoaded });
      if (isExpanded && !isLoaded) {
        rows.push({ id: id + '#loading', name: 'Loading...', kind: 'loading', depth: depth + 1, expanded: false, loaded: false });
      } else if (isExpanded && isLoaded) {
        const childRaw = Array.isArray(loaded[id]) ? loaded[id] : [];
        const childCount = capEntries(sortEntries(filterEntries(childRaw, ''))).entries.length;
        if (childCount === 0) {
          rows.push({ id: id + '#empty', name: 'No audio files here.', kind: 'empty', depth: depth + 1, expanded: false, loaded: true });
        } else {
          walkNoQuery(loaded, expanded, id, depth + 1, rows);
        }
      }
    } else {
      rows.push({ id, name: entry.name, kind: 'file', depth, expanded: false, loaded: false });
    }
  }
  if (hidden > 0) {
    rows.push({ id: dirId + '#more', name: hidden + ' more not shown. Use the filter.', kind: 'more', depth, expanded: false, loaded: false, hidden });
  }
}

function anyShowingChild(loaded, dirId, q) {
  const raw = Array.isArray(loaded[dirId]) ? loaded[dirId] : [];
  return raw.some((entry) => entryShows(loaded, dirId, entry, q));
}

function entryShows(loaded, parentId, entry, q) {
  if (!entry || entry.name == null) return false;
  const name = String(entry.name);
  if (entry.kind === 'directory') {
    if (name.toLowerCase().includes(q)) return true;
    const id = nodeId(parentId, name);
    return hasLoaded(loaded, id) && anyShowingChild(loaded, id, q);
  }
  return isAudioName(name) && name.toLowerCase().includes(q);
}

function walkQuery(loaded, dirId, depth, q, rows) {
  const raw = Array.isArray(loaded[dirId]) ? loaded[dirId] : [];
  const showing = raw.filter((entry) => entryShows(loaded, dirId, entry, q));
  const { entries, hidden } = capEntries(sortEntries(showing));
  for (const entry of entries) {
    const id = nodeId(dirId, entry.name);
    if (entry.kind === 'directory') {
      const isLoaded = hasLoaded(loaded, id);
      const hasShowingChild = isLoaded && anyShowingChild(loaded, id, q);
      rows.push({ id, name: entry.name, kind: 'directory', depth, expanded: hasShowingChild, loaded: isLoaded });
      if (hasShowingChild) walkQuery(loaded, id, depth + 1, q, rows);
    } else {
      rows.push({ id, name: entry.name, kind: 'file', depth, expanded: false, loaded: false });
    }
  }
  if (hidden > 0) {
    rows.push({ id: dirId + '#more', name: hidden + ' more not shown. Use the filter.', kind: 'more', depth, expanded: false, loaded: false, hidden });
  }
}

export function flattenRows({ loaded, expanded, query } = {}) {
  const safeLoaded = loaded && typeof loaded === 'object' ? loaded : {};
  if (!hasLoaded(safeLoaded, '')) return [];
  const exp = Array.isArray(expanded) ? expanded : [];
  const q = query == null ? '' : String(query).trim().toLowerCase();
  const rows = [];
  if (!q) walkNoQuery(safeLoaded, exp, '', 0, rows);
  else walkQuery(safeLoaded, '', 0, q, rows);
  return rows;
}

export function typeJump(rows, index, text) {
  const q = text == null ? '' : String(text).toLowerCase();
  if (!q || !Array.isArray(rows) || rows.length === 0) return null;
  const start = Number.isInteger(index) && index >= 0 && index < rows.length ? index + 1 : 0;
  for (let step = 0; step < rows.length; step += 1) {
    const i = (start + step) % rows.length;
    const row = rows[i];
    if (FOCUSABLE(row) && String(row.name || '').toLowerCase().startsWith(q)) return { focus: i };
  }
  return null;
}

const FOCUSABLE = (row) => row && (row.kind === 'directory' || row.kind === 'file');

export function keyAction(rows, index, key) {
  if (!Array.isArray(rows) || !Number.isInteger(index) || index < 0 || index >= rows.length) return null;
  const row = rows[index];
  if (key === 'ArrowDown') {
    for (let i = index + 1; i < rows.length; i += 1) if (FOCUSABLE(rows[i])) return { focus: i };
    return { focus: index };
  }
  if (key === 'ArrowUp') {
    for (let i = index - 1; i >= 0; i -= 1) if (FOCUSABLE(rows[i])) return { focus: i };
    return { focus: index };
  }
  if (key === 'Home') {
    for (let i = 0; i < rows.length; i += 1) if (FOCUSABLE(rows[i])) return { focus: i };
    return null;
  }
  if (key === 'End') {
    for (let i = rows.length - 1; i >= 0; i -= 1) if (FOCUSABLE(rows[i])) return { focus: i };
    return null;
  }
  if (key === 'ArrowRight') {
    if (!row || row.kind !== 'directory') return null;
    if (!row.expanded) return { expand: row.id };
    for (let i = index + 1; i < rows.length; i += 1) {
      if (FOCUSABLE(rows[i])) return rows[i].depth > row.depth ? { focus: i } : null;
    }
    return null;
  }
  if (key === 'ArrowLeft') {
    if (row && row.kind === 'directory' && row.expanded) return { collapse: row.id };
    if (!row || row.depth === 0) return null;
    for (let i = index - 1; i >= 0; i -= 1) {
      if (FOCUSABLE(rows[i]) && rows[i].depth === row.depth - 1) return { focus: i };
    }
    return null;
  }
  return null;
}
