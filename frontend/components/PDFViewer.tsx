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
        <div className="flex flex-col h-full" style={{ background: 'var(--surface)' }}>

            {/* ── Toolbar ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0"
                style={{ borderColor: 'var(--border)' }}>

                {/* Page navigation */}
                <div className="flex items-center gap-2">
                    <button onClick={prev} disabled={currentPage <= 1}
                        className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
                        <ChevronLeft size={16} />
                    </button>
                    <span className="text-sm font-medium min-w-[80px] text-center">
                        {numPages ? `${currentPage} / ${numPages}` : '—'}
                    </span>
                    <button onClick={next} disabled={currentPage >= numPages}
                        className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
                        <ChevronRight size={16} />
                    </button>
                </div>

                {/* Zoom controls */}
                <div className="flex items-center gap-2">
                    <button onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
                        className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                        <ZoomOut size={16} />
                    </button>
                    <span className="text-xs font-mono w-12 text-center" style={{ color: 'var(--text-muted)' }}>
                        {Math.round(scale * 100)}%
                    </span>
                    <button onClick={() => setScale((s) => Math.min(2.5, s + 0.25))}
                        className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                        <ZoomIn size={16} />
                    </button>
                </div>
            </div>

            {/* ── PDF canvas ─────────────────────────────────── */}
            <div className="flex-1 overflow-auto flex justify-center py-4 px-2">
                {error ? (
                    <div className="flex flex-col items-center justify-center gap-3 h-60"
                        style={{ color: 'var(--text-muted)' }}>
                        <FileX size={32} style={{ color: '#f87171' }} />
                        <p className="text-sm text-red-400 text-center max-w-xs">{error}</p>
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
                                <div className="text-sm animate-pulse" style={{ color: 'var(--text-muted)' }}>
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
                            className="shadow-2xl rounded-lg overflow-hidden"
                        />
                    </Document>
                )}
            </div>

            {/* ── Quick page jump strip ─────────────────────── */}
            {numPages > 0 && (
                <div className="flex gap-1 overflow-x-auto px-4 py-2 border-t flex-shrink-0"
                    style={{ borderColor: 'var(--border)' }}>
                    {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
                        <button
                            key={p}
                            onClick={() => setCurrentPage(p)}
                            className="flex-shrink-0 w-7 h-7 rounded-lg text-xs font-medium transition-all duration-150"
                            style={{
                                background: currentPage === p ? 'var(--brand)' : 'var(--surface-2)',
                                color: currentPage === p ? '#fff' : 'var(--text-muted)',
                                border: currentPage === p ? 'none' : '1px solid var(--border)',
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
