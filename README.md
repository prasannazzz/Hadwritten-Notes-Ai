# NotesMind — Document Intelligence RAG System

> Chat with your handwritten PDF notes using a **fully local AI stack** — no cloud, no data leaks.

---

## Architecture

```
Next.js Frontend  ──►  Express Backend  ──►  Qdrant (vector DB)
                            │                       │
                         Tesseract                Ollama
                          (OCR)            (gemma3:4b + nomic-embed-text)
```

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 18+ | https://nodejs.org |
| Ollama | latest | https://ollama.com |
| Qdrant | latest | Docker or binary |
| Poppler | latest | See Windows note below |

### Windows — Poppler setup

`pdf-poppler` requires Poppler binaries:

1. Download: https://github.com/oschwartz10612/poppler-windows/releases
2. Extract and add the `bin/` folder to your system PATH **or** set it in `/backend/.env`

```env
POPPLER_PATH=C:\poppler\Library\bin
```

---

## Step 1 — Start Qdrant

```bash
docker run -p 6333:6333 qdrant/qdrant
```

Or download the binary from https://qdrant.tech/documentation/quick-start/

---

## Step 2 — Start Ollama & pull models

```bash
# Install Ollama from https://ollama.com, then:
ollama pull gemma3:4b
ollama pull nomic-embed-text

# Verify Ollama is running:
ollama serve
```

---

## Step 3 — Start the Backend

```bash
cd backend
npm install
node server.js
# or in dev mode:
npm run dev
```

Backend runs on **http://localhost:3001**

Health check: `GET http://localhost:3001/health`

---

## Step 4 — Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:3000**

---

## How to Use

1. Open **http://localhost:3000**
2. Drag & drop a handwritten PDF (up to 50 MB, 20–25 pages)
3. Wait for OCR + embedding processing (2–5 min for 25 pages)
4. Click **Ask AI** on the document card
5. Ask questions in the chat panel
6. Click any **Page X** source badge → PDF viewer jumps to that page

---

## API Reference

### `POST /upload`
Upload a PDF for processing.

**Form data:** `pdf` (file)

**Response:**
```json
{
  "doc_id": "doc_a1b2c3d4",
  "filename": "notes.pdf",
  "pdf_url": "/uploads/notes.pdf",
  "pages": 23,
  "chunks": 145
}
```

### `POST /chat`
Ask a question (standard JSON response).

**Body:**
```json
{
  "question": "What is the TCP three-way handshake?",
  "doc_id": "doc_a1b2c3d4",
  "history": []
}
```

**Response:**
```json
{
  "answer": "TCP establishes a connection using a three-way handshake...",
  "sources": [{ "page": 3, "text": "...", "score": 0.912, "doc_id": "doc_a1b2c3d4" }],
  "confidence": 0.91
}
```

### `POST /chat/stream`
Same as `/chat` but streams tokens via **Server-Sent Events**.

Events emitted:
- `{ type: "meta", sources, confidence }` — sent first
- `{ type: "token", token: "..." }` — one per LLM token
- `{ type: "done" }` — stream complete
- `{ type: "error", message }` — on failure

---

## Performance

| Metric | Target |
|---|---|
| PDF size | up to 50 MB |
| Pages | 20–25 |
| Chunks | ~150 |
| Query latency | < 3 seconds |

---

## Folder Structure

```
Parvati/
├── backend/
│   ├── server.js
│   ├── .env
│   ├── routes/
│   │   ├── upload.js
│   │   └── chat.js
│   ├── services/
│   │   ├── pdfService.js
│   │   ├── ocrService.js
│   │   ├── chunkService.js
│   │   ├── embeddingService.js
│   │   └── ragService.js
│   └── qdrant/
│       └── client.js
│
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── globals.css
    │   └── chat/
    │       └── page.tsx
    └── components/
        ├── UploadButton.tsx
        ├── ChatWindow.tsx
        ├── PDFViewer.tsx
        └── SourceCard.tsx
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Error: pdf-poppler` | Set `POPPLER_PATH` in `.env` |
| Ollama timeout | Increase timeout or use smaller model |
| Empty OCR results | PDF may be image-heavy; ensure good scan quality |
| Qdrant connection refused | Run `docker run -p 6333:6333 qdrant/qdrant` |
| `Cannot find module 'canvas'` | Run `npm install canvas` in frontend or ignore (PDF still works) |
