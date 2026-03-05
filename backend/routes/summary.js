/**
 * routes/summary.js — POST /summary
 *
 * Body: { doc_id: string }
 * Response: { summary, topics, keyPoints, pageCount, chunkCount }
 */
const express = require('express');
const { generateSummary } = require('../services/summaryService');

const router = express.Router();

router.post('/', async (req, res) => {
  const { doc_id } = req.body;
  if (!doc_id) return res.status(400).json({ error: 'doc_id is required' });

  try {
    const result = await generateSummary(doc_id);
    res.json(result);
  } catch (err) {
    console.error('❌ Summary error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
