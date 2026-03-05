/**
 * routes/quiz.js — POST /quiz
 *
 * Body: { doc_id, count?, score_ratio? }
 *   count      — number of questions (default 5)
 *   score_ratio — 0–1 float: user's current accuracy, drives difficulty
 *
 * Response: Array of MCQ objects
 */
const express = require('express');
const { generateQuiz } = require('../services/quizService');

const router = express.Router();

router.post('/', async (req, res) => {
  const { doc_id, count = 5, score_ratio = 0 } = req.body;
  if (!doc_id) return res.status(400).json({ error: 'doc_id is required' });

  try {
    const questions = await generateQuiz(doc_id, Number(count), Number(score_ratio));
    res.json({ questions, difficulty: score_ratio >= 0.8 ? 'hard' : score_ratio >= 0.5 ? 'medium' : 'easy' });
  } catch (err) {
    console.error('❌ Quiz error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
