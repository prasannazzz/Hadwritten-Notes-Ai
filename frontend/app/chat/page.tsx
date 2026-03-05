'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import ChatWindow from '@/components/ChatWindow';
import PDFViewer from '@/components/PDFViewer';
import { ArrowLeft, FileText } from 'lucide-react';

function ChatPageContent() {
    const router = useRouter();
    const params = useSearchParams();

    const docId = params.get('doc_id') ?? '';
    const filename = params.get('filename') ?? 'Document';
    const pdfUrl = params.get('pdf_url') ? `http://localhost:3001${params.get('pdf_url')}` : '';

    const [targetPage, setTargetPage] = useState<number | undefined>(undefined);
    const [showPdf, setShowPdf] = useState(true);

    if (!docId) {
        router.replace('/');
        return null;
    }

    return (
        <div className="flex flex-col h-screen" style={{ background: 'var(--bg)' }}>
            {/* ── Top bar ─────────────────────────────────────────── */}
            <header className="flex items-center gap-3 px-5 py-3 border-b flex-shrink-0"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <button onClick={() => router.push('/')}
                    className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                    <ArrowLeft size={18} />
                </button>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(92,124,250,0.12)' }}>
                    <FileText size={14} style={{ color: 'var(--brand)' }} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{filename}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>doc_id: {docId}</p>
                </div>

                {/* Toggle PDF panel */}
                <button
                    onClick={() => setShowPdf((v) => !v)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{
                        background: showPdf ? 'rgba(92,124,250,0.15)' : 'var(--surface-2)',
                        color: showPdf ? 'var(--brand)' : 'var(--text-muted)',
                        border: '1px solid var(--border)',
                    }}
                >
                    {showPdf ? 'Hide PDF' : 'Show PDF'}
                </button>
            </header>

            {/* ── Main layout: PDF viewer + Chat ──────────────────── */}
            <div className="flex-1 flex overflow-hidden">
                {/* PDF Viewer panel */}
                {showPdf && pdfUrl && (
                    <div className="w-1/2 border-r flex-shrink-0 overflow-hidden"
                        style={{ borderColor: 'var(--border)' }}>
                        <PDFViewer pdfUrl={pdfUrl} targetPage={targetPage} />
                    </div>
                )}

                {/* Chat panel */}
                <div className={`flex flex-col overflow-hidden ${showPdf && pdfUrl ? 'flex-1' : 'w-full'}`}>
                    <ChatWindow
                        docId={docId}
                        onSourcePageClick={(page) => {
                            setShowPdf(true);
                            setTargetPage(page);
                        }}
                    />
                </div>
            </div>
        </div>
    );
}

export default function ChatPage() {
    return (
        <Suspense>
            <ChatPageContent />
        </Suspense>
    );
}
