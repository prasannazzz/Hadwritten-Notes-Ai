/**
 * services/summaryService.js
 *
 * Retrieves ALL chunks for a document from Qdrant and asks the LLM
 * to produce a structured summary with key topics and takeaways.
 */
const axios = require('axios');
const { QdrantClient } = require('@qdrant/js-client-rest');

const OLLAMA_URL  = process.env.OLLAMA_URL  || 'http://localhost:11434';
const LLM_MODEL   = process.env.OLLAMA_LLM_MODEL || 'gemma3:4b';
const QDRANT_URL  = process.env.QDRANT_URL  || 'http://localhost:6333';
const COLLECTION  = process.env.QDRANT_COLLECTION || 'notes_collection';

const qdrant = new QdrantClient({ url: QDRANT_URL, checkCompatibility: false });

/**
 * Fetch all text chunks for a doc from Qdrant (scroll API).
 */
async function getAllChunks(docId) {
  let offset = null;
  const texts = [];

  do {
    const resp = await qdrant.scroll(COLLECTION, {
      filter: { must: [{ key: 'doc_id', match: { value: docId } }] },
      with_payload: true,
      with_vector: false,
      limit: 100,
      offset,
    });
    for (const pt of resp.points) {
      texts.push({ page: pt.payload.page, text: pt.payload.text });
    }
    offset = resp.next_page_offset ?? null;
  } while (offset != null);

  // Sort by page number
  texts.sort((a, b) => a.page - b.page);
  return texts;
}

/**
 * Generate a structured summary for a document.
 * Returns { summary, topics, keyPoints, pageCount }
 */
async function generateSummary(docId) {
  const chunks = await getAllChunks(docId);
  if (!chunks.length) throw new Error('No chunks found for this document.');

  const pageCount = Math.max(...chunks.map((c) => c.page));

  // Concatenate text (truncate to ~4000 words to fit in context)
  const allText = chunks
    .map((c) => `[Page ${c.page}] ${c.text}`)
    .join('\n\n')
    .split(' ')
    .slice(0, 4000)
    .join(' ');

  const prompt = `You are an expert study assistant. Analyse these handwritten notes and produce a structured summary.

Notes:
${allText}

Respond ONLY in the following JSON format (no extra text):
{
  "summary": "2-4 sentence overview of the entire document",
  "topics": ["topic1", "topic2", "topic3"],
  "keyPoints": [
    { "page": 1, "point": "concise key point" }
  ]
}`;

  const resp = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    { model: LLM_MODEL, prompt, stream: false, options: { temperature: 0.1, num_predict: 1024 } },
    { timeout: 180_000 }
  );

  const raw = resp.data.response?.trim() ?? '{}';

  // Extract JSON even if LLM wraps it in markdown code fences
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('LLM did not return valid JSON for summary.');

  const parsed = JSON.parse(jsonMatch[0]);
  return {
    summary:   parsed.summary   ?? 'Summary not available.',
    topics:    parsed.topics    ?? [],
    keyPoints: parsed.keyPoints ?? [],
    pageCount,
    chunkCount: chunks.length,
  };
}

module.exports = { generateSummary };
