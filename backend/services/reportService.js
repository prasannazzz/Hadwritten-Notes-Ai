/**
 * services/reportService.js
 *
 * Generates a downloadable PDF study report using pdfkit.
 * The report includes:
 *   - Cover page: document title, date
 *   - AI Summary section
 *   - Key Topics
 *   - Key Points per page
 *   - Sample quiz questions
 */
const PDFDocument = require('pdfkit');

// ── Brand colours ─────────────────────────────────────────────────────────────
const COLORS = {
  brand:  '#5c7cfa',
  dark:   '#0f1117',
  text:   '#1a1d27',
  muted:  '#64748b',
  white:  '#ffffff',
  accent: '#2dd4bf',
  warn:   '#f59e0b',
};

/**
 * Build and pipe a PDF study report to a writable stream.
 *
 * @param {object} data
 * @param {string} data.filename
 * @param {string} data.docId
 * @param {object} data.summaryData   — from summaryService
 * @param {Array}  data.quizData      — from quizService (optional)
 * @param {stream.Writable} outputStream
 * @returns {Promise<void>}
 */
function generateReport(data, outputStream) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    doc.pipe(outputStream);
    doc.on('error', reject);
    outputStream.on('finish', resolve);

    const W = doc.page.width;
    const contentWidth = W - 100;

    // ── Helper: section header ─────────────────────────────────────────
    function sectionHeader(title) {
      doc.moveDown(1.5);
      doc.rect(50, doc.y, contentWidth, 28).fill(COLORS.brand);
      doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(13)
        .text(title, 60, doc.y - 22, { width: contentWidth - 20 });
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(11);
      doc.moveDown(0.8);
    }

    function divider() {
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(W - 50, doc.y).stroke(COLORS.muted);
      doc.moveDown(0.5);
    }

    // ── COVER PAGE ─────────────────────────────────────────────────────
    // Background banner
    doc.rect(0, 0, W, 200).fill(COLORS.brand);
    doc.fillColor(COLORS.white)
      .font('Helvetica-Bold').fontSize(28)
      .text('NotesMind', 50, 60, { align: 'center' });
    doc.font('Helvetica').fontSize(13)
      .text('AI Study Report', { align: 'center' });

    doc.fillColor(COLORS.text);
    doc.moveDown(6);

    doc.font('Helvetica-Bold').fontSize(16)
      .fillColor(COLORS.brand)
      .text('Document', { align: 'center' });
    doc.font('Helvetica').fontSize(13)
      .fillColor(COLORS.text)
      .text(data.filename || data.docId, { align: 'center' });

    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10)
      .fillColor(COLORS.muted)
      .text(`Generated on ${new Date().toLocaleString('en-IN')}`, { align: 'center' });
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10)
      .text(`Pages: ${data.summaryData?.pageCount ?? '—'}  ·  Chunks indexed: ${data.summaryData?.chunkCount ?? '—'}`, { align: 'center' });

    divider();

    // ── SUMMARY ────────────────────────────────────────────────────────
    sectionHeader('📋  Overview Summary');
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(11)
      .text(data.summaryData?.summary ?? 'No summary available.', { lineGap: 4 });

    // ── KEY TOPICS ─────────────────────────────────────────────────────
    const topics = data.summaryData?.topics ?? [];
    if (topics.length) {
      sectionHeader('🏷️  Key Topics');
      topics.forEach((t, i) => {
        doc.circle(60, doc.y + 5, 4).fill(COLORS.brand);
        doc.fillColor(COLORS.text).font('Helvetica').fontSize(11)
          .text(`  ${t}`, 72, doc.y - 9, { width: contentWidth - 22 });
        doc.moveDown(0.3);
      });
    }

    // ── KEY POINTS ─────────────────────────────────────────────────────
    const points = data.summaryData?.keyPoints ?? [];
    if (points.length) {
      sectionHeader('🔑  Key Points by Page');
      points.forEach((kp) => {
        doc.font('Helvetica-Bold').fontSize(10)
          .fillColor(COLORS.brand)
          .text(`Page ${kp.page}:`, { continued: true });
        doc.font('Helvetica').fillColor(COLORS.text)
          .text(`  ${kp.point}`, { lineGap: 3 });
        doc.moveDown(0.2);
      });
    }

    // ── QUIZ SECTION ───────────────────────────────────────────────────
    const quiz = data.quizData ?? [];
    if (quiz.length) {
      doc.addPage();
      sectionHeader('🎯  Practice Quiz');
      quiz.forEach((q, i) => {
        if (doc.y > doc.page.height - 180) doc.addPage();
        doc.font('Helvetica-Bold').fontSize(11)
          .fillColor(COLORS.text)
          .text(`Q${i + 1}. ${q.question}`, { lineGap: 3 });
        q.options?.forEach((opt) => {
          const isAnswer = opt.startsWith(q.answer);
          doc.font('Helvetica').fontSize(10)
            .fillColor(isAnswer ? COLORS.accent : COLORS.muted)
            .text(`    ${opt}`, { lineGap: 2 });
        });
        doc.font('Helvetica').fontSize(9)
          .fillColor(COLORS.muted)
          .text(`   ✦ ${q.explanation ?? ''}`, { lineGap: 2 });
        doc.moveDown(0.8);
      });
    }

    // ── FOOTER on every page ───────────────────────────────────────────
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc.fontSize(8).fillColor(COLORS.muted)
        .text(
          `NotesMind AI Report  ·  Page ${i + 1} of ${range.count}`,
          50, doc.page.height - 30,
          { align: 'center', width: contentWidth }
        );
    }

    doc.end();
  });
}

module.exports = { generateReport };
