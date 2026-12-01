// Map a chunk index back to the character offset where that chunk starts in the
// RAW text. The chunker works on cleaned text (collapsed whitespace, trimmed
// lines), so the raw text can differ in whitespace; each chunk is matched by its
// first words with every whitespace run turned into \s+, searching forward from
// the end of the previous match so repeated sentences map to the right spot.

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The first up to 40 non-edge characters of a chunk, as a whitespace-tolerant
// pattern. Returns '' when the chunk has no non-whitespace characters.
function chunkHeadPattern(chunk) {
  const head = chunk.trim().slice(0, 40);
  if (head === '') return '';
  return escapeRegExp(head).replace(/\s+/g, '\\s+');
}

export function chunkStartInText(text, chunks, index) {
  if (typeof text !== 'string' || !Array.isArray(chunks)) return -1;
  if (!Number.isInteger(index) || index < 0 || index >= chunks.length) return -1;
  let from = 0;
  for (let i = 0; i <= index; i++) {
    const chunk = chunks[i];
    if (typeof chunk !== 'string') return -1;
    const pattern = chunkHeadPattern(chunk);
    if (pattern === '') return -1;
    const match = new RegExp(pattern).exec(text.slice(from));
    if (!match) return -1;
    const start = from + match.index;
    from = start + match[0].length;
    if (i === index) return start;
  }
  return -1;
}