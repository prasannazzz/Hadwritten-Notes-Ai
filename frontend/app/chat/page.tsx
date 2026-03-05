'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import ChatWindow from '@/components/ChatWindow';
import PDFViewer from '@/components/PDFViewer';
import SummaryPanel from '@/components/SummaryPanel';
import QuizPanel from '@/components/QuizPanel';
import ReportButton from '@/components/ReportButton';
import {
    ArrowLeft, FileText, MessageSquare,
    BookOpen, Brain, FileDown, Eye, EyeOff,
} from 'lucide-react';

type Tab = 'chat' | 'summary' | 'quiz' | 'report';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'chat', label: 'Chat', icon: <MessageSquare size={14} /> },
    { id: 'summary', label: 'Summary', icon: <BookOpen size={14} /> },
    { id: 'quiz', label: 'Quiz', icon: <Brain size={14} /> },
    { id: 'report', label: 'Report', icon: <FileDown size={14} /> },
];

function ChatPageContent() {
    const router = useRouter();
    const params = useSearchParams();

    const docId = params.get('doc_id') ?? '';
    const filename = params.get('filename') ?? 'Document';
    const pdfUrl = params.get('pdf_url')
        ? `http://localhost:3001${params.get('pdf_url')}`
        : '';

    const [activeTab, setActiveTab] = useState<Tab>('chat');
    const [targetPage, setTargetPage] = useState<number | undefined>(undefined);
    const [showPdf, setShowPdf] = useState(true);

    if (!docId) { router.replace('/'); return null; }

    function handleSourceClick(page: number) {
        setShowPdf(true);
        setTargetPage(page);
        // If not on chat tab, switch back so the PDF is visible
    }

    return (
        <div className="flex flex-col h-screen" style={{ background: 'var(--bg)' }}>

            {/* ── Top bar ──────────────────────────────────────────────── */}
            <header
                className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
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
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>doc: {docId}</p>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 rounded-xl p-1" style={{ background: 'var(--surface-2)' }}>
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                            style={{
                                background: activeTab === tab.id ? 'var(--brand)' : 'transparent',
                                color: activeTab === tab.id ? '#fff' : 'var(--text-muted)',
                            }}
                        >
                            {tab.icon}
                            <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                    ))}
                </div>

                {/* Toggle PDF panel (only visible on chat tab) */}
                {activeTab === 'chat' && pdfUrl && (
                    <button
                        onClick={() => setShowPdf((v) => !v)}
                        className="p-1.5 rounded-lg transition-all hover:bg-white/5"
                        title={showPdf ? 'Hide PDF' : 'Show PDF'}
                        style={{ color: showPdf ? 'var(--brand)' : 'var(--text-muted)' }}
                    >
                        {showPdf ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                )}
            </header>

            {/* ── Main content ─────────────────────────────────────────── */}
            <div className="flex-1 flex overflow-hidden">

                {/* PDF Viewer — only on chat tab when enabled */}
                {activeTab === 'chat' && showPdf && pdfUrl && (
                    <div
                        className="w-2/5 border-r flex-shrink-0 overflow-hidden"
                        style={{ borderColor: 'var(--border)' }}
                    >
                        <PDFViewer pdfUrl={pdfUrl} targetPage={targetPage} />
                    </div>
                )}

                {/* Right panel — switches by tab */}
                <div className="flex-1 overflow-hidden flex flex-col">
                    {activeTab === 'chat' && (
                        <ChatWindow docId={docId} onSourcePageClick={handleSourceClick} />
                    )}
                    {activeTab === 'summary' && (
                        <SummaryPanel docId={docId} filename={filename} />
                    )}
                    {activeTab === 'quiz' && (
                        <QuizPanel docId={docId} />
                    )}
                    {activeTab === 'report' && (
                        <ReportButton docId={docId} filename={filename} />
                    )}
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
