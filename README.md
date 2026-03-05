# 🧠 NotesMind — Document Intelligence RAG System

> **Turn your handwritten notes into an interactive, intelligent study assistant.**
> Chat with your PDFs, generate comprehensive summaries, take adaptive quizzes, and export beautifully formatted study reports — all powered by a **fully local AI stack**. No cloud APIs for LLM, no subscription fees, complete privacy.

---

## 🎨 Features & Aesthetics
- **Premium Light SaaS UI**: A beautiful, bright interface featuring glassmorphism, responsive components, smooth animations, and a modern slate/indigo/cyan color palette.
- **Handwritten OCR Integration**: Uses Google Cloud Vision API for robust handwritten text extraction (with Tesseract.js fallback).
- **Local RAG Stack**: Complete privacy and local execution for embeddings and generation using Ollama and Qdrant.
- **Interactive PDF Viewer**: Highlights and jumps to the exact source page from which an answer was derived.
- **AI Summary Engine**: Generates concise executive summaries and extracts core concepts/topics.
- **Adaptive Quizzing**: Automatically creates MCQs from your notes with progressive difficulty based on performance.
- **PDF Study Reports**: Exports summaries, key insights, and quizzes into beautifully formatted, downloadable PDF reports.

---

## 🏗️ Architecture

The system is split into a Next.js App Router frontend and an Express.js backend. The backend manages PDF parsing, image extraction, OCR, chunking, embedding, vector storage, and RAG retrieval. 

```mermaid
graph TD
    %% Styling
    classDef frontend fill:#f8fafc,stroke:#e2e8f0,stroke-width:2px,color:#334155;
    classDef backend fill:#eef2ff,stroke:#c7d2fe,stroke-width:2px,color:#3730a3;
    classDef ai fill:#ecfeff,stroke:#a5f3fc,stroke-width:2px,color:#0f766e;
    classDef db fill:#fff1f2,stroke:#fecdd3,stroke-width:2px,color:#9f1239;

    %% Nodes
    User(("👨‍💻 User"))
    
    subgraph Frontend ["Next.js Frontend (React, Tailwind)"]
        UI["UI / Upload / Chat Dashboard"]:::frontend
    end
    
    subgraph Backend ["Express.js Backend (Node.js)"]
        API["REST API (/upload, /chat, /summary, /quiz)"]:::backend
        PDF["PDF Service (pdf-poppler)"]:::backend
        OCR["OCR Service (Google Vision API)"]:::backend
        RAG["RAG & Chunking Engine"]:::backend
        Report["PDF Report Generator (pdfkit)"]:::backend
    end
    
    subgraph Local AI ["Ollama (Local Models)"]
        Embed["nomic-embed-text (Embeddings)"]:::ai
        LLM["gemma3:4b (Generation)"]:::ai
    end
    
    subgraph Vector DB ["Qdrant"]
        Store[("Qdrant Vector Store")]:::db
    end

    %% Flow
    User -- "Uploads PDF / Prompts" --> UI
    UI -- "PDF File" --> API
    API --> PDF
    PDF -- "Images" --> OCR
    OCR -- "Extracted Text" --> RAG
    
    RAG -- "Chunks" --> Embed
    Embed -- "Vectors" --> RAG
    RAG -- "Store Vectors" --> Store
    
    UI -- "User Query" --> API
    API --> RAG
    RAG -- "Search" --> Store
    Store -- "Top Chunks" --> RAG
    RAG -- "Prompt Context" --> LLM
    LLM -- "Response" --> API
    API -- "Answer / Sources" --> UI
    
    API --> Report
    Report -- "Downloads PDF" --> UI
```

---

## 🛠️ Technology Stack

**Frontend:**
- **Framework:** Next.js (App Router), React 18
- **Styling:** Tailwind CSS (customized light theme)
- **PDF Rendering:** `react-pdf` (with local worker)
- **Icons:** `lucide-react`

