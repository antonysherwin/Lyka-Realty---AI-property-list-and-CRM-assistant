/**
 * streamText.ts
 * High-reliability text merger for real-time speech-to-text and AI transcription streams.
 * Handles both delta streaming chunks and cumulative streaming chunks without repeating words or truncating text.
 */

export function mergeStreamText(currentText: string, incomingChunk: string): string {
  if (!incomingChunk) return currentText || '';
  if (!currentText) return incomingChunk.trim();

  const current = currentText.trim();
  const incoming = incomingChunk.trim();

  if (!incoming) return currentText;
  if (!current) return incoming;

  // 1. Exact match or incoming is already contained at the end
  if (current === incoming || current.endsWith(incoming)) {
    return currentText;
  }

  // 2. Cumulative stream: incoming starts with current (or current starts with incoming)
  if (incoming.toLowerCase().startsWith(current.toLowerCase())) {
    return incomingChunk;
  }

  // If current starts with incoming and is longer, current is already further ahead
  if (current.toLowerCase().startsWith(incoming.toLowerCase())) {
    return currentText;
  }

  // 3. Word-based overlap detection (e.g. current = "Hello how", incoming = "how are you")
  const currentWords = current.split(/\s+/);
  const incomingWords = incoming.split(/\s+/);

  const maxWordsToCheck = Math.min(currentWords.length, incomingWords.length);
  for (let matchLen = maxWordsToCheck; matchLen > 0; matchLen--) {
    const currentEnd = currentWords.slice(-matchLen).join(' ').toLowerCase();
    const incomingStart = incomingWords.slice(0, matchLen).join(' ').toLowerCase();

    if (currentEnd === incomingStart) {
      // Suffix of incoming starting after matchLen words
      const nonOverlappingWords = incomingWords.slice(matchLen).join(' ');
      if (!nonOverlappingWords) return currentText;
      return currentText + ' ' + nonOverlappingWords;
    }
  }

  // 4. Character-based partial overlap detection
  const maxCharOverlap = Math.min(current.length, incoming.length, 30);
  for (let len = maxCharOverlap; len >= 3; len--) {
    const suffix = current.slice(-len).toLowerCase();
    const prefix = incoming.slice(0, len).toLowerCase();
    if (suffix === prefix) {
      const nonOverlapping = incomingChunk.trim().slice(len);
      if (!nonOverlapping) return currentText;
      const needsSpace = !currentText.endsWith(' ') && !nonOverlapping.startsWith(' ');
      return currentText + (needsSpace ? ' ' : '') + nonOverlapping;
    }
  }

  // 5. Delta chunk: append with appropriate spacing/punctuation
  const firstChar = incoming.charAt(0);
  const isPunctuation = [',', '.', '!', '?', ';', ':'].includes(firstChar);

  if (isPunctuation) {
    return currentText.trimEnd() + incomingChunk;
  }

  const needsSpace = !currentText.endsWith(' ') && !incomingChunk.startsWith(' ');
  return currentText + (needsSpace ? ' ' : '') + incomingChunk;
}
