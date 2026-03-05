/**
 * server.js — Express entry point for the RAG backend
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const uploadRoute  = require('./routes/upload');
const chatRoute    = require('./routes/chat');
const summaryRoute = require('./routes/summary');
const quizRoute    = require('./routes/quiz');
const reportRoute  = require('./routes/report');
const { ensureCollection } = require('./qdrant/client');

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded PDFs statically so the frontend PDF viewer can load them
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Ensure storage directories exist ─────────────────────────────────────────
const dirs = [
  process.env.UPLOAD_DIR || './uploads',
  process.env.IMAGES_DIR || './images',
];
dirs.forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/upload', uploadRoute);
app.use('/chat', chatRoute);
app.use('/summary', summaryRoute);
app.use('/quiz', quizRoute);
app.use('/report', reportRoute);

app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// ── Start server ──────────────────────────────────────────────────────────────
async function start() {
  try {
    // Initialise Qdrant collection before accepting requests
    await ensureCollection();
    console.log('✅ Qdrant collection ready');

    app.listen(PORT, () => {
      console.log(`🚀 RAG backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