**Backend:**
- **Framework:** Express.js, Node.js 18+
- **PDF Processing:** `pdf-poppler` (PDF to Image), `multer`
- **OCR:** `@google-cloud/vision` (Primary), `tesseract.js` (Fallback)
- **Vector Database:** Qdrant (`@qdrant/js-client-rest`)
- **LLM/Embeddings:** Ollama API (`gemma3:4b`, `nomic-embed-text`)
- **Report Generation:** `pdfkit`

---

## 🚀 Getting Started

### Prerequisites

| Component | Minimum Version | Installation |
|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Ollama | Latest | [ollama.com](https://ollama.com) |
| Qdrant | Latest | Docker or [Binary](https://qdrant.tech/documentation/quick-start/) |
| Poppler | Latest | See Windows section below |

> **Notes on Windows for Poppler:**
> `pdf-poppler` requires Poppler binaries installed on your system.
> 1. Download compiled Windows binaries: [poppler-windows](https://github.com/oschwartz10612/poppler-windows/releases)
> 2. Extract and add the `bin/` folder to your system PATH, **OR** set it explicitly in `backend/.env` using the `POPPLER_PATH` variable.

### 1️⃣ Start external services

**Qdrant:**
Ensure Qdrant is running on port 6333 (its default).
```bash
docker run -p 6333:6333 qdrant/qdrant
```

**Ollama:**
Start the Ollama service and ensure you have pulled the required models.
```bash
ollama run gemma3:4b
ollama pull nomic-embed-text
```

### 2️⃣ Configure Environment Variables

Create a `.env` file in the `backend/` directory:

```env
PORT=3001
QDRANT_URL=http://localhost:6333
OLLAMA_URL=http://localhost:11434
UPLOAD_DIR=uploads
POPPLER_PATH=C:\path\to\poppler\bin # Only required on Windows if not in PATH
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\your\gcp\service-account-key.json # Required for Google Vision API
```

### 3️⃣ Start the Backend

```bash
cd backend
npm install
npm run dev
```
The API will run on **http://localhost:3001**.
Verify health at `GET http://localhost:3001/health`

### 4️⃣ Start the Frontend

```bash
cd frontend
npm install
npm run dev
```
The web interface will run on **http://localhost:3000**.

---

## 📖 How to Use

1. Open **http://localhost:3000** in your browser.
2. Drag & drop a handwritten PDF (Keep it under 25 pages for optimal speed during OCR).
3. Wait for the pipeline (OCR -> Chunking -> Embedding) to complete.
4. Once processed, you will be redirected to the **Chat Interface**.
5. Explore the navigation tabs:
   - **Chat**: Talk to your document with full context retrieval and source highlighting.
   - **Summary**: Generate AI-powered executive overviews and topic mapping.
   - **Quiz**: Test your knowledge with dynamically generated adaptive quizzes.
   - **Report**: Download a consolidated study guide in PDF format.
6. Click any **Source Badge** to automatically jump to the corresponding page in the PDF Viewer.

---

## ⚡ API Reference

- **`POST /upload`**: Accepts a `multipart/form-data` PDF file. Executes OCR, chunking, embedding, and storage. Returns a `doc_id`.
- **`POST /chat`**: Takes `{ question, doc_id, history }` and returns an LLM-generated answer alongside vector-searched source pages.
- **`POST /summary`**: Generates high-level summaries and bullet points directly from the vector store of a specific document.
- **`POST /quiz`**: Generates MCQs dynamically based on notes content.
- **`POST /report`**: Returns a downloadable binary chunk (`application/pdf`) comprising the notes' generated summary and quiz.

---

## 🐛 Troubleshooting

- **`Error: pdf-poppler`**: Ensure your `POPPLER_PATH` route correctly ends at the `bin/` folder of your poppler installation.
- **Poor OCR Quality**: Handwritten notes must be legible. If Google Cloud Vision fails (e.g., missing credentials), the system falls back to Tesseract, which may struggle with very messy cursive.
- **Ollama Timeout**: Generative responses taking >2 minutes can cause Axios socket timeouts. Use smaller documents or a smaller LLM model (e.g., change `gemma3:4b` to `llama3:8b-instruct-q4_0` if preferred).
- **Qdrant Connection Failed**: Confirm nothing is blocking port 6333 and the Qdrant container is active.
