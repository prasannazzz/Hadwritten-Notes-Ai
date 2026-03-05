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
                className="flex items-center gap-4 px-5 py-3 border-b flex-shrink-0 relative z-20 bg-white/60 backdrop-blur-xl border-slate-200/50 shadow-sm"
            >
                <button onClick={() => router.push('/')}
                    className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all duration-300">
                    <ArrowLeft size={18} />
                </button>

                <div className="w-8 h-8 rounded-xl flex items-center justify-center shadow-sm"
                    style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.1), rgba(6,182,212,0.1))' }}>
                    <FileText size={16} className="text-cyan-600" />
                </div>

                <div className="flex-1 min-w-0 pr-4">
                    <p className="text-[15px] font-bold truncate text-slate-800 tracking-wide">{filename}</p>
                    <p className="text-[11px] font-medium text-slate-500 mt-0.5 uppercase tracking-wider">doc: {docId.split('_')[1]}</p>
                </div>

                {/* Tabs */}
                <div className="flex gap-1.5 rounded-xl p-1.5 shadow-sm bg-slate-100/50 border border-slate-200/50">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 relative group"
                            style={{
                                color: activeTab === tab.id ? '#4f46e5' : '#64748b',
                            }}
                        >
                            {activeTab === tab.id && (
                                <div className="absolute inset-0 bg-white rounded-lg shadow-sm border border-slate-200/60" />
                            )}
                            <span className="relative z-10 flex items-center gap-1.5 font-bold">
                                {tab.icon}
                                <span className="hidden sm:inline">{tab.label}</span>
                            </span>
                        </button>
                    ))}
                </div>

                {/* Toggle PDF panel (only visible on chat tab) */}
                {activeTab === 'chat' && pdfUrl && (
                    <button
                        onClick={() => setShowPdf((v) => !v)}
                        className={`p-2 rounded-xl transition-all duration-300 ml-2 ${showPdf ? 'text-cyan-600 bg-cyan-50' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
                        title={showPdf ? 'Hide PDF' : 'Show PDF'}
                    >
                        {showPdf ? <EyeOff size={18} /> : <Eye size={18} />}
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

                {/* Right panel — switches by tab, keeps components mounted to preserve state */}
                <div className="flex-1 overflow-hidden flex flex-col relative">
                    <div className={`absolute inset-0 ${activeTab === 'chat' ? 'flex flex-col' : 'hidden'}`}>
                        <ChatWindow docId={docId} onSourcePageClick={handleSourceClick} />
                    </div>
                    <div className={`absolute inset-0 ${activeTab === 'summary' ? 'flex flex-col' : 'hidden'}`}>
                        <SummaryPanel docId={docId} filename={filename} />
                    </div>
                    <div className={`absolute inset-0 ${activeTab === 'quiz' ? 'flex flex-col' : 'hidden'}`}>
                        <QuizPanel docId={docId} />
                    </div>
                    <div className={`absolute inset-0 ${activeTab === 'report' ? 'flex flex-col' : 'hidden'}`}>
                        <ReportButton docId={docId} filename={filename} />
                    </div>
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
