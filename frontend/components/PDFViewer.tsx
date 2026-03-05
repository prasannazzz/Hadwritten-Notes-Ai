'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileX } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

interface Props {
    pdfUrl: string;      // Full URL, e.g. http://localhost:3001/uploads/...
    targetPage?: number; // Jump to this page when a source badge is clicked
}

export default function PDFViewer({ pdfUrl, targetPage }: Props) {
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [ready, setReady] = useState(false);
    const [error, setError] = useState('');

    // ── Configure PDF.js worker once on the client side ──────────────────────
    useEffect(() => {
        // Use locally served worker from /public — no CDN dependency, works offline
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
        setReady(true);
    }, []);

    // ── Jump to source page when user clicks a source badge ──────────────────
    useEffect(() => {
        if (targetPage && targetPage >= 1 && targetPage <= numPages) {
            setCurrentPage(targetPage);
        }
    }, [targetPage, numPages]);

    const prev = () => setCurrentPage((p) => Math.max(1, p - 1));
    const next = () => setCurrentPage((p) => Math.min(numPages, p + 1));

    if (!ready) {
        return (
            <div className="flex items-center justify-center h-full" style={{ color: 'var(--text-muted)' }}>
                <p className="text-sm">Initialising PDF viewer…</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-white relative">
            {/* ── Background decoration ──────────────────────────── */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none z-0" />

            {/* ── Toolbar ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/60 bg-white/70 backdrop-blur-md flex-shrink-0 relative z-10">

                {/* Page navigation */}
                <div className="flex items-center gap-2">
                    <button onClick={prev} disabled={currentPage <= 1}
                        className="p-1.5 rounded-lg disabled:opacity-40 hover:bg-slate-100 text-slate-500 transition-colors">
                        <ChevronLeft size={16} />
                    </button>
                    <span className="text-sm font-bold text-slate-700 min-w-[80px] text-center bg-slate-50 px-3 py-1 rounded-md border border-slate-200/50">
                        {numPages ? `${currentPage} / ${numPages}` : '—'}
                    </span>
                    <button onClick={next} disabled={currentPage >= numPages}
                        className="p-1.5 rounded-lg disabled:opacity-40 hover:bg-slate-100 text-slate-500 transition-colors">
                        <ChevronRight size={16} />
                    </button>
                </div>

                {/* Zoom controls */}
                <div className="flex items-center gap-2">
                    <button onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                        <ZoomOut size={16} />
                    </button>
                    <span className="text-xs font-bold font-mono w-12 text-center text-slate-400">
                        {Math.round(scale * 100)}%
                    </span>
                    <button onClick={() => setScale((s) => Math.min(2.5, s + 0.25))}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                        <ZoomIn size={16} />
                    </button>
                </div>
            </div>

            {/* ── PDF canvas ─────────────────────────────────── */}
            <div className="flex-1 overflow-auto flex justify-center py-6 px-4 bg-slate-50/50 relative z-10">
                {error ? (
                    <div className="flex flex-col items-center justify-center gap-3 h-60 text-slate-400">
                        <FileX size={32} className="text-red-400" />
                        <p className="text-sm text-red-500 font-medium text-center max-w-xs">{error}</p>
                    </div>
                ) : (
                    <Document
                        file={pdfUrl}
                        onLoadSuccess={({ numPages: n }) => { setNumPages(n); setError(''); }}
                        onLoadError={(err) => {
                            console.error('PDF load error:', err);
                            setError(
                                `Could not load PDF — make sure the backend is running on port 3001.\n(${err.message})`
                            );
                        }}
                        loading={
                            <div className="flex items-center justify-center h-60 w-full">
                                <div className="text-sm font-medium animate-pulse text-indigo-400">
                                    Loading PDF…
                                </div>
                            </div>
                        }
                    >
                        <Page
                            pageNumber={currentPage}
                            scale={scale}
                            renderAnnotationLayer={true}
                            renderTextLayer={true}
                            className="shadow-xl rounded-xl overflow-hidden border border-slate-200/50 bg-white"
                        />
                    </Document>
                )}
            </div>

            {/* ── Quick page jump strip ─────────────────────── */}
            {numPages > 0 && (
                <div className="flex gap-1 overflow-x-auto px-4 py-3 border-t border-slate-200/60 bg-white/70 backdrop-blur-md flex-shrink-0 relative z-10">
                    {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
                        <button
                            key={p}
                            onClick={() => setCurrentPage(p)}
                            className="flex-shrink-0 w-8 h-8 rounded-lg text-xs font-bold transition-all duration-200 shadow-sm"
                            style={{
                                background: currentPage === p ? 'linear-gradient(135deg, #06b6d4, #6366f1)' : '#f8fafc',
                                color: currentPage === p ? '#fff' : '#64748b',
                                border: currentPage === p ? 'none' : '1px solid #e2e8f0',
                                boxShadow: currentPage === p ? '0 4px 12px rgba(99,102,241,0.2)' : 'none'
                            }}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
