// Studio tabs and download rules — pure, no DOM.
// Task 2 of batch 20261211-1.

export const STUDIO_TABS = ['clips', 'mix'];

/**
 * Returns the active tab id from editorOpen/mixerOpen booleans.
 * 'clips' when only editorOpen, 'mix' when only mixerOpen, else null.
 */
export function studioTab({ editorOpen, mixerOpen }) {
  if (editorOpen && !mixerOpen) return 'clips';
  if (mixerOpen && !editorOpen) return 'mix';
  return null;
}

/**
 * Returns the other tab id, or null for unknown input.
 */
export function otherTab(tab) {
  if (tab === 'clips') return 'mix';
  if (tab === 'mix') return 'clips';
  return null;
}

/**
 * Returns { selected, disabled, title } for a tab button.
 * selected = tab === active
 * For the active tab: disabled=false, title=""
 * For the other tab: disabled when its reason is non-empty, title = that reason
 */
export function tabState({ tab, active, clipsReason, mixReason }) {
  const selected = tab === active;
  if (selected) return { selected: true, disabled: false, title: '' };
  const reason = tab === 'clips' ? clipsReason : tab === 'mix' ? mixReason : '';
  return { selected: false, disabled: Boolean(reason), title: reason };
}

/**
 * Returns { label, disabled, title } for the Download button.
 * tab 'clips': disabled when clipsReason non-empty, title = clipsReason,
 *   else selectedCount > 0 ? "Download the selected clips" : "Download all clips"
 * tab 'mix': title = mixReason when non-empty,
 *   else "Download the mix as WAV" or "Download the mix as MP3" by format ('mp3' or 'wav', anything else counts as wav)
 * any other tab: disabled with title "Open the Clips or Mix tab first."
 */
export function studioDownload({ tab, clipsReason, mixReason, selectedCount, format }) {
  if (tab === 'clips') {
    if (clipsReason) return { label: 'Download', disabled: true, title: clipsReason };
    return {
      label: 'Download',
      disabled: false,
      title: selectedCount > 0 ? 'Download the selected clips' : 'Download all clips',
    };
  }
  if (tab === 'mix') {
    if (mixReason) return { label: 'Download', disabled: true, title: mixReason };
    const isMp3 = format === 'mp3';
    return {
      label: 'Download',
      disabled: false,
      title: isMp3 ? 'Download the mix as MP3' : 'Download the mix as WAV',
    };
  }
  return { label: 'Download', disabled: true, title: 'Open the Clips or Mix tab first.' };
}