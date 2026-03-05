# NotesMind — System Explanation
**Gen AI Hackathon 2026 | Document Intelligence Track**

## Overview
NotesMind is a completely local Document Intelligence Assistant designed to process handwritten notes and answer questions based **strictly** on the provided content. By leveraging local databases and large language models (LLMs), it offers a private, offline (post-upload), and highly accurate RAG workflow.

---

## 1. Reading the PDF (The OCR Pipeline)
When a handwritten PDF is uploaded, the system performs the following:
1. **PDF to Image Conversion:** The PDF is converted page-by-page into PNG images using `pdf-poppler`.
2. **Text Extraction:** (The only cloud step, allowed by the rules). The images are sent to **Google Cloud Vision API** (`document_text_detection`), which excels at deciphering messy handwriting, diagrams, and tilted text.
3. **Robust Fallback:** If the API fails due to network or quota limits, the system instantly falls back to a local `Tesseract.js` worker, ensuring the pipeline never breaks.
4. **Text Cleaning:** Extracted text is normalized to remove excess whitespace, broken lines, and non-printable characters.

## 2. Breaking Down Information (Chunking)
Handwritten notes often span multiple pages with varied topics. The cleaned text from each page is split into **chunks of 350 words, with a 50-word overlap**. 
- The overlap ensures context is preserved across page breaks or topic transitions. 
- Each chunk is permanently tagged with its original **page number**, serving as the bedrock for source citation.

## 3. Intelligent Search (Embeddings & Qdrant)
1. **Embeddings:** Each text chunk is converted into a 768-dimensional numerical vector using the local `nomic-embed-text` model running via **Ollama**. This captures the *semantic meaning* of the chunk, not just exact keywords.
2. **Local Vector Database:** These vectors, along with the text payloads and page metadata, are stored in **Qdrant**, running entirely locally on the machine.

When a user asks a question:
- The question is embedded using `nomic-embed-text`.
- A fast **Cosine Similarity** search is performed in Qdrant.
- The top 5 most relevant chunks are retrieved.

## 4. Honest Answers (The Local RAG Engine)
The retrieved chunks are formatted into a context block and passed to a local **Gemma3 4B** model via Ollama. 
The system prompt strictly commands the AI:
- Answer ONLY using the provided text.
- If the answer is missing, respond with precisely: `"I don't have enough information in the notes."`
- Maintain conversation memory by injecting previous questions and answers into the prompt context.

## 5. User Interface & Transparency
The frontend is built with Next.js, providing a rich, split-panel view:
- **Chat Interface:** Steams AI responses word-by-word.
- **Source Badges:** Every AI response includes clickable badges detailing exactly which page the information came from. Clicking a badge jumps the integrated PDF viewer directly to that page.
- **Confidence Scoring:** The system calculates an average similarity score of the top-3 retrieved chunks. This reflects how confident the retrieval engine is that the correct information was found.

## Bonus Features Implemented
Beyond the core RAG workflow, NotesMind includes:
- **Auto-Generating a PDF Report:** A summary, extracted key points per page, and a practice quiz are formatted into a beautiful PDF using `pdfkit` and offered as a download.
- **Gamification / Adaptive Quizzes:** An intelligent quiz engine that samples random chunks and generates multiple-choice questions. It dynamically adjusts difficulty (easy/medium/hard) based on the user's running score.
- **Summary Generation:** Provides a quick overview and topic extraction across the entire document.
- **Conversation Memory:** Follow-up questions are handled naturally.
- **Clean Architecture:** Strict separation of concerns (Routes → Services → Database) in a modular Express.js backend.
