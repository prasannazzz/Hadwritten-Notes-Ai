'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

// Lazy-import react-pdf to avoid SSR issues
import dynamic from 'next/dynamic';
const Document = dynamic(() => import('react-pdf').then((m) => m.Document), { ssr: false });
const Page = dynamic(() => import('react-pdf').then((m) => m.Page), { ssr: false });

// Set worker source (react-pdf v7+)
if (typeof window !== 'undefined') {
    const { pdfjs } = require('react-pdf');
    pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
}

interface Props {
    pdfUrl: string;          // URL served from Express /uploads/...
    targetPage?: number;     // when set, jump to this page
}

export default function PDFViewer({ pdfUrl, targetPage }: Props) {
    const [numPages, setNumPages] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [loading, setLoading] = useState(true);

    // Jump to source page when user clicks a source badge
    useEffect(() => {
        if (targetPage && targetPage >= 1 && targetPage <= numPages) {
            setCurrentPage(targetPage);
        }
    }, [targetPage, numPages]);

    const prev = () => setCurrentPage((p) => Math.max(1, p - 1));
    const next = () => setCurrentPage((p) => Math.min(numPages, p + 1));

    return (
        <div className="flex flex-col h-full" style={{ background: 'var(--surface)' }}>
            {/* ── Toolbar ──────────────────────────────────────── */}
            <div className="flex items-center justify-between px-4 py-3 border-b flex-shrink-0"
                style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-2">
                    <button onClick={prev} disabled={currentPage <= 1}
                        className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
                        <ChevronLeft size={16} />
                    </button>
                    <span className="text-sm font-medium min-w-[80px] text-center">
                        {loading ? '—' : `${currentPage} / ${numPages}`}
                    </span>
                    <button onClick={next} disabled={currentPage >= numPages}
                        className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5 transition-colors">
                        <ChevronRight size={16} />
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
                        className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                        <ZoomOut size={16} />
                    </button>
                    <span className="text-xs font-mono w-12 text-center"
                        style={{ color: 'var(--text-muted)' }}>
                        {Math.round(scale * 100)}%
                    </span>
                    <button onClick={() => setScale((s) => Math.min(2.5, s + 0.25))}
                        className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                        <ZoomIn size={16} />
                    </button>
                </div>
            </div>

            {/* ── PDF canvas ────────────────────────────────────── */}
            <div className="flex-1 overflow-auto flex justify-center py-4 px-2">
                <Document
                    file={pdfUrl}
                    onLoadSuccess={({ numPages: n }) => { setNumPages(n); setLoading(false); }}
                    onLoadError={(err) => console.error('PDF load error', err)}
                    loading={
                        <div className="flex items-center justify-center h-96 w-full">
                            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading PDF…</div>
                        </div>
                    }
                >
                    <Page
                        pageNumber={currentPage}
                        scale={scale}
                        renderAnnotationLayer={false}
                        renderTextLayer={true}
                        className="shadow-2xl rounded-lg overflow-hidden"
                    />
                </Document>
            </div>

            {/* ── Quick page jump strip ─────────────────────────── */}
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
