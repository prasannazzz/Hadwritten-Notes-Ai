'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import UploadButton from '@/components/UploadButton';
import { BookOpen, Brain, Zap, FileSearch, MessageSquare, Layers } from 'lucide-react';

interface UploadedDoc {
    doc_id: string;
    filename: string;
    pdf_url: string;
    pages: number;
    chunks: number;
}

export default function HomePage() {
    const router = useRouter();
    const [docs, setDocs] = useState<UploadedDoc[]>([]);

    function handleUploadSuccess(doc: UploadedDoc) {
        setDocs((prev) => {
            const exists = prev.find((d) => d.doc_id === doc.doc_id);
            if (exists) return prev.map((d) => (d.doc_id === doc.doc_id ? doc : d));
            return [doc, ...prev];
        });
    }

    function openChat(doc: UploadedDoc) {
        const params = new URLSearchParams({
            doc_id: doc.doc_id,
            filename: doc.filename,
            pdf_url: doc.pdf_url,
        });
        router.push(`/chat?${params.toString()}`);
    }

    return (
        <main className="min-h-screen flex flex-col items-center px-4 py-16">
            {/* ── Hero ─────────────────────────────────────────── */}
            <div className="text-center mb-14 animate-fade-in">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-6"
                    style={{ background: 'rgba(92,124,250,0.12)', border: '1px solid rgba(92,124,250,0.3)', color: '#748ffc' }}>
                    <Brain size={13} /> Local AI · 100% Offline
                </div>
                <h1 className="text-5xl font-bold mb-4">
                    <span className="gradient-text">NotesMind</span>
                </h1>
                <p className="text-lg max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
                    Upload your handwritten notes and chat with them using a{' '}
                    <strong style={{ color: 'var(--text)' }}>local AI</strong> — no cloud, no data leaks.
                </p>
            </div>

            {/* ── Features row ─────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-4 w-full max-w-2xl mb-14">
                {[
                    { icon: <FileSearch size={18} />, label: 'OCR Extraction', desc: 'Reads handwriting via Tesseract' },
                    { icon: <Layers size={18} />, label: 'Vector Search', desc: 'Cosine similarity via Qdrant' },
                    { icon: <MessageSquare size={18} />, label: 'Local LLM', desc: 'Gemma3 4B via Ollama' },
                ].map(({ icon, label, desc }) => (
                    <div key={label} className="card text-center hover:border-brand-500 transition-colors">
                        <div className="flex justify-center mb-2" style={{ color: 'var(--brand)' }}>{icon}</div>
                        <p className="text-sm font-semibold mb-1">{label}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                    </div>
                ))}
            </div>

            {/* ── Upload area ──────────────────────────────────── */}
            <div className="w-full max-w-2xl mb-10">
                <UploadButton onSuccess={handleUploadSuccess} />
            </div>

            {/* ── Uploaded docs list ───────────────────────────── */}
            {docs.length > 0 && (
                <div className="w-full max-w-2xl animate-fade-in">
                    <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>
                        PROCESSED DOCUMENTS
                    </h2>
                    <div className="flex flex-col gap-3">
                        {docs.map((doc) => (
                            <button
                                key={doc.doc_id}
                                onClick={() => openChat(doc)}
                                className="card flex items-center gap-4 text-left hover:border-brand-500 transition-all hover:-translate-y-0.5"
                            >
                                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                    style={{ background: 'rgba(92,124,250,0.15)' }}>
                                    <BookOpen size={18} style={{ color: 'var(--brand)' }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium truncate">{doc.filename}</p>
                                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                        {doc.pages} pages · {doc.chunks} chunks indexed
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg"
                                    style={{ background: 'rgba(92,124,250,0.12)', color: 'var(--brand)' }}>
                                    <Zap size={12} /> Ask AI
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </main>
    );
}
