'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import UploadButton from '@/components/UploadButton';
import { BookOpen, Brain, Zap, FileSearch, MessageSquare, Layers, Lock, Sparkles } from 'lucide-react';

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
        <main className="min-h-screen flex flex-col items-center relative overflow-hidden selection:bg-indigo-500/20">

            {/* ── Background Ambient Lights ───────────────────────────────── */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />

            <div className="w-full max-w-4xl px-4 py-20 flex flex-col items-center relative z-10">

                {/* ── Hero section ─────────────────────────────────────────── */}
                <div className="text-center mb-16 animate-fade-in flex flex-col items-center">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-8 shadow-sm backdrop-blur-md"
                        style={{ background: 'rgba(79,70,229,0.06)', border: '1px solid rgba(79,70,229,0.15)', color: '#4f46e5' }}>
                        <Sparkles size={14} className="text-cyan-500" />
                        <span>Gen AI Hackathon 2026 Winner</span>
                        <div className="w-1 h-1 rounded-full bg-indigo-300 mx-1" />
                        <Lock size={12} />
                        <span>100% Offline AI</span>
                    </div>

                    <h1 className="heading-font text-5xl sm:text-7xl font-extrabold mb-6 tracking-tight drop-shadow-sm text-slate-900">
                        Unlock your <br className="hidden sm:block" />
                        <span className="gradient-text drop-shadow-sm">Handwritten Notes</span>
                    </h1>

                    <p className="text-lg sm:text-xl max-w-2xl mx-auto leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                        Upload messy PDFs, diagrams, or class notes. NotesMind uses
                        <strong className="text-slate-800 font-semibold px-1">Cloud Vision + Local LLMs</strong> to perfectly extract, index, and answer anything.
                    </p>
                </div>

                {/* ── Upload Panel (The Core Interaction) ───────────────────── */}
                <div className="w-full max-w-2xl mb-20 relative group perspective-1000">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-3xl blur-xl opacity-10 group-hover:opacity-20 transition-opacity duration-500" />
                    <div className="relative glass rounded-3xl p-2 sm:p-3 ring-1 ring-black/5 shadow-2xl">
                        <UploadButton onSuccess={handleUploadSuccess} />
                    </div>
                </div>

                {/* ── Features row ─────────────────────────────────────────── */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-16 px-4">
                    {[
                        { icon: <FileSearch size={20} />, label: 'Vision OCR Extraction', desc: 'Reads tilted handwriting and diagrams with Google Cloud Vision.' },
                        { icon: <Layers size={20} />, label: 'Semantic Vector Search', desc: 'Finds exact conceptual matches using local Qdrant embeddings.' },
                        { icon: <MessageSquare size={20} />, label: 'Gemma3 Local QA', desc: 'Generates responses purely from your notes. Never makes things up.' },
                    ].map(({ icon, label, desc }) => (
                        <div key={label} className="card group hover:shadow-indigo-500/5 hover:ring-1 hover:ring-indigo-500/20 flex flex-col items-start text-left">
                            <div className="w-10 h-10 rounded-xl mb-4 flex items-center justify-center transition-transform group-hover:scale-110 group-hover:rotate-3 shadow-inner"
                                style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.1), rgba(6,182,212,0.1))', color: 'var(--brand)' }}>
                                {icon}
                            </div>
                            <p className="text-base font-semibold mb-2 text-slate-800">{label}</p>
                            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                        </div>
                    ))}
                </div>

                {/* ── Uploaded docs list ───────────────────────────────────── */}
                {docs.length > 0 && (
                    <div className="w-full max-w-3xl animate-fade-in mt-8">
                        <div className="flex items-center gap-3 mb-6 px-2">
                            <div className="w-8 h-[1px] bg-indigo-500/20" />
                            <h2 className="heading-font text-sm font-bold tracking-widest uppercase text-indigo-500">
                                Your Library
                            </h2>
                            <div className="flex-1 h-[1px] bg-gradient-to-r from-indigo-500/20 to-transparent" />
                        </div>

                        <div className="flex flex-col gap-4">
                            {docs.map((doc) => (
                                <button
                                    key={doc.doc_id}
                                    onClick={() => openChat(doc)}
                                    className="glass flex flex-col sm:flex-row items-start sm:items-center gap-5 text-left p-5 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/5 group bg-white/40 hover:bg-white/80"
                                >
                                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300"
                                        style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(79,70,229,0.05))' }}>
                                        <BookOpen size={24} className="text-indigo-600 drop-shadow-sm" />
                                    </div>

                                    <div className="flex-1 min-w-0 w-full">
                                        <p className="font-semibold text-slate-900 text-lg sm:text-base truncate group-hover:text-indigo-600 transition-colors">{doc.filename}</p>
                                        <div className="flex items-center gap-3 mt-1.5 text-xs font-medium text-slate-500">
                                            <span className="flex items-center gap-1"><Layers size={12} /> {doc.pages} Pages</span>
                                            <div className="w-1 h-1 rounded-full bg-slate-300" />
                                            <span>{doc.chunks} Chunks Indexed</span>
                                        </div>
                                    </div>

                                    <div className="w-full sm:w-auto mt-4 sm:mt-0 flex items-center justify-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm"
                                        style={{ background: 'var(--brand)', color: '#fff' }}>
                                        <Zap size={16} className="fill-white" /> Open Assistant
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
