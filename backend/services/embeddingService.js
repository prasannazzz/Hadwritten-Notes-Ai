/**
 * services/embeddingService.js — Generate text embeddings via Ollama nomic-embed-text
 */
const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text';

/**
 * Generate an embedding vector for a single text string.
 *
 * @param {string} text
 * @returns {Promise<number[]>} - 768-dim float array
 */
async function getEmbedding(text) {
  const response = await axios.post(`${OLLAMA_URL}/api/embeddings`, {
    model: EMBED_MODEL,
    prompt: text,
  });

  return response.data.embedding;
}

/**
 * Generate embeddings for an array of chunks.
 * Processes sequentially to avoid overwhelming Ollama.
 *
 * @param {Array<{ id: string, doc_id: string, page: number, text: string }>} chunks
 * @returns {Promise<Array<{ chunk: object, vector: number[] }>>}
 */
async function embedChunks(chunks) {
  const embedded = [];
  let count = 0;

  for (const chunk of chunks) {
    try {
      const vector = await getEmbedding(chunk.text);
      embedded.push({ chunk, vector });
      count++;
      if (count % 10 === 0) {
        console.log(`  📐 Embedded ${count}/${chunks.length} chunks…`);
      }
    } catch (err) {
      console.warn(`  ⚠️ Failed to embed chunk ${chunk.id}:`, err.message);
    }
  }

  console.log(`  ✅ Embedded ${embedded.length} chunks total`);
  return embedded;
}

module.exports = { getEmbedding, embedChunks };
