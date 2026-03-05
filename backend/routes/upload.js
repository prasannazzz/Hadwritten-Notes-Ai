/**
 * routes/upload.js — POST /upload
 *
 * Pipeline:
 *   1. Accept PDF via multipart/form-data
 *   2. Convert PDF → page images (pdf-poppler)
 *   3. OCR each page image (Tesseract.js)
 *   4. Clean + chunk the text
 *   5. Embed each chunk (nomic-embed-text)
 *   6. Upsert into Qdrant
 *   7. Return { doc_id, filename, pages, chunks }
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const { convertPdfToImages } = require('../services/pdfService');
const { runOcr } = require('../services/ocrService');
const { createChunks } = require('../services/chunkService');
const { embedChunks } = require('../services/embeddingService');
const { upsertPoints, deleteDocPoints } = require('../qdrant/client');

const router = express.Router();
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

// ── Multer storage (keep original extension) ──────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const name = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are accepted'), false);
  },
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

// ── POST /upload ──────────────────────────────────────────────────────────────
router.post('/', upload.single('pdf'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file provided' });
  }

  const docId = req.body.doc_id || `doc_${uuidv4().slice(0, 8)}`;
  const pdfPath = path.resolve(req.file.path);
  const filename = req.file.originalname;

  console.log(`\n📄 Processing: ${filename} (doc_id: ${docId})`);

  try {
    // Step 1 — PDF → images
    console.log('📸 Converting PDF to images…');
    const pageImages = await convertPdfToImages(pdfPath, docId);
    console.log(`  ✅ ${pageImages.length} pages`);

    // Step 2 — OCR
    console.log('🔍 Running OCR…');
    const ocrResults = await runOcr(pageImages);

    // Step 3 — Clean + chunk
    console.log('✂️  Chunking text…');
    const chunks = createChunks(ocrResults, docId);
    console.log(`  ✅ ${chunks.length} chunks`);

    if (chunks.length === 0) {
      return res.status(422).json({ error: 'No text extracted from PDF. Check image quality.' });
    }

    // Step 4 — Embed chunks
    console.log('📐 Generating embeddings…');
    const embedded = await embedChunks(chunks);

    // Step 5 — Clear old vectors for this doc (idempotent re-upload)
    await deleteDocPoints(docId);

    // Step 6 — Upsert into Qdrant
    console.log('💾 Storing in Qdrant…');
    const points = embedded.map(({ chunk, vector }) => ({
      vector,
      payload: {
        chunk_id: chunk.id,
        doc_id: chunk.doc_id,
        page: chunk.page,
        text: chunk.text,
        filename,
      },
    }));
    await upsertPoints(points);
    console.log(`  ✅ Stored ${points.length} vectors`);

    // Step 7 — Respond
    const pdfUrl = `/uploads/${path.basename(pdfPath)}`;

    return res.json({
      doc_id: docId,
      filename,
      pdf_url: pdfUrl,
      pages: pageImages.length,
      chunks: chunks.length,
      message: 'PDF processed successfully',
    });
  } catch (err) {
    console.error('❌ Upload pipeline error:', err);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
