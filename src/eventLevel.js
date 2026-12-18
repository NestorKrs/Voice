// Classify one log line as an error or an info message. Pure: no DOM, no I/O.
const ERROR_WORDS = /\b(fail(ed|ure|s)?|error|could not|couldn't|cannot|can't|unable|denied|blocked|invalid|not found|unavailable|timed out|rejected|refused|cap reached|limit reached|exceeded|too (long|large|big))\b/i;

export function eventLevel(message) {
  if (typeof message !== 'string') return 'info';
  return ERROR_WORDS.test(message) ? 'error' : 'info';
}

export default eventLevel;