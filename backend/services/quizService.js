/**
 * services/quizService.js
 *
 * Generates adaptive MCQ (Multiple Choice Questions) from the document's chunks.
 * Adaptive logic: easy → medium → hard based on the user's running score.
 */
const axios = require('axios');
const { QdrantClient } = require('@qdrant/js-client-rest');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const LLM_MODEL  = process.env.OLLAMA_LLM_MODEL || 'gemma3:4b';
const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';
const COLLECTION = process.env.QDRANT_COLLECTION || 'notes_collection';

const qdrant = new QdrantClient({ url: QDRANT_URL, checkCompatibility: false });

/** Fetch a random sample of chunks for quiz generation */
async function getRandomChunks(docId, limit = 10) {
  // Scroll all chunks then randomly sample
  let offset = null;
  const all = [];
  do {
    const resp = await qdrant.scroll(COLLECTION, {
      filter: { must: [{ key: 'doc_id', match: { value: docId } }] },
      with_payload: true,
      with_vector: false,
      limit: 100,
      offset,
    });
    all.push(...resp.points);
    offset = resp.next_page_offset ?? null;
  } while (offset != null);

  // Shuffle and pick
  const shuffled = all.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, limit).map((p) => ({ page: p.payload.page, text: p.payload.text }));
}

/**
 * Map a user's score ratio (correct / total) to a difficulty label.
 * @param {number} score 0–1
 * @returns {'easy'|'medium'|'hard'}
 */
function adaptiveDifficulty(score) {
  if (score >= 0.8) return 'hard';
  if (score >= 0.5) return 'medium';
  return 'easy';
}

/**
 * Generate MCQ questions from the document.
 *
 * @param {string} docId
 * @param {number} count      — number of questions (default 5)
 * @param {number} scoreRatio — 0–1, user's current performance; drives difficulty
 * @returns {Promise<Array<{ id, question, options, answer, explanation, difficulty, page }>>}
 */
async function generateQuiz(docId, count = 5, scoreRatio = 0) {
  const difficulty = adaptiveDifficulty(scoreRatio);
  const chunks = await getRandomChunks(docId, count * 2);

  if (!chunks.length) throw new Error('No content found to generate quiz from.');

  const context = chunks
    .map((c) => `[Page ${c.page}] ${c.text}`)
    .join('\n\n')
    .split(' ')
    .slice(0, 3000)
    .join(' ');

  const difficultyGuide = {
    easy:   'Ask straightforward definition or recall questions.',
    medium: 'Ask application or comparison questions.',
    hard:   'Ask analysis, inference, or multi-concept questions.',
  };

  const prompt = `You are a teacher creating a quiz from student handwritten notes.

Difficulty: ${difficulty.toUpperCase()} — ${difficultyGuide[difficulty]}

Notes:
${context}

Generate exactly ${count} multiple-choice questions.
Respond ONLY in this JSON array format (no extra text):
[
  {
    "id": 1,
    "question": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "answer": "A",
    "explanation": "Brief explanation why this is correct",
    "difficulty": "${difficulty}",
    "page": 1
  }
]`;

  const resp = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    { model: LLM_MODEL, prompt, stream: false, options: { temperature: 0.4, num_predict: 2048 } },
    { timeout: 180_000 }
  );

  const raw = resp.data.response?.trim() ?? '[]';
  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('LLM did not return valid JSON for quiz.');

  const questions = JSON.parse(jsonMatch[0]);
  return questions.map((q, i) => ({ ...q, id: i + 1 }));
}

module.exports = { generateQuiz, adaptiveDifficulty };
