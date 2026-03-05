/**
 * routes/report.js — POST /report
 *
 * Generates a branded PDF study report and returns it as a download.
 *
 * Body: { doc_id, filename? }
 * Response: PDF file (application/pdf)
 */
const express = require('express');
const { generateSummary } = require('../services/summaryService');
const { generateQuiz }    = require('../services/quizService');
const { generateReport }  = require('../services/reportService');

const router = express.Router();

router.post('/', async (req, res) => {
  const { doc_id, filename = 'notes' } = req.body;
  if (!doc_id) return res.status(400).json({ error: 'doc_id is required' });

  try {
    console.log(`\n📊 Generating report for ${doc_id}…`);

    // Run summary and quiz generation in parallel
    const [summaryData, quizResult] = await Promise.all([
      generateSummary(doc_id),
      generateQuiz(doc_id, 5, 0).catch(() => []), // quiz is optional
    ]);

    const quizData = Array.isArray(quizResult) ? quizResult : quizResult?.questions ?? [];

    // Stream the PDF directly to the response
    const safeName = filename.replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/\.pdf$/i, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}_report.pdf"`);

    await generateReport({ filename, docId: doc_id, summaryData, quizData }, res);
    console.log(`  ✅ Report delivered for ${doc_id}`);
  } catch (err) {
    console.error('❌ Report error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});

module.exports = router;
