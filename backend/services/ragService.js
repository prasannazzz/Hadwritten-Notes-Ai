/**
 * services/ragService.js — Core RAG pipeline
 *
 * Flow:
 *   user question
 *   → embed question (nomic-embed-text)
 *   → Qdrant cosine search (top 5 chunks)
 *   → build prompt with conversation history
 *   → call Ollama gemma3:4b
 *   → return { answer, sources, confidence }
 */
const axios = require('axios');
const { getEmbedding } = require('./embeddingService');
const { search } = require('../qdrant/client');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const LLM_MODEL = process.env.OLLAMA_LLM_MODEL || 'gemma3:4b';

/**
 * Build the prompt sent to the LLM.
 *
 * @param {string} context   - concatenated retrieved chunks
 * @param {string} question  - user's current question
 * @param {Array}  history   - previous conversation turns [{ role, content }]
 * @returns {string}
 */
function buildPrompt(context, question, history = []) {
  const historyText =
    history.length > 0
      ? history
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n')
      : '';

  return `You are a study assistant answering questions based ONLY on the provided handwritten notes.
If the notes do not contain the answer, say exactly: "I don't have enough information in the notes."
If the user asks for a summary or general overview, summarize the provided context.

${historyText ? `Conversation so far:\n${historyText}\n` : ''}
Context from notes:
${context}

Question: ${question}

Answer:`;
}

/**
 * Run the full RAG pipeline for a user question.
 *
 * @param {string}      question  - The user's question
 * @param {string|null} docId     - Optional: restrict search to this document
 * @param {Array}       history   - Prior conversation messages
 * @param {number}      topK      - Number of chunks to retrieve
 * @returns {Promise<{ answer: string, sources: Array, confidence: number }>}
 */
async function answerQuestion({ question, docId = null, history = [], topK = 5 }) {
  // 1. Embed the query
  const queryVector = await getEmbedding(question);

  // 2. Search Qdrant for similar chunks
  const hits = await search(queryVector, topK, docId);

  if (!hits.length) {
    return {
      answer: "I don't have enough information in the notes.",
      sources: [],
      confidence: 0,
    };
  }

  // 3. Build context from retrieved chunks
  const context = hits
    .map((h, i) => `[Page ${h.payload.page}] ${h.payload.text}`)
    .join('\n\n');

  // 4. Compute confidence — average of top-3 scores, clamped 0–1
  const topScores = hits.slice(0, 3).map((h) => h.score);
  const confidence = parseFloat(
    (topScores.reduce((a, b) => a + b, 0) / topScores.length).toFixed(2)
  );

  // 5. Build LLM prompt
  const prompt = buildPrompt(context, question, history);

  // 6. Call Ollama /api/generate (non-streaming, wait for full response)
  let answer = '';
  try {
    const response = await axios.post(
      `${OLLAMA_URL}/api/generate`,
      {
        model: LLM_MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.2,  // low temp for factual retrieval
          num_predict: 512,
        },
      },
      { timeout: 120_000 } // 2-minute timeout for large models
    );
    answer = response.data.response?.trim() ?? '';
  } catch (err) {
    console.error('❌ Ollama generation error:', err.message);
    throw new Error(`LLM error: ${err.message}`);
  }

  // 7. Format sources (deduplicate by page)
  const seenPages = new Set();
  const sources = hits
    .filter((h) => {
      if (seenPages.has(h.payload.page)) return false;
      seenPages.add(h.payload.page);
      return true;
    })
    .map((h) => ({
      page: h.payload.page,
      text: h.payload.text.slice(0, 200) + (h.payload.text.length > 200 ? '…' : ''),
      score: parseFloat(h.score.toFixed(3)),
      doc_id: h.payload.doc_id,
      chunk_id: h.payload.chunk_id,
    }));

  return { answer, sources, confidence };
}

module.exports = { answerQuestion };
