/**
 * services/chunkService.js — Clean OCR text and split into overlapping chunks
 */

const CHUNK_SIZE_WORDS = 350; // target words per chunk
const OVERLAP_WORDS = 50;     // overlap between consecutive chunks

/**
 * Clean raw OCR text:
 * - Collapse multiple spaces/newlines
 * - Remove non-printable characters
 * - Trim edges
 *
 * @param {string} text
 * @returns {string}
 */
function cleanText(text) {
  return text
    .replace(/[^\x20-\x7E\n]/g, ' ') // keep printable ASCII + newlines
    .replace(/[ \t]+/g, ' ')          // collapse horizontal whitespace
    .replace(/\n{3,}/g, '\n\n')       // max two consecutive newlines
    .replace(/^\s+|\s+$/g, '')        // trim
    .replace(/- \n/g, '')             // rejoin hyphenated line-breaks
    .replace(/\n(?=[a-z])/g, ' ');    // join lines that continue sentences
}

/**
 * Split a string into overlapping word-based chunks.
 *
 * @param {string} text
 * @param {number} chunkSize
 * @param {number} overlap
 * @returns {string[]}
 */
function splitIntoChunks(text, chunkSize = CHUNK_SIZE_WORDS, overlap = OVERLAP_WORDS) {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    chunks.push(words.slice(start, end).join(' '));
    if (end === words.length) break;
    start += chunkSize - overlap;
  }

  return chunks;
}

/**
 * Process an array of OCR page results into clean, labelled chunks.
 *
 * @param {Array<{ page: number, text: string }>} ocrResults
 * @param {string} docId
 * @returns {Array<{ id: string, doc_id: string, page: number, text: string }>}
 */
function createChunks(ocrResults, docId) {
  const allChunks = [];

  for (const { page, text } of ocrResults) {
    const cleaned = cleanText(text);
    if (!cleaned || cleaned.split(/\s+/).length < 5) continue; // skip near-empty pages

    const pageChunks = splitIntoChunks(cleaned);

    pageChunks.forEach((chunkText, idx) => {
      allChunks.push({
        id: `${docId}_p${page}_c${idx + 1}`,
        doc_id: docId,
        page,
        text: chunkText,
      });
    });
  }

  return allChunks;
}

module.exports = { createChunks, cleanText };
