/**
 * qdrant/client.js — Qdrant REST API wrapper
 *
 * Uses the official @qdrant/js-client-rest package.
 * Collection: notes_collection
 * Vector size: 768 (nomic-embed-text output)
 * Distance: Cosine
 */
const { QdrantClient } = require('@qdrant/js-client-rest');

const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';
const COLLECTION = process.env.QDRANT_COLLECTION || 'notes_collection';
const VECTOR_SIZE = 768; // nomic-embed-text embedding dimension

const client = new QdrantClient({
  url: QDRANT_URL,
  checkCompatibility: false, // skip version handshake (avoids startup race conditions)
});

/**
 * Ensure the notes_collection exists; create it if missing.
 */
async function ensureCollection() {
  const collections = await client.getCollections();
  const exists = collections.collections.some((c) => c.name === COLLECTION);

  if (!exists) {
    await client.createCollection(COLLECTION, {
      vectors: {
        size: VECTOR_SIZE,
        distance: 'Cosine',
      },
    });
    console.log(`✅ Created Qdrant collection: ${COLLECTION}`);
  } else {
    console.log(`ℹ️  Qdrant collection already exists: ${COLLECTION}`);
  }
}

/**
 * Delete all points for a given doc_id (used when re-uploading same doc).
 * @param {string} docId
 */
async function deleteDocPoints(docId) {
  try {
    await client.delete(COLLECTION, {
      filter: {
        must: [{ key: 'doc_id', match: { value: docId } }],
      },
    });
  } catch (_) {
    // Collection might be empty, ignore
  }
}

/**
 * Upsert a batch of points into the collection.
 * Auto-recreates the collection if Qdrant restarted and lost it (404).
 * @param {Array<{ vector: number[], payload: object }>} points
 */
async function upsertPoints(points) {
  const formatted = points.map((p, idx) => ({
    id: idx + Date.now(), // unique numeric id
    vector: p.vector,
    payload: p.payload,
  }));

  async function doUpsert() {
    await client.upsert(COLLECTION, { wait: true, points: formatted });
  }

  try {
    await doUpsert();
  } catch (err) {
    // If collection disappeared (Qdrant restart without volume), recreate and retry
    if (err?.status === 404 || err?.data?.status?.error?.includes("doesn't exist")) {
      console.warn(`⚠️  Collection missing — recreating ${COLLECTION} and retrying…`);
      await client.createCollection(COLLECTION, {
        vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
      });
      console.log(`✅ Recreated Qdrant collection: ${COLLECTION}`);
      await doUpsert(); // retry
    } else {
      throw err;
    }
  }
}

/**
 * Search the collection using cosine similarity.
 * @param {number[]} vector - query embedding
 * @param {number} topK - number of results
 * @param {string|null} docId - optional filter to a specific document
 * @returns {Array<{ score: number, payload: object }>}
 */
async function search(vector, topK = 5, docId = null) {
  const filter = docId
    ? { must: [{ key: 'doc_id', match: { value: docId } }] }
    : undefined;

  const results = await client.search(COLLECTION, {
    vector,
    limit: topK,
    with_payload: true,
    filter,
  });

  return results.map((r) => ({ score: r.score, payload: r.payload }));
}

module.exports = { ensureCollection, deleteDocPoints, upsertPoints, search };
