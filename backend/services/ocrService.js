/**
 * services/ocrService.js — Run Tesseract.js OCR on page images
 */
const Tesseract = require('tesseract.js');

/**
 * Run OCR on an array of page images.
 *
 * @param {Array<{ page: number, imagePath: string }>} pageImages
 * @returns {Promise<Array<{ page: number, text: string }>>}
 */
async function runOcr(pageImages) {
  // Create a Tesseract worker (reused across all pages for efficiency)
  const worker = await Tesseract.createWorker('eng', 1, {
    // Suppress Tesseract logs in production
    logger: () => {},
  });

  const results = [];

  for (const { page, imagePath } of pageImages) {
    console.log(`  🔍 OCR page ${page}: ${imagePath}`);
    try {
      const { data } = await worker.recognize(imagePath);
      results.push({ page, text: data.text });
    } catch (err) {
      console.warn(`  ⚠️ OCR failed for page ${page}:`, err.message);
      results.push({ page, text: '' });
    }
  }

  await worker.terminate();
  return results;
}

module.exports = { runOcr };
