// The empty-video strip: a narrow dashed strip beside the lanes that opens
// the file picker on click, Enter/Space or a drop, and loads one video at
// once. The panel owns the object URL and the load; this strip owns the
// picker, the drag highlight and the rejection title.
import { useRef, useState } from 'react';
import { VIDEO_EXTENSIONS, videoRejection } from './mixVideo.js';

const isFileDrag = (event) => {
  const types = Array.from(event.dataTransfer?.types || []);
  return types.includes('Files') || types.includes('application/x-voice-browser');
};

export function VideoStrip({ onLoad, onReject, style }) {
  const inputRef = useRef(null);
  const [title, setTitle] = useState('Load video');
  const [dropActive, setDropActive] = useState(false);
  const dragDepthRef = useRef(0);

  const openPicker = () => {
    if (inputRef.current) inputRef.current.click();
  };

  const acceptFiles = async (files) => {
    const fileList = files || [];
    if (fileList.length !== 1) {
      const reason = 'Drop one video file at a time.';
      setTitle(reason);
      onReject(reason);
      return;
    }
    const file = fileList[0];
    const reason = videoRejection(file.name, file.size);
    if (reason) {
      setTitle(reason);
      onReject(reason);
      return;
    }
    setTitle('Load video');
    await onLoad(file);
  };

  const onFileChange = (event) => {
    // Copy the FileList before resetting the input: the list is live and
    // input.value = '' empties it, which used to report zero files.
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    acceptFiles(files);
  };

  const dragHandlers = {
    onDragEnter: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current += 1;
      setDropActive(true);
    },
    onDragOver: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = 'copy';
    },
    onDragLeave: (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDropActive(false);
    },
    onDrop: async (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = 0;
      setDropActive(false);
      await acceptFiles(event.dataTransfer.files);
    },
  };

  return (
    <button
      type="button"
      className={'video-strip' + (dropActive ? ' video-strip-drop-active' : '')}
      style={style}
      onClick={openPicker}
      title={title}
      aria-label="Load video"
      {...dragHandlers}
    >
      <span aria-hidden="true">VIDEO</span>
      <input ref={inputRef} type="file" accept={VIDEO_EXTENSIONS.join(',')} style={{ display: 'none' }} onChange={onFileChange} />
    </button>
  );
}