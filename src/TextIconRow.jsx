export function TextIconRow({ fileInputRef, handleLoadFile }) {
  return <input ref={fileInputRef} type="file" accept=".txt,.md,text/plain" style={{ display: 'none' }} onChange={handleLoadFile} />;
}