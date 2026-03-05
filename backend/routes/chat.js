/**
 * routes/chat.js — POST /chat
 *
 * Request body:
 * {
 *   question : string        (required)
 *   doc_id   : string|null   (optional — filter to one document)
 *   history  : Array<{ role: 'user'|'assistant', content: string }>
 * }
 *
 * Response:
 * {
 *   answer     : string
 *   sources    : Array<{ page, text, score, doc_id, chunk_id }>
 *   confidence : number   (0–1)
 * }
 */
const express = require('express');
const { answerQuestion } = require('../services/ragService');

const router = express.Router();

router.post('/', async (req, res) => {
  const { question, doc_id, history = [] } = req.body;

  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'question is required' });
  }

  try {
    const result = await answerQuestion({
      question: question.trim(),
      docId: doc_id || null,
      history,
      topK: 5,
    });

    return res.json(result);
  } catch (err) {
    console.error('❌ Chat error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

/**
 * POST /chat/stream  — Server-Sent Events streaming version
 * Streams the LLM response token by token.
 */
const axios = require('axios');
const { getEmbedding } = require('../services/embeddingService');
const { search } = require('../qdrant/client');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const LLM_MODEL = process.env.OLLAMA_LLM_MODEL || 'gemma3:4b';

router.post('/stream', async (req, res) => {
  const { question, doc_id, history = [] } = req.body;
  if (!question?.trim()) return res.status(400).end('question required');

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const queryVector = await getEmbedding(question.trim());
    const hits = await search(queryVector, 5, doc_id || null);

    const context = hits.map((h) => `[Page ${h.payload.page}] ${h.payload.text}`).join('\n\n');

    const historyText = history
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `You are a study assistant answering questions based ONLY on the provided handwritten notes.
If the notes do not contain the answer, say exactly: "I don't have enough information in the notes."
If the user asks for a summary or general overview, summarize the provided context.

${historyText ? `Conversation so far:\n${historyText}\n` : ''}
Context from notes:
${context}

Question: ${question.trim()}

Answer:`;

    // Sources to send upfront before tokens arrive
    const seenPages = new Set();
    const sources = hits
      .filter((h) => { if (seenPages.has(h.payload.page)) return false; seenPages.add(h.payload.page); return true; })
      .map((h) => ({ page: h.payload.page, text: h.payload.text.slice(0, 200), score: parseFloat(h.score.toFixed(3)), doc_id: h.payload.doc_id }));

    const topScores = hits.slice(0, 3).map((h) => h.score);
    const confidence = topScores.length
      ? parseFloat((topScores.reduce((a, b) => a + b, 0) / topScores.length).toFixed(2))
      : 0;

    // Send metadata first
    send({ type: 'meta', sources, confidence });

    // Stream Ollama response
    const ollamaRes = await axios.post(
      `${OLLAMA_URL}/api/generate`,
      { model: LLM_MODEL, prompt, stream: true, options: { temperature: 0.2, num_predict: 512 } },
      { responseType: 'stream', timeout: 120_000 }
    );

    ollamaRes.data.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.response) send({ type: 'token', token: json.response });
          if (json.done) send({ type: 'done' });
        } catch (_) {}
      }
    });

    ollamaRes.data.on('end', () => res.end());
    ollamaRes.data.on('error', (e) => { send({ type: 'error', message: e.message }); res.end(); });
  } catch (err) {
    send({ type: 'error', message: err.message });
    res.end();
  }
});

module.exports = router;
