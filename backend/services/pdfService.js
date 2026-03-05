/**
 * services/pdfService.js — Convert PDF pages to PNG images using pdf-poppler
 */
const path = require('path');
const fs = require('fs');
const poppler = require('pdf-poppler');

const IMAGES_DIR = process.env.IMAGES_DIR || './images';

/**
 * Convert a PDF file into per-page PNG images.
 *
 * @param {string} pdfPath  Absolute path to the PDF file
 * @param {string} docId    Unique document ID (used as subfolder)
 * @returns {Promise<Array<{ page: number, imagePath: string }>>}
 */
async function convertPdfToImages(pdfPath, docId) {
  const outputDir = path.join(IMAGES_DIR, docId);
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  // Poppler options
  const opts = {
    format: 'png',
    out_dir: outputDir,
    out_prefix: 'page',
    page: null, // convert all pages
  };

  // On Windows, set the poppler path if provided in .env
  if (process.env.POPPLER_PATH) {
    opts.bin = process.env.POPPLER_PATH;
  }

  await poppler.convert(pdfPath, opts);

  // Collect generated image files and sort by page number
  const files = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith('.png'))
    .sort((a, b) => {
      // filename: page-1.png, page-2.png, ...
      const numA = parseInt(a.match(/\d+/)?.[0] ?? '0', 10);
      const numB = parseInt(b.match(/\d+/)?.[0] ?? '0', 10);
      return numA - numB;
    });

  return files.map((file, idx) => ({
    page: idx + 1,
    imagePath: path.join(outputDir, file),
  }));
}

module.exports = { convertPdfToImages };
