/**
 * services/ocrService.js
 *
 * Primary OCR:  Google Cloud Vision API  (document_text_detection)
 * Fallback OCR: Tesseract.js             (used per-page if Vision fails)
 *
 * Authentication (Vision API):
 *   Option A — gcloud CLI:   gcloud auth application-default login
 *   Option B — Service key:  GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json in .env
 *
 * NOTE: The Vision client is created LAZILY (on first use) to avoid gRPC
 * initialisation crashing the process when credentials are not yet configured.
 */

const fs = require('fs');
const Tesseract = require('tesseract.js');

// ── Lazy Vision client ────────────────────────────────────────────────────────
// We do NOT call `new ImageAnnotatorClient()` at module load time because gRPC
// performs an eager network/credential check that crashes Node if auth is absent.
let _visionClient = null;
function getVisionClient() {
  if (!_visionClient) {
    const { ImageAnnotatorClient } = require('@google-cloud/vision');
    _visionClient = new ImageAnnotatorClient();
  }
  return _visionClient;
}

/**
 * Run Vision API document_text_detection on a single image file.
 * @param {string} imagePath
 * @returns {Promise<string>}
 */
async function visionOcr(imagePath) {
  const client      = getVisionClient();
  const imageBuffer = fs.readFileSync(imagePath);

  const [result] = await client.documentTextDetection({
    image: { content: imageBuffer },
  });

  return result.fullTextAnnotation?.text ?? '';
}

/**
 * Run OCR on an array of page images.
 * Vision API is tried first; on failure, falls back to Tesseract per page.
 *
 * @param {Array<{ page: number, imagePath: string }>} pageImages
 * @returns {Promise<Array<{ page: number, text: string }>>}
 */
async function runOcr(pageImages) {
  const results = [];
  let tesseractWorker = null; // lazily created only if fallback is needed

  for (const { page, imagePath } of pageImages) {
    let text = '';

    // ── Primary: Google Cloud Vision ──────────────────────────────────────
    try {
      console.log(`  🔍 Vision API OCR page ${page}: ${imagePath}`);
      text = await visionOcr(imagePath);
      console.log(`     ✅ Vision extracted ${text.split(/\s+/).filter(Boolean).length} words`);
    } catch (visionErr) {
      // ── Fallback: Tesseract.js ────────────────────────────────────────────
      console.warn(
        `  ⚠️  Vision API failed for page ${page} (${visionErr.message.slice(0, 120)}) — falling back to Tesseract`
      );
      try {
        if (!tesseractWorker) {
          tesseractWorker = await Tesseract.createWorker('eng', 1, { logger: () => {} });
          console.log('  🔧 Tesseract fallback worker created');
        }
        const { data } = await tesseractWorker.recognize(imagePath);
        text = data.text;
        console.log(`     ✅ Tesseract fallback extracted ${text.split(/\s+/).filter(Boolean).length} words`);
      } catch (tessErr) {
        console.error(`  ❌ Tesseract also failed for page ${page}:`, tessErr.message);
        text = '';
      }
    }

    results.push({ page, text });
  }

  if (tesseractWorker) {
    await tesseractWorker.terminate();
    console.log('  🔧 Tesseract fallback worker terminated');
  }

  return results;
}

module.exports = { runOcr };
